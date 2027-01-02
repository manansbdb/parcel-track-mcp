<p align="center">
  <img src="assets/banner.svg" alt="parcel-track-mcp-server banner" width="100%" />
</p>

<p align="center">
  <img alt="MIT License" src="https://img.shields.io/badge/license-MIT-green?style=for-the-badge" />
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-strict-3178C6?style=for-the-badge" />
  <img alt="MCP" src="https://img.shields.io/badge/MCP-server-6E56CF?style=for-the-badge" />
  <img alt="Europe South America Global" src="https://img.shields.io/badge/coverage-Europe%20%2B%20South%20America%20%2B%20Global-0E7490?style=for-the-badge" />
  <img alt="Email Auto-Extract" src="https://img.shields.io/badge/email-auto--extract-D97706?style=for-the-badge" />
  <img alt="CI" src="https://img.shields.io/github/actions/workflow/status/manansbdb/parcel-track-mcp/ci.yml?branch=main&label=CI&style=for-the-badge" />
</p>

# parcel-track-mcp-server

Unified parcel tracking MCP server for Europe, South America, and global couriers, with automatic tracking-code extraction from email and a local watchlist that reports only what changed.

Servidor MCP de rastreio unificado para Europa, América do Sul e transportadoras globais, com extração automática de códigos a partir de e-mails e uma watchlist local que detecta mudanças.

## What it does / O que faz

**English.** `parcel-track-mcp-server` lets an AI assistant read a shipping email, extract tracking numbers, detect the carrier, save the parcel, and follow later movements. It works with zero API keys using a local watchlist and official carrier URLs. Optional free-tier aggregator keys unlock live checkpoints. Demo mode seeds realistic An Post, DPD, Correios, and DHL samples.

**Português.** O `parcel-track-mcp-server` permite que um assistente de IA leia o e-mail de envio, extraia o código de rastreio, identifique a transportadora, salve a encomenda e acompanhe as próximas atualizações. Funciona sem chave de API, com watchlist local e URL oficial da transportadora. Chaves opcionais de agregadores liberam eventos ao vivo. O modo demo já vem com exemplos de An Post, DPD, Correios e DHL.

```mermaid
flowchart LR
  accTitle: parcel-track-mcp data flow
  accDescr: Tracking numbers are extracted from email, the carrier is detected, parcels go to a local watchlist and live providers, updates are diffed and sent to the AI assistant.
  Email[Email inbox] --> Extract["parcel_extract_from_email"]
  Extract --> Detect[Carrier detection]
  Detect --> Watchlist[Local watchlist]
  Detect --> Track[Live tracking providers]
  Watchlist --> Diff["parcel_check_updates"]
  Track --> Diff
  Diff --> AI[AI assistant]

  classDef input fill:#0ea5e9,stroke:#0369a1,color:#fff
  classDef core fill:#8b5cf6,stroke:#6d28d9,color:#fff
  classDef store fill:#f59e0b,stroke:#b45309,color:#111
  classDef out fill:#22c55e,stroke:#15803d,color:#fff
  class Email input
  class Extract,Detect,Diff core
  class Watchlist,Track store
  class AI out
```

## Supported carriers / Transportadoras

| Region | Carriers |
| --- | --- |
| Europe | An Post (IE), DPD Ireland / DPD EU, GLS, Fastway (IE), Royal Mail (GB), Evri (GB), CTT (PT), Correos (ES), La Poste / Colissimo (FR), PostNL (NL), bpost (BE), Deutsche Post / DHL Paket (DE), Poste Italiane (IT), InPost / Poczta Polska (PL), PostNord (SE/DK/NO), Swiss Post (CH), Austrian Post (AT) |
| South America | Correios (BR, S10 `XX123456789BR`), Jadlog, Loggi, Mercado Envios, Correo Argentino, Andreani, Chilexpress, CorreosChile, Servientrega, 4-72, Serpost, Correo Uruguayo |
| Global | DHL Express, UPS (`1Z` + check digit), FedEx, TNT, USPS, Cainiao / AliExpress Standard, 4PX, Yanwen, YunExpress |

## Install & Quick Start

### English

```bash
npx parcel-track-mcp-server
npx parcel-track-mcp-server --demo
npx parcel-track-mcp-server --http
```

Claude Desktop / Cursor:

```json
{
  "mcpServers": {
    "parcel-track": {
      "command": "npx",
      "args": ["-y", "parcel-track-mcp-server", "--demo"]
    }
  }
}
```

From a clone:

```bash
git clone https://github.com/manansbdb/parcel-track-mcp.git
cd parcel-track-mcp
npm ci
npm run build
npm test
PARCEL_TRACK_DEMO=true node dist/index.js
```

Copy `.env.example` to `.env` if you want live aggregators:

- `TRACK17_API_KEY`
- `SHIP24_API_KEY`
- `AFTERSHIP_API_KEY`
- `TRACKINGMORE_API_KEY`
- `PARCEL_TRACK_DATA_DIR` for the local watchlist
- `PARCEL_TRACK_DEMO=true` or `--demo`

HTTP mode listens on `HOST`/`PORT` (default `127.0.0.1:3000`) with `/health` and stateless Streamable HTTP at `/mcp`.

### Português

```bash
npx parcel-track-mcp-server --demo
```

No Claude Desktop ou Cursor, use o mesmo bloco JSON acima. Sem chave de API, o servidor grava a encomenda localmente, gera o link oficial e, com `parcel_check_updates`, devolve só os movimentos novos — ideal para rotinas de notificação.

Fluxo típico ao ler a caixa de entrada:

1. `parcel_extract_from_email` com `auto_save: true`
2. `parcel_track` para o status atual
3. `parcel_check_updates` para saber o que mudou (`in_transit` → `out_for_delivery`, alfândega, entrega, exceção)

## MCP tools

| Tool | Purpose |
| --- | --- |
| `parcel_extract_from_email` | Extract tracking codes, carriers, merchant, and order IDs from EN/PT/ES email |
| `parcel_detect_carrier` | Rank carriers from format, checksum, sender, and links |
| `parcel_track` | Fetch or reconstruct the unified shipment model |
| `parcel_add_shipment` | Save a parcel or apply a manual/webhook update |
| `parcel_list_shipments` | Paginated watchlist |
| `parcel_check_updates` | Return only new events and status transitions |
| `parcel_archive_shipment` | Archive a watched parcel |
| `parcel_list_carriers` | Paginated carrier catalog |
| `parcel_get_status` | Server mode, providers, and watchlist counts |

Resources: `parcel://carriers`, `parcel://watchlist/active`, `parcel://status`.

## Legal notice / Aviso legal

**English.** This is an independent open-source project. It is **not affiliated with, endorsed by, or sponsored by** An Post, DPD, GLS, Fastway, Royal Mail, Evri, CTT, Correos, La Poste, Colissimo, PostNL, bpost, Deutsche Post, DHL, UPS, FedEx, TNT, USPS, Correios, Jadlog, Loggi, Mercado Livre / Mercado Envios, Cainiao, AliExpress, 17TRACK, Ship24, AfterShip, TrackingMore, or any other carrier, merchant, or aggregator mentioned. All trademarks belong to their respective owners.

Optional live tracking is **BYOK** (bring your own key). If you set `TRACK17_API_KEY`, `SHIP24_API_KEY`, `AFTERSHIP_API_KEY`, or `TRACKINGMORE_API_KEY`, you use that aggregator under **its** terms of service.

The default mode is **local-first** and intended to be **GDPR & LGPD friendly**: email content is parsed locally in memory and is never uploaded to third parties. Only tracking numbers are sent when you explicitly configure an aggregator key. See [SECURITY.md](SECURITY.md).

**Português.** Este é um projeto open-source independente. **Não é afiliado, endossado nem patrocinado** por An Post, DPD, GLS, Fastway, Royal Mail, Evri, CTT, Correos, La Poste, Colissimo, PostNL, bpost, Deutsche Post, DHL, UPS, FedEx, TNT, USPS, Correios, Jadlog, Loggi, Mercado Livre / Mercado Envios, Cainiao, AliExpress, 17TRACK, Ship24, AfterShip, TrackingMore ou qualquer outra transportadora, loja ou agregador citado. Todas as marcas pertencem aos seus respectivos donos.

O rastreio ao vivo opcional é **BYOK** (traga sua própria chave). Se você definir `TRACK17_API_KEY`, `SHIP24_API_KEY`, `AFTERSHIP_API_KEY` ou `TRACKINGMORE_API_KEY`, o uso segue os **termos de serviço** desse provedor.

O modo padrão é **local-first** e pensado para ser **compatível com GDPR e LGPD**: o conteúdo do e-mail é lido localmente em memória e nunca é enviado a terceiros. Só o código de rastreio é enviado quando você configura explicitamente uma chave de agregador. Veja [SECURITY.md](SECURITY.md).

## Development

```bash
npm ci
npm run build
npm test
```

The server requires Node.js 18+. Development and tests require Node.js 20+. TypeScript is compiled in strict mode.

Contributions are welcome. See [CONTRIBUTING.md](CONTRIBUTING.md) and [SECURITY.md](SECURITY.md).

## SUPPORT

If this project saves you time, donations are welcome:

**BTC:** `bc1q0qfnlnxyum9u45stzxe0a7jnhtj4j0usfkqdjw`

Se este projeto for útil, doações são bem-vindas no mesmo endereço BTC acima.

## License

MIT. See [LICENSE](LICENSE). Copyright (c) 2026 manansbdb.
