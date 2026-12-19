import os
import time
import uuid

from sqlalchemy import (
    JSON,
    Column,
    Float,
    Index,
    Integer,
    String,
    create_engine,
    select,
    update,
)
from sqlalchemy.orm import DeclarativeBase, Session


class Base(DeclarativeBase):
    pass


class Job(Base):
    __tablename__ = "experiments"
    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    owner = Column(String(64), nullable=False)
    state = Column(String(16), default="PENDING", nullable=False)
    created = Column(Float, default=time.time, nullable=False)
    changed = Column(Float, default=time.time, onupdate=time.time, nullable=False)
    attempts = Column(Integer, default=0, nullable=False)
    payload = Column(JSON, nullable=False)
    result = Column(JSON)
    error = Column(String(240))
    __table_args__ = (
        Index("by_owner", "owner", "created"),
        Index("queue", "state", "created"),
    )


engine = create_engine(
    os.getenv("DATABASE_URL", "sqlite:///quantlab.sqlite"), pool_pre_ping=True
)


def initialize():
    Base.metadata.create_all(engine)


def claim():
    with Session(engine) as db, db.begin():
        # The execution timeout is well below this lease duration.
        db.execute(
            update(Job)
            .where(
                Job.state == "RUNNING",
                Job.changed < time.time() - 300,
                Job.attempts < 2,
            )
            .values(state="PENDING")
        )
        db.execute(
            update(Job)
            .where(
                Job.state == "RUNNING",
                Job.changed < time.time() - 300,
                Job.attempts >= 2,
            )
            .values(state="FAILED", error="Worker lease expired")
        )
        row = db.scalar(
            select(Job).where(Job.state == "PENDING").order_by(Job.created).limit(1)
        )
        if row is None:
            return None
        result = db.execute(
            update(Job)
            .where(Job.id == row.id, Job.state == "PENDING")
            .values(state="RUNNING", attempts=Job.attempts + 1)
        )
        if result.rowcount:
            db.refresh(row)
            return row.id, row.attempts, row.payload
        return None
