# Security Policy

## Supported versions

| Version | Supported |
| --- | --- |
| 1.x | Yes |

## Reporting a vulnerability

Please report security issues privately. Do **not** open a public GitHub issue for undisclosed vulnerabilities.

1. Use GitHub private vulnerability reporting if it is enabled for [manansbdb/parcel-track-mcp](https://github.com/manansbdb/parcel-track-mcp).
2. If private reporting is unavailable, open a GitHub issue titled `SECURITY: request private contact` with no exploit details, and wait for a maintainer reply.

Include:

- Affected version or commit
- Impact and reproduction steps
- Whether email content, tracking numbers, or API keys are involved

We aim to acknowledge reports within 7 days.

## Privacy guarantees

- Email `subject`, `from`, and `body` are parsed **locally in memory**.
- Email content is **never uploaded** to An Post, DPD, Correios, 17TRACK, Ship24, AfterShip, TrackingMore, or any other third party.
- The local watchlist stores shipment metadata on disk under `PARCEL_TRACK_DATA_DIR`.
- When **no** aggregator API key is configured, the server does not send tracking numbers to third-party tracking APIs.
- When the user **explicitly** sets `TRACK17_API_KEY`, `SHIP24_API_KEY`, `AFTERSHIP_API_KEY`, or `TRACKINGMORE_API_KEY`, only the tracking number (and the configured key) is sent to that aggregator, under that provider's terms of service.

This local-first design is intended to be GDPR and LGPD friendly. Operators remain responsible for how they process personal data in their own environment.

## Secrets handling

- API keys are read from environment variables only.
- Logs go to stderr and redact API keys, tokens, and authorization headers.
- Do not commit `.env` files, live keys, real tracking numbers, or real customer emails.

## Scope notes

This project generates official carrier tracking URLs and, optionally, calls user-configured aggregator APIs. It does not scrape carrier websites. Carrier and aggregator names are trademarks of their respective owners.
