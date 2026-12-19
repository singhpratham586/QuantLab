# System architecture

![Six stages from import to report](docs/pipeline.svg)

The hosted terminal is a static Next.js export. Its data, order simulator and statistics run on the visitor's device. The optional batch service is a separate entry point to the same replay code.

| Stage | Modules | Boundary |
| --- | --- | --- |
| Market data | `core/{csv,normalize,data,samples}.ts` | Daily UTC dates, unique bars and dataset fingerprints |
| Features | `features.ts`, `ml.ts` | Trailing samples, explicit warm-up and separate prediction labels |
| Strategy | `config.ts`, `strategies.ts` | Target codes for cash, primary and secondary instrument |
| Backtest | `replay.ts`, `execution.ts`, `ledger.ts` | Delayed orders, whole-share fills and marked equity |
| Risk analysis | `metrics.ts`, `risk.ts`, `stress.ts` | Net returns, benchmark comparison and scenario estimates |
| Report | `engine.ts`, `report.ts`, `ui/` | Versioned output, interactive charts, print and JSON |

## Interactive execution

`app/page.tsx` owns the active run. Submitting a form posts data and configuration to a dedicated Web Worker. Closing the form terminates it. Successful runs are moved to the front of a list capped at 20 unique IDs. The interface saves configuration and imported bars to local storage, then recomputes the books on reload. Demo generation, restoration and exploratory views run synchronously. Large inputs can take time on a phone.

The six interactive nodes group 13 operations. Open [Pipeline](https://quantlab-lovat.vercel.app/#pipeline) and select a stage to see its inputs and the tool responsible. Chart annotations and metric tables consume the same result object.

## Optional batch execution

```mermaid
flowchart LR
  C[Local API client] --> A[FastAPI]
  A --> D[(SQLite or PostgreSQL)]
  D --> W[Polling worker]
  W --> N[Node replay engine]
  W --> P[Python numerical studies]
  N --> D
  P --> D
  A --> C
```

The service exposes a tenant-scoped experiment resource. The worker uses a conditional database update to claim a row. A subprocess has 120 seconds to finish. Workers can recover an abandoned lease after 300 seconds and fail it on the second expiry. A cancelled job discards any later result. The attempt counter also prevents writes from stale workers.

SQLite is the simplest single-user setup. Compose runs Postgres with an indexed experiments table. Schema creation uses SQLAlchemy on startup. The repository does not include multi-version migrations, Redis or a public API host. No connection is made between the hosted terminal and a visitor's local service.

## Design constraints

The same TypeScript engine powers interactive and batch backtests. This avoids sending CSVs to a server and keeps replay behavior consistent across both paths. Python handles additional model comparisons and exchange calendar checks. Charts and the pipeline use SVG so the site can export to static files. No broker credentials, market-data subscription or remote chart service is required.
