import json
from concurrent.futures import ThreadPoolExecutor

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine

from backend import store, worker
from backend.api import app, buckets

TOKEN = "local-test-" + "a" * 24
A = {"Authorization": "Bearer " + TOKEN}
B = {"Authorization": "Bearer " + "b" * 30}


@pytest.fixture
def client(tmp_path, monkeypatch):
    monkeypatch.setattr(
        store, "engine", create_engine("sqlite:///" + str(tmp_path / "jobs.sqlite"))
    )
    monkeypatch.setenv("QUANTLAB_KEYS", json.dumps({"a": TOKEN, "b": "b" * 30}))
    buckets.clear()
    with TestClient(app) as c:
        yield c
    store.engine.dispose()


def submit(client, body=None):
    res = client.post("/experiments", headers=A, json=body or {})
    assert res.status_code == 202
    return "/experiments/" + res.json()["id"]


def test_owner_and_real_worker(client):
    assert client.get("/experiments").status_code in (401, 403)
    url = submit(client)
    assert client.get(url, headers=B).status_code == 404
    assert client.get("/experiments", headers=B).json() == []
    assert worker.once()
    result = client.get(url, headers=A).json()
    assert result["state"] == "COMPLETED"
    assert result["result"]["equity"][0] == 100000
    assert not worker.once()


def test_malformed_and_failed(client):
    assert (
        client.post("/experiments", headers=A, json={"task": "models"}).status_code
        == 422
    )
    url = submit(client, {"c": {"fast": 250}})
    worker.once()
    assert client.get(url, headers=A).json()["state"] == "FAILED"


def test_cancellation(client, monkeypatch):
    url = submit(client)
    assert client.delete(url, headers=A).status_code == 200
    assert not worker.once()
    url = submit(client)

    def cancel(payload):
        assert client.delete(url, headers=A).status_code == 200
        return {"stale": True}

    monkeypatch.setattr(worker, "compute", cancel)
    worker.once()
    result = client.get(url, headers=A).json()
    assert result["state"] == "CANCELLED" and not result["result"]


def test_concurrent_claim(client):
    submit(client)
    with ThreadPoolExecutor(2) as pool:
        results = list(pool.map(lambda _: store.claim(), range(2)))
    assert sum(x is not None for x in results) == 1


def test_limit(client):
    for _ in range(20):
        submit(client)
    assert client.post("/experiments", headers=A, json={}).status_code == 429
