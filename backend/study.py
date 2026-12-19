import json
import sys

from .research import calendar, frame, models

if __name__ == "__main__":
    payload = json.load(sys.stdin)
    bars = frame(payload["datasets"][0])
    fn = {"calendar": calendar, "models": models}[payload["task"]]
    print(json.dumps(fn(bars), allow_nan=False))
