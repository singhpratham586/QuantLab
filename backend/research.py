"""Offline numerical studies. Fit all data transforms separately per split."""

import numpy as np
import pandas as pd


def frame(dataset):
    data = pd.DataFrame(dataset["bars"])
    data.index = pd.to_datetime(data.pop("date"), format="%Y-%m-%d")
    data = data.loc[~data.index.duplicated(keep="last")].sort_index()
    if (
        not np.isfinite(data.to_numpy()).all()
        or (data.low > data[["open", "close"]].min(axis=1)).any()
        or (data.high < data[["open", "close"]].max(axis=1)).any()
    ):
        raise ValueError("Invalid candle")
    return data


def calendar(data):
    import exchange_calendars as xcals

    index = data.index
    sessions = xcals.get_calendar("XNYS").sessions_in_range(index.min(), index.max())
    if sessions.tz is not None:
        sessions = sessions.tz_localize(None)

    def dates(idx):
        return idx.strftime("%Y-%m-%d").tolist()

    return {
        "exchange": "XNYS",
        "missing": dates(sessions.difference(index)),
        "outside": dates(index.difference(sessions)),
        "closed_weekdays": dates(
            pd.bdate_range(index.min(), index.max()).difference(sessions)
        ),
    }


def models(data):
    from sklearn.ensemble import RandomForestClassifier
    from sklearn.linear_model import LinearRegression, LogisticRegression
    from sklearn.metrics import (
        accuracy_score,
        balanced_accuracy_score,
        root_mean_squared_error,
    )
    from sklearn.model_selection import TimeSeriesSplit
    from sklearn.pipeline import make_pipeline
    from sklearn.preprocessing import StandardScaler
    from xgboost import XGBClassifier

    price = data.close
    r = price.pct_change()
    table = pd.DataFrame(
        {
            "return": r,
            "lag": r.shift(1),
            "momentum": price.pct_change(5),
            "volatility": r.rolling(20).std(),
            "distance": price / price.rolling(20).mean() - 1,
            "volume": np.log1p(data.volume),
            "target": data.open.shift(-2) / data.open.shift(-1) - 1,
        }
    ).dropna()
    if len(table) < 100:
        raise ValueError("Provide at least 122 daily observations")
    y = table.pop("target")
    labels = (y > 0).astype(int)
    results = []
    for train, test in TimeSeriesSplit(n_splits=3, gap=2).split(table):
        x, z = table.iloc[train], table.iloc[test]
        if labels.iloc[train].nunique() != 2:
            raise ValueError("Training requires both directions")
        fold = {
            "last_training_feature": str(x.index[-1].date()),
            "start": str(z.index[0].date()),
            "end": str(z.index[-1].date()),
            "observations": len(z),
            "always_up_accuracy": float(labels.iloc[test].mean()),
        }
        estimators = {
            "logistic": make_pipeline(
                StandardScaler(), LogisticRegression(max_iter=500)
            ),
            "forest": RandomForestClassifier(
                n_estimators=60, max_depth=4, random_state=7, n_jobs=1
            ),
            "xgboost": XGBClassifier(
                n_estimators=50, max_depth=3, random_state=7, n_jobs=1
            ),
        }
        for name, model in estimators.items():
            predictions = model.fit(x, labels.iloc[train]).predict(z)
            fold[name] = {
                "accuracy": float(accuracy_score(labels.iloc[test], predictions)),
                "balanced_accuracy": float(
                    balanced_accuracy_score(labels.iloc[test], predictions)
                ),
            }
        regr = make_pipeline(StandardScaler(), LinearRegression()).fit(x, y.iloc[train])
        fold["linear_rmse"] = float(
            root_mean_squared_error(y.iloc[test], regr.predict(z))
        )
        fold["zero_rmse"] = float(
            root_mean_squared_error(y.iloc[test], np.zeros(len(z)))
        )
        results.append(fold)
    return {
        "features": list(table.columns),
        "folds": results,
        "target": "next open to following open",
    }
