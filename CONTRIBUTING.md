# Contributing

Thanks for helping improve `parcel-track-mcp-server`.

## Development

```bash
git clone https://github.com/manansbdb/parcel-track-mcp.git
cd parcel-track-mcp
npm ci
npm run build
npm test
```

Use Node.js 20 or newer for development and tests. The published server still supports Node.js 18+. Keep TypeScript `strict` and avoid `any`.

## Adding a carrier

1. Add a `CarrierDefinition` in `src/data/carriers.ts` with:
   - stable `code`
   - display `name`
   - `countries` and `regions` (`europe`, `south_america`, or `global`)
   - tracking-number `patterns`
   - official `trackingUrlTemplate` using `{trackingNumber}`
   - `senderDomains`, `keywords`, and `urlHosts`
   - optional `validate` checksum helper
2. If the format needs a checksum, add it in `src/utils/checksums.ts`.
3. Add detection coverage in `tests/unit/carriers.test.ts`.
4. Prefer official public tracking URL templates. Do not add website scrapers.

## Adding an aggregator adapter

1. Implement `TrackingProvider` in `src/providers/`.
2. Read the API key from environment variables only (`src/config.ts`).
3. Use the shared HTTP client in `src/utils/http.ts` (30s timeout, retry on 429/5xx/network errors).
4. Normalize events into the unified `TrackingStatus` / `TrackingEvent` model.
5. Never log API keys. Keep the zero-key local provider working.

## Email extraction changes

- Keep parsing local and in-memory.
- Add EN/PT/ES fixtures that use synthetic tracking numbers and `example.com` or public noreply-style senders.
- Do not commit real emails, addresses, phone numbers, or live tracking codes.

## Pull requests

- Run `npm run build` and `npm test` before opening a PR.
- Describe carrier, privacy, or security impact in the PR body.
- Do not include secrets or personal data in commits, issues, or fixtures.

## License

By contributing, you agree that your contributions are licensed under the MIT License in [LICENSE](LICENSE).
