# Financial models

All results use one bar per session, USD reporting units, 252 sessions per year and zero cash yield. Percentages in exports are fractions. The historical series may include non-exchange weekdays. Annualization is a convention.

Let E be closing equity, r its simple returns, b the benchmark's returns, n the number of returns and s the sample standard deviation with n − 1 degrees of freedom.

| Quantity | Definition |
| --- | --- |
| Total return | E last / E first − 1 |
| CAGR | (1 + total return)^(252 / n) − 1 |
| Arithmetic annual return | 252 × mean(r) |
| Volatility | √252 × s(r) |
| Sharpe | √252 × mean(r) / s(r) |
| Sortino | √252 × mean(r) / √mean(min(r, 0)²), using all sessions |
| Drawdown | E / running maximum of E − 1 |
| Max drawdown and duration | Minimum drawdown and longest consecutive count of strictly underwater bars |
| Calmar | CAGR / absolute max drawdown |
| Correlation | Sample covariance divided by the product of sample standard deviations |
| Beta | cov(r,b) / var(b) |
| Alpha | 252 × (mean(r) − beta × mean(b)) |
| Excess return | Portfolio total return minus benchmark total return |
| Win rate | Positive net closing trades divided by all completed trades |
| Profit factor | Sum of positive net trade profits divided by absolute sum of losses |
| Expectancy | Arithmetic mean of all closed-trade net P&Ls. Average win and loss use their own subsets |
| Turnover | Sum of absolute filled notionals / mean equity, counting buys and sells |
| Monthly return | Product of one plus each daily return ending in the month, minus one |

[William Sharpe's discussion of the ratio](https://web.stanford.edu/~wfsharpe/art/sr/sr.htm) gives background on the differential return convention. Annual scaling does not correct for autocorrelation. Rolling Sharpe uses 30 returns. Series with zero-variance windows show the last defined reading. Undefined statistics are JSON null and appear as a dash. Division treats absolute denominators at or below 1e−12 as zero.

## Downside and stress

One-day historical 95% VaR equals the negative fifth percentile of r, using linear interpolation at (n − 1) × 0.05. Expected shortfall is the negative mean of observations at or below that percentile, including ties. Normal VaR equals 1.64485362695147 × s(r) − mean(r). These loss estimates can be negative. Short samples and heavy tails can distort the results. The gauge displays annualized volatility on a 0–40% scale, saturating above the upper limit.

The bootstrap samples daily portfolio returns independently with replacement. It generates 80 paths of 63 steps from final marked equity, using seed 321. This loses time ordering and cannot generate a daily return outside the sample. Stress tiles apply −10%, two negative primary-asset daily standard deviations, half an additional 100 bp exit spread, or the cost of another copy of the modeled fills. These are first-order estimates. The correlation table always uses the built-in synthetic universe.

## Allocation

The browser intersects trading dates for three assets, estimates annual mean returns and sample covariance from the first 70%, and enumerates feasible weights in two-percentage-point steps plus exact equal weights. Long-only weights sum to one and respect the supplied cap. The frontier retains increasing returns in ascending volatility order.

The five objectives use equal weights, minimum variance, maximum zero-rate Sharpe, maximum mean minus twice variance, or minimum squared deviation of each component variance contribution from one third of portfolio variance. Grid optima are approximate. Zero-volatility Sharpe is undefined.

Holdout analysis starts on the first remaining close with fractional units. Purchase cost reduces initial wealth by the factor 1 / (1 + one-way cost rate). At each rebalance the model deducts cost rate times total absolute dollar turnover. Results reflect separate rebalancing assumptions from the whole-share engine.
