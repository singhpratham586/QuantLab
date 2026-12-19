# Validation and measurement

Run from the repository root after installing the dependencies in [README](README.md). For Python checks, activate the environment described in [API.md](API.md) or use its interpreter explicitly.

| Command | What it checks |
| --- | --- |
| `npm run check` | Strict TypeScript, including the worker, CLI and test files |
| `npm test` | 21 Node tests for validation, signal prefixes, accounting, replay timing, flat series, tail risk, optimization and train/test isolation |
| `python -m pytest -q backend` | Nine Python tests for API isolation, duplicate claims, cancellations, real subprocess replay, NumPy reference calculations, XNYS dates, custom inputs and model folds |
| `npm run build` | Static production export to out |
| `npm run e2e` | Five Playwright tests covering all pages at two widths, new runs and reload, report export, CSV ingestion, pipeline inspection and paper trades |
| `npm run benchmark` | Local engine throughput, peak RSS, heap change and in-memory lookup time |

Local browser tests use installed Chrome and a Python static server on 127.0.0.1 port 4319. The workflow installs Chromium in CI. Set APP_URL to a deployed origin to check that build in disposable browser contexts. All simulated orders stay in those contexts.

## Release evidence

The production UI at revision `bebd997` passed the 21 Node tests, compiler and static build. All five browser tests passed locally and on [Vercel](https://quantlab-lovat.vercel.app). The service suite ran on Windows, Python 3.13 and transient SQLite databases. The Compose file passed configuration validation. Docker Desktop's engine was unavailable for a running Postgres test. The [GitHub Actions run for `2088b3b`](https://github.com/singhpratham586/QuantLab/actions/runs/50526137229) passed. GitHub runs the checks on pushes and pull requests. Vercel builds production from `main` independently.

The [worked example](BACKTESTING_METHODOLOGY.md) uses five explicit daily bars. The Python suite independently checks a second case against NumPy. One test changes a volume observation and verifies that replay rejects the stale identifier.

## Reading the benchmark

A Windows run under Node v22.16.0 processed 52,300 candles in 104.51 ms across 100 sequential MA simulations after five warm-ups. This was about 500,432 bars/s. Peak process RSS was 96,424 KiB. Net heap growth was 4,602,656 bytes and varies with garbage collection. The lookup loop measures a six-element in-memory array. Results exclude network transport, Python startup, CSV parsing and rendering. They do not predict concurrent service throughput.
