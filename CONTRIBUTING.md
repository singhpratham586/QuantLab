# Contributing

Use Node 22 and a short-lived branch. Run the checks in [TESTING.md](TESTING.md). Keep generated datasets, service credentials, browser traces and local databases out of commits.

## Adding a strategy

1. Add a name and validate its parameters in `core/config.ts`.
2. Implement a function in `core/strategies.ts` returning a target per bar. Compute from trailing data only and return cash during warm-up.
3. Describe the decision rule and expose its parameters in `ui/configure.tsx`. Do not place execution prices or P&L logic in UI components.
4. Include a hand-calculated transition case, a prefix test and a case with nonzero friction. Update [methodology](BACKTESTING_METHODOLOGY.md).
5. Change the engine version if the same inputs now produce different research outputs. Retain a fixture that explains the change.

For data handlers, normalize at the boundary and include a malformed sample. For UI changes, inspect the 390 and 1440 pixel Playwright screenshots. For API changes, test cross-tenant access, input limits and cancellation during execution.
