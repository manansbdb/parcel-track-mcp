<p align="center">
  <img src="assets/banner.svg" alt="parcel-track-mcp-server banner" width="100%" />
</p>

<p align="center">
  <img alt="MIT License" src="https://img.shields.io/badge/license-MIT-green.svg" />
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-strict-3178C6.svg" />
  <img alt="MCP" src="https://img.shields.io/badge/MCP-server-6E56CF.svg" />
  <img alt="Europe South America Global" src="https://img.shields.io/badge/coverage-Europe%20%2B%20South%20America%20%2B%20Global-0E7490.svg" />
  <img alt="Email Auto-Extract" src="https://img.shields.io/badge/email-auto--extract-D97706.svg" />
  <img alt="CI" src="https://github.com/manansbdb/parcel-track-mcp/actions/workflows/ci.yml/badge.svg" />
</p>

# parcel-track-mcp-server

Unified parcel tracking MCP server for Europe, South America, and global couriers, with automatic tracking-code extraction from email and a local watchlist that reports only what changed.

Servidor MCP de rastreio unificado para Europa, América do Sul e transportadoras globais, com extração automática de códigos a partir de e-mails e uma watchlist local que detecta mudanças.

## What it does / O que faz

**English.** `parcel-track-mcp-server` lets an AI assistant read a shipping email, extract tracking numbers, detect the carrier, save the parcel, and follow later movements. It works with zero API keys using a local watchlist and official carrier URLs. Optional free-tier aggregator keys unlock live checkpoints. Demo mode seeds realistic An Post, DPD, Correios, and DHL samples.

**Português.** O `parcel-track-mcp-server` permite que um assistente de IA leia o e-mail de envio, extraia o código de rastreio, identifique a transportadora, salve a encomenda e acompanhe as próximas atualizações. Funciona sem chave de API, com watchlist local e URL oficial da transportadora. Chaves opcionais de agregadores liberam eventos ao vivo. O modo demo já vem com exemplos de An Post, DPD, Correios e DHL.

```mermaid
flowchart LR
  Email[Email inbox] --> Extract["parcel_extract_from_email"]
  Extract --> Detect[Carrier detection]
  Detect --> Watchlist[Local watchlist]
  Detect --> Track[Live tracking providers]
  Watchlist --> Diff["parcel_check_updates"]
  Track --> Diff
  Diff --> AI[AI assistant]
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

## Development

```bash
npm ci
npm run build
npm test
```

Requires Node.js 18+. TypeScript is compiled in strict mode.

## SUPPORT

If this project saves you time, donations are welcome:

**BTC:** `bc1q0qfnlnxyum9u45stzxe0a7jnhtj4j0usfkqdjw`

## License

MIT. See [LICENSE](LICENSE).
