import json
import logging
import os
import subprocess
import sys
import time
from pathlib import Path

from sqlalchemy import update
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from . import store
from .store import Job

ROOT = Path(__file__).resolve().parent.parent
log = logging.getLogger("quantlab.worker")


def compute(payload):
    if payload["task"] in ("models", "calendar"):
        command = [sys.executable, "-m", "backend.study"]
    else:
        command = ["node", "--import", "tsx", "scripts/replay.ts"]
    env = {
        k: v
        for k, v in os.environ.items()
        if k.upper()
        in {
            "PATH",
            "SYSTEMROOT",
            "TEMP",
            "TMP",
            "HOME",
            "USERPROFILE",
            "APPDATA",
            "LOCALAPPDATA",
        }
    }
    result = subprocess.run(
        command,
        input=json.dumps(payload),
        timeout=120,
        env=env,
        cwd=ROOT,
        check=False,
        capture_output=True,
        text=True,
        encoding="utf-8",
    )
    if result.returncode:
        raise ValueError(
            "Check bars, configuration, task requirements and installed dependencies."
        )
    return json.loads(result.stdout)


def once():
    work = store.claim()
    if work is None:
        return False
    job_id, attempt, payload = work
    try:
        update_values = {"state": "COMPLETED", "result": compute(payload)}
    except subprocess.TimeoutExpired:
        update_values = {"state": "FAILED", "error": "Calculation exceeded 120 seconds"}
    except (ValueError, OSError):
        update_values = {
            "state": "FAILED",
            "error": "Check input and local worker dependencies",
        }
    with Session(store.engine) as db, db.begin():
        saved = db.execute(
            update(Job)
            .where(Job.id == job_id, Job.attempts == attempt, Job.state == "RUNNING")
            .values(**update_values)
        )
        log.info(
            json.dumps(
                {
                    "event": "finish",
                    "id": job_id,
                    "attempt": attempt,
                    "state": update_values["state"] if saved.rowcount else "DISCARDED",
                }
            )
        )
    return True


if __name__ == "__main__":
    logging.basicConfig(level=logging.INFO, format="%(message)s")
    store.initialize()
    while True:
        try:
            if not once():
                time.sleep(1)
        except SQLAlchemyError as error:
            log.error(
                json.dumps({"event": "worker_error", "error": type(error).__name__})
            )
            time.sleep(5)
