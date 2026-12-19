import numpy as np
import pytest

from backend.worker import compute


def example():
    return compute(
        {"task": "backtest", "c": {"strategy": "Pairs Rotation", "symbol": "GLD"}}
    )


def test_exact_replay_and_independent_metrics():
    report = example()
    replay = compute({**report, "task": "backtest"})
    assert report["equity"] == replay["equity"]
    assert report["id"] == replay["id"]
    equity = np.array(report["equity"])
    returns = equity[1:] / equity[:-1] - 1
    assert report["m"]["sharpe"] == pytest.approx(
        np.mean(returns) * np.sqrt(252) / np.std(returns, ddof=1)
    )
    assert report["m"]["maxDrawdown"] == pytest.approx(
        np.min(equity / np.maximum.accumulate(equity) - 1)
    )
    report["datasets"][0]["bars"][0]["volume"] += 1
    with pytest.raises(ValueError):
        compute({**report, "task": "backtest"})


def test_calendar_excludes_holidays():
    data = example()["datasets"][0]
    data["bars"] = [b for b in data["bars"] if b["date"] != "2024-01-03"]
    stats = compute({"task": "calendar", "datasets": [data]})
    assert stats["missing"] == ["2024-01-03"]
    assert "2024-01-01" in stats["outside"]


def test_models_have_held_out_folds():
    scores = compute({"task": "models", "datasets": example()["datasets"]})
    assert len(scores["folds"]) == 3
    for fold in scores["folds"]:
        assert fold["last_training_feature"] < fold["start"]
        assert 0 <= fold["xgboost"]["accuracy"] <= 1
        assert 0 <= fold["forest"]["accuracy"] <= 1
        assert 0 <= fold["logistic"]["accuracy"] <= 1
        assert fold["linear_rmse"] >= 0


def test_custom_input_dates_and_optimizer():
    bars = example()["datasets"][0]["bars"][:20]
    shifted = [dict(bar, date=bar["date"].replace("2024", "2020")) for bar in bars]
    dataset = {
        "symbol": "XYZ",
        "adjustment": "adjusted",
        "source": "local",
        "bars": shifted,
    }
    result = compute({"task": "backtest", "datasets": [dataset]})
    assert result["c"]["start"] == shifted[0]["date"]
    assert result["c"]["end"] == shifted[-1]["date"]
    assets = [dict(dataset, symbol=s) for s in ["AAA", "BBB", "CCC"]]
    allocation = compute({"task": "optimize", "datasets": assets, "cap": 0.5})
    assert max(allocation["best"]["w"]) <= 0.5
