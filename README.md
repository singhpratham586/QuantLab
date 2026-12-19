# QuantLab

**Research. Simulate. Validate.**

[Open the live terminal](https://quantlab-lovat.vercel.app) · [Explore the 2D pipeline](https://quantlab-lovat.vercel.app/#pipeline) · [View the phone layout](docs/mobile.png)

QuantLab is a daily-bar research workbench for testing a trading rule, tracing its fills and checking how much of the result survives transaction costs. The interactive application runs in your browser. You can use your own CSV without sending its contents to a server.

**All built-in prices are synthetic.** The tickers identify simulated paths. QuantLab has no brokerage connection and cannot place real orders.

![QuantLab overview with portfolio equity, risk metrics, the research pipeline and recent simulations](docs/overview.png)

## Try an experiment

1. Open [Backtests](https://quantlab-lovat.vercel.app/#backtests). The first portfolio rotates between two simulated instruments labeled GLD and QQQ.
2. Select **Edit & rerun**. Raise slippage from 2 to 15 bps and keep the other settings fixed. Run the backtest.
3. Compare the two entries in **Run history**. Inspect the signal day, execution day, fill price and net costs in the orders table.
4. Open **Reports** and export JSON. The file includes the input candles, configuration, order log, positions, benchmark and assumptions. Use **Print report / PDF** for a shorter handoff.

On an empty workspace, the original example has 523 daily observations, 29 fills and run ID `ed5009f3`. Its $100,000 opening balance finishes at $148,042.90 under the default assumptions. This is a regression example from a deliberately chosen synthetic seed. It provides no evidence about real GLD or QQQ returns.

## How a run works

![The research pipeline from daily bars to an exportable report](docs/pipeline.svg)

A signal computed at the close can first trade at a later open. Spread, slippage and commission affect the fill and affordable share count. The ledger reconciles cash, holdings and marked P&L after each fill. The buy-and-hold benchmark uses the same capital, costs, entry allocation and delay.

| Tool | What you can do |
| --- | --- |
| Market Explorer | Import daily CSV, examine candles and volume, and overlay a trailing average |
| Strategy Lab | Compare nine rule presets, run MA sensitivity grids and inspect expanding-window results |
| Backtests and Pipeline | Follow a signal through execution, inspect cash and holdings, and reopen saved runs |
| Risk Intelligence | Review historical and normal VaR, expected shortfall, drawdown, bootstrap paths and stress estimates |
| Optimizer | Compare five allocation objectives on a constrained three-asset grid and evaluate later rebalancing |
| ML Research | Choose features and compare linear or logistic predictions against simple baselines |
| Paper Trading | Step through historical bars in a temporary virtual account using next-open tickets |
| Reports | Inspect monthly returns, performance ratios, trade statistics and export reproducible inputs |

### Use your own prices

Open **Market Explorer → Import CSV**. Choose a unique symbol, declare adjusted or unadjusted prices, then select a UTF-8 file with this header.

```csv
date,open,high,low,close,volume
2025-01-02,100,103,99,102,15000
2025-01-03,103,105,101,104,18750
2025-01-06,105,109,104,108,21700
```

Use Buy & Hold for this three-bar fixture. Indicators need more history. The importer accepts up to 10,000 rows and 2 MB per file. It sorts by UTC date, retains the last duplicate and reports weekday gaps. See the [data dictionary](DATA_DICTIONARY.md) for validation rules.

## Run locally

Use Node.js 22.16 or later in the 22.x line and npm. From the checkout root, run

```sh
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000). The Next.js application requires no API key or environment file. It uses TypeScript, React, SVG charts, a Web Worker and browser storage. Your last 20 unique configurations and imported series remain in this browser profile. Paper positions reset when you leave the tool.

### Replay an export

Save a downloaded report as `report.json` outside version control. From the repository root, run the following command, replacing the input path if needed.

```sh
node --import tsx scripts/replay.ts report.json replayed.json
```

The CLI normalizes the supplied prices and checks the expected run ID. It refuses to overwrite an existing output file. Compare the equity arrays and fill logs. IDs are lightweight change detectors. Keep your original export and engine revision.

### Optional Python service

The [local API guide](API.md) covers FastAPI, a batch worker, SQLite, and a Docker Compose configuration for PostgreSQL. It adds an exchange-session audit and time-series evaluation with scikit-learn and XGBoost. The public deployment runs independently. No Python service or remote database is provisioned on Vercel.

## Checks and deployment

```sh
npm run check
npm test
npm run build
npm run e2e
npm run benchmark
```

The browser checks use installed Chrome and a Python static server. For the service suite, install the Python requirements and run `python -m pytest -q backend`. A local warm benchmark processed 52,300 bars in about 105 ms. [Testing notes](TESTING.md) describe the environment, sample size and exclusions.

Vercel builds the Next.js project from the repository root using `npm run build`. The static output is in `out/`. Every push to `main` on [GitHub](https://github.com/singhpratham586/QuantLab) triggers a production deployment on Vercel. Successful builds publish to [quantlab-lovat.vercel.app](https://quantlab-lovat.vercel.app). [GitHub Actions](https://github.com/singhpratham586/QuantLab/actions) runs the test suite independently.

## Technical notes

- [Architecture](ARCHITECTURE.md) and [API](API.md)
- [Backtesting methodology](BACKTESTING_METHODOLOGY.md) and [financial formulas](FINANCIAL_MODELS.md)
- [Data dictionary](DATA_DICTIONARY.md), [security boundaries](SECURITY.md) and [limitations](LIMITATIONS.md)
- [Validation](TESTING.md) and [contributing](CONTRIBUTING.md)

Project owner · Pratham Singh Bisht
