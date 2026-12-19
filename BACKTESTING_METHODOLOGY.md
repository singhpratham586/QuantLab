# Backtesting methodology

## Timeline

1. Filter to the inclusive date range. Indicators start cold. A pair requires identical dates in that range.
2. At open t, read the target computed at close t − delay. Default delay is one full bar. Trade only when the requested target changes.
3. Sell the old leg, then allocate a fraction of available cash to the new leg. Round down to whole shares after all entry costs. A zero-share order is rejected. There is no retry until another target transition.
4. Mark the position at close t. Record cash, exposure, cost basis, realized and unrealized P&L. The signal from this close is eligible at a future open.
5. Keep open positions marked at the last close. Exclude them from completed-trade statistics. Signals whose fill would fall after the test horizon expire without an order.

For efficiency, the implementation builds causal signal arrays before stepping the book. The prefix tests compare truncated and full histories to detect future access. The engine permits one long holding at a time. Gross and net exposure both equal market value divided by equity. Allocation is an entry constraint and can drift with price.

### Worked example

Start with $100, use 100% size and zero costs. The test fixture in [replay.test.ts](tests/replay.test.ts) submits a buy target on day one and returns to cash on day three.

| Day | Open | Close | Close target | Open action | Closing equity |
| --- | ---: | ---: | --- | --- | ---: |
| 1 | 10 | 11 | Long | None | 100 |
| 2 | 20 | 21 | Long | Buy 5 at 20 | 105 |
| 3 | 30 | 31 | Cash | Hold | 155 |
| 4 | 25 | 26 | Cash | Sell 5 at 25 | 125 |
| 5 | 60 | 61 | Long | None | 125 |

The closing signal on day five has no next bar. Return is 25%. A two-bar delay changes final equity to $190 using these same targets.

## Friction and accounting

Let h equal (half the quoted spread + slippage) / 10,000. A buy pays open × (1 + h). A sale receives open × (1 − h). Commission equals executed notional × fee bps / 10,000. Default costs are 1 bp commission, 2 bps full spread and 2 bps slippage each way. Fill impact is absolute price deviation from the open times quantity plus commission. This measures explicit modeled cost without estimating opportunity cost.

Purchase fees are part of cost basis. A partial sale removes pro rata basis, and realized profit is net sale proceeds minus removed basis. Unrealized profit is marked value minus remaining basis. After every fill, the ledger checks

```text
initial cash + realized P&L + unrealized P&L = cash + shares × mark
```

The tolerance is 1e−7 times the larger of equity and 1. Values are IEEE 754 doubles. Monetary output is rounded for display. A negative cash balance, duplicate ID, or oversell throws.

## Rules

| Rule | Decision at close |
| --- | --- |
| MA Crossover | Long when fast simple average exceeds slow average |
| RSI Reversal | Simple-window gain share on a 0–100 scale. Buy at or below threshold, exit at or above its complement. A flat window is 50 |
| Momentum | Long if the close beats the close one fast lookback ago |
| Mean Reversion / Bollinger Bands | Enter at a slow-window z-score of −1 / −2 respectively. Exit at zero. A flat window has z = 0 |
| MACD | Compare fast EMA minus slow EMA with its nine-bar EMA after slow + 8 observations. EMA uses the first close as seed |
| Pairs Rotation | Buy the primary at log-ratio z ≤ −1 or the peer at z ≥ 1. Hold the last selection between bands |
| Buy & Hold | Signal at the first close and hold until the final mark |
| Custom Rule | Hold above the slow average while fast RSI reaches the configured complementary threshold |

All rules operate on the provided price basis. The benchmark applies Buy & Hold to the primary asset with identical capital, allocation, delay and frictions.

## Validation and modeling

Strategy Lab ranks MA windows by training Sharpe, evaluates a later 20% block, then refits on the first 80% for the final block. Each fresh book uses the previous close as its first signal, with historical indicator warm-up. Random mode samples the same grid with seed 319. Cells show training returns. Reusing the test window biases subsequent selection.

ML Research fits regularized logistic or linear weights via 120 gradient steps, using training-only scaling. Inputs at close t predict the change from open t + 1 to open t + 2. It purges two rows before a 25% holdout. Trading uses a one-bar delay for this target, even when a different delay was used for the original run. A positive prediction or probability above 0.5 triggers a long target. Accuracy and RMSE are separate from net portfolio returns.

The Python models task uses three expanding splits with a two-row gap. See [TimeSeriesSplit](https://scikit-learn.org/stable/modules/generated/sklearn.model_selection.TimeSeriesSplit.html). Forest and boosting use seed 7. The Python study reports predictive metrics only.
