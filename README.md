# SteamScout

SteamScout is a Manifest V3 Chrome/Edge extension and full-page React dashboard for Steam game discovery.

## Current implementation slice (0.1.0)
- Steam Store search and app-details retrieval using the selected country (`cc`) and language.
- Regional price and category metadata are taken from Steam responses; unavailable values remain unavailable.
- Initial filters: region, maximum price, strict/inclusive comparison, free-only, and one metadata-backed game mode.
- Expanded region selector with currency-aware minor-unit conversion (including zero-decimal JPY/KRW).
- Steam review summaries are retrieved from the public app reviews endpoint; positive percentage and total review count can be filtered.
- Discovery filters now include genre, minimum discount, minimum positive review percentage, and minimum review count.
- Custom filter rules support price, discount, review percentage/count, and genre predicates combined with AND, OR, or NOT.
- Search enrichment capped at 24 results and fetched in batches of four, with cancellation and timeout handling. Successful Steam Store search responses are cached for 1 minute, app details for 5 minutes, review summaries for 10 minutes, and regional specials for 3 minutes. Transient HTTP 429/500/502/503/504 responses are retried up to twice with capped exponential backoff and bounded Retry-After handling; client errors and aborted requests are not retried. Cache keys include the full regional/language request URL, failed requests are never cached, and live concurrent-player counts are deliberately excluded.
- Persistent configuration, favorites, collections, saved filter profiles, and price watches using `chrome.storage.local`.
- Side-by-side comparison for up to four favorited games.
- Versioned JSON backup and restore for settings, favorites, collections, profiles, and price watches.
- Price Watch checks regional Steam prices every six hours using `chrome.alarms` and sends browser notifications when a target is reached. The Library control center shows each watch state, latest successful price, target distance and last check, and supports editing or removing alerts by region. Checks require the browser to be running.
- Regional price history stores up to 180 snapshots per game and region, with observed low/high/average and a deal signal. History starts when a watch is first checked; it is not Steam-wide historical pricing. Price history is included in JSON backup and restore.
- Steam Deal Scanner retrieves live regional Specials, enriches offers with app details and Steam review summaries, and ranks discounts using a transparent normalized score. Historical signals are used only when at least two matching-region snapshots exist; suspiciously high prices versus tracked averages/lows are flagged instead of promoted. Missing signals are excluded from scoring and reduce confidence.
- Steam Discovery Intelligence builds a taste profile from saved favorites and collections, searches Steam using preferred genres, excludes saved/collected app IDs, and ranks verified candidates with explainable reasons. Cold-start users receive live regional Specials.
- Steam Community Intelligence compares lifetime and recent review sentiment using Steam App Reviews summaries. Its transparent health score weights lifetime positive sentiment (50%), review volume (25%), and recent sentiment (25%); missing recent data is normalized and lowers confidence.
- Price Prediction & Deal Forecasting evaluates local regional snapshots with an explainable heuristic. It reports a lower-price probability only after at least five observations over 14 days; otherwise it explicitly returns insufficient data. It is not a guaranteed prediction or Steam-wide historical dataset.
- Live Player Intelligence retrieves point-in-time concurrent player counts from Steam Web API `GetNumberOfCurrentPlayers`, classifies activity tiers, and sorts searched games by live counts. It does not infer historical trends or daily peaks.
- Premium dark dashboard and quick popup.
- Unit tests for core price, multiplayer filters, price history, backup validation, deal scoring and taste-profile recommendations.

## Known limitations
This is an initial implementation slice, not the complete product. The region selector is a starter subset; currency mapping is provisional; multiplayer category matching currently uses English metadata; results are capped at 12. Price checks depend on Steam Store availability and browser alarm scheduling; Steam may omit prices for unavailable or unpriced apps. Browser notifications require notification permission. Community Intelligence measures review sentiment and volume. Live player counts are point-in-time readings only; historical player-growth trends and daily peaks are not inferred.

## Development
```bash
npm install
npm run typecheck
npm test
npm run build
```

## Browser installation
After building, open `chrome://extensions/` or `edge://extensions/`, enable Developer mode, and load the `dist/` directory. Confirm the MV3 service worker and popup paths in the generated package before distribution.

## Privacy
Settings and favorites are stored locally with Chrome Storage. No Steam credentials or telemetry are included.
