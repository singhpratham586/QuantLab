import json
import os
import secrets
import time
from collections import defaultdict, deque
from contextlib import asynccontextmanager
from datetime import date
from threading import Lock
from typing import Annotated, Literal

from fastapi import Depends, FastAPI, HTTPException, Query
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from pydantic import BaseModel, ConfigDict, Field
from sqlalchemy import select, update
from sqlalchemy.orm import Session

from . import store
from .store import Job


class Bar(BaseModel):
    model_config = ConfigDict(allow_inf_nan=False, extra="forbid")
    date: date
    open: float = Field(gt=0)
    high: float = Field(gt=0)
    low: float = Field(gt=0)
    close: float = Field(gt=0)
    volume: float = Field(ge=0)


class Dataset(BaseModel):
    symbol: str = Field(pattern=r"^[A-Z0-9][A-Z0-9._-]{0,11}$")
    source: str = Field(default="API import", max_length=80)
    adjustment: Literal["adjusted", "unadjusted", "synthetic"]
    bars: list[Bar] = Field(min_length=2, max_length=10000)


class Request(BaseModel):
    model_config = ConfigDict(extra="forbid", allow_inf_nan=False)
    task: Literal["backtest", "search", "optimize", "models", "calendar"] = "backtest"
    c: dict[str, str | float] = Field(default_factory=dict, max_length=14)
    datasets: list[Dataset] = Field(default_factory=list, max_length=3)
    objective: Literal[
        "Equal weight",
        "Minimum variance",
        "Maximum Sharpe",
        "Mean–variance",
        "Risk parity",
    ] = "Minimum variance"
    cap: float = Field(default=0.65, ge=1 / 3, le=1)


@asynccontextmanager
async def lifespan(app):
    store.initialize()
    yield


app = FastAPI(title="QuantLab batch research", version="1.0", lifespan=lifespan)
buckets = defaultdict(deque)
lock = Lock()


def authenticate(auth: Annotated[HTTPAuthorizationCredentials, Depends(HTTPBearer())]):
    keys = json.loads(os.getenv("QUANTLAB_KEYS", "{}"))
    for tenant, token in keys.items():
        if len(token) >= 24 and secrets.compare_digest(
            token.encode(), auth.credentials.encode()
        ):
            return tenant
    raise HTTPException(401, "Unknown key")


Owner = Annotated[str, Depends(authenticate)]


@app.post("/experiments", status_code=202)
def enqueue(body: Request, owner: Owner):
    with lock:
        queue = buckets[owner]
        now = time.monotonic()
        while queue and queue[0] < now - 60:
            queue.popleft()
        if len(queue) >= 20:
            raise HTTPException(429, "Submission limit reached")
        queue.append(now)
    if len({d.symbol for d in body.datasets}) != len(body.datasets):
        raise HTTPException(422, "Duplicate symbols")
    if body.task in ("models", "calendar") and not body.datasets:
        raise HTTPException(422, "Provide daily bars")
    payload = body.model_dump(mode="json")
    if len(json.dumps(payload)) > 5000000 or len(json.dumps(body.c)) > 1200:
        raise HTTPException(413, "Request too large")
    with Session(store.engine) as db, db.begin():
        job = Job(owner=owner, payload=payload)
        db.add(job)
        db.flush()
        return {"id": job.id, "state": job.state}


@app.get("/experiments")
def experiments(
    owner: Owner, limit: int = Query(20, ge=1, le=100), offset: int = Query(0, ge=0)
):
    with Session(store.engine) as db:
        rows = db.execute(
            select(Job.id, Job.state, Job.created)
            .where(Job.owner == owner)
            .order_by(Job.created.desc())
            .offset(offset)
            .limit(limit)
        )
        return [dict(row._mapping) for row in rows]


@app.get("/experiments/{job_id}")
def experiment(job_id: str, owner: Owner):
    with Session(store.engine) as db:
        row = db.scalar(select(Job).where(Job.id == job_id, Job.owner == owner))
        if not row:
            raise HTTPException(404, "Unknown experiment")
        return {
            "id": row.id,
            "state": row.state,
            "result": row.result,
            "error": row.error,
        }


@app.delete("/experiments/{job_id}")
def cancel(job_id: str, owner: Owner):
    with Session(store.engine) as db, db.begin():
        result = db.execute(
            update(Job)
            .where(
                Job.id == job_id,
                Job.owner == owner,
                Job.state.in_(["PENDING", "RUNNING"]),
            )
            .values(state="CANCELLED")
        )
        if not result.rowcount:
            raise HTTPException(409, "No cancellable job")
        return {"id": job_id, "state": "CANCELLED"}
