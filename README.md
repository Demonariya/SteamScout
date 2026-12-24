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
- Search enrichment capped at 24 results and fetched in batches of four, with cancellation and timeout handling.
- Persistent configuration and favorites using `chrome.storage.local`.
- Premium dark dashboard and quick popup.
- Unit tests for core price and multiplayer filter behavior.

## Known limitations
This is an initial implementation slice, not the complete product. The region selector is a starter subset; currency mapping is provisional; multiplayer category matching currently uses English metadata; results are capped at 12. Profiles, nested custom filter builder, price watch, comparison, collections, charts, and import/export are not implemented. Browser API behavior, tests, typecheck, and production build still require verification.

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
