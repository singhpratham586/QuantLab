# Data dictionary

## Daily file

```csv
date,open,high,low,close,volume
2025-01-02,100,103,99,102,15000
2025-01-03,103,105,101,104,18750
2025-01-06,105,109,104,108,21700
```

These three invented bars can exercise Buy & Hold with a one-bar delay. Longer lookbacks require more history.

| Field | Meaning and constraints |
| --- | --- |
| date | UTC calendar day, YYYY-MM-DD. Daily observations only |
| open / high / low / close | Finite positive prices from 0.000001 to 1 billion, with open and close inside the high-low range |
| volume | Finite nonnegative units up to 1e16. No participation cap |
| symbol | 1–12 uppercase letters, digits, periods, underscores or hyphens, starting with a letter or digit |
| source | Synthetic seed, local CSV or a batch source label |
| adjustment | Synthetic, adjusted or unadjusted. CSV users choose one of the last two |
| version | Eight-digit hexadecimal fingerprint of normalized symbol, basis and bars |

Use UTF-8 and comma separators. Header matching ignores case and surrounding whitespace. Reordered columns are accepted. Embedded commas, multiline values and localized numbers are unsupported. A browser file is limited to 2 MB and 10,000 rows. The last duplicate wins before sorting. Missing weekdays are counted without imputing prices. The calendar API can distinguish exchange closures. The application never adjusts splits, dividends or currencies itself.

## Saved report

| Key | Contents |
| --- | --- |
| id, versions, engineVersion | Run fingerprint, ordered dataset versions and engine release |
| c | Strategy, symbols, dates, capital, allocation percent, fee, spread and slippage in bps, delay, lookbacks, RSI threshold |
| bars, datasets | Primary bars in range and complete reproducibility inputs |
| history | Daily target (0 cash, 1 primary, 2 peer), held symbol, shares, basis per share, value, cash, equity, exposure and P&L |
| orders | Signal day, execution day, quantity, side, instrument, ID and disposition |
| fills | Executed price, quantity, fee, modeled cost and net P&L for exits |
| equity, benchmark | Daily marked USD values, aligned by index |
| m | Metrics, including the underwater path. Undefined ratios are null |
| assumptions | Simulation limitations exported with every run |

Fingerprints are deterministic change indicators, unsuitable for authentication. Replaying a report revalidates the embedded bars. Duplicate counts from the original import cannot be reconstructed from already deduplicated bars.
