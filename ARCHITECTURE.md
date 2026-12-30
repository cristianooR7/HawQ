# Architecture

## System overview

HawQ is a Bun monorepo with a TanStack Start web application and two backend services. The ingestion worker reads public market, protocol, and blockchain data on a schedule and writes snapshots to PostgreSQL/TimescaleDB. The Fastify API serves stored data and manages application data, including position records.

The web application combines API responses with selected direct public data sources to render market dashboards, protocol analytics, spot and perpetual markets, prediction markets, and portfolio information.

Stellar is a primary ecosystem integration within the platform. Stellar Horizon provides network data, while Albedo enables browser-based wallet connectivity on Stellar Testnet.

    Public data providers
      DeFiLlama · CoinGecko · Hyperliquid · Polymarket Gamma
      Stellar Horizon · Solana/EVM JSON-RPC · Blockchair
                       │
                       ├─────────────── Web app direct reads
                       │                for selected screens
                       │                Stellar spot markets
                       │                Hyperliquid live prices
                       ▼
             Scheduled ingestion worker
             services/ingestion
                       │
                       ▼
          PostgreSQL + TimescaleDB
          protocols, market metadata,
          chain statistics, snapshots,
          position records
                       │
                       ▼
                Fastify API
                services/api
                       │ JSON over HTTP
                       ▼
         TanStack Start / React web app
                 apps/web
                       │
                       ├─────────────── Albedo wallet
                       │                Stellar Testnet
                       │                Browser connection
                       │
                       └─────────────── Local paper trading
                                        Browser localStorage

The ingestion worker and API operate independently against the same database. The frontend is deployed separately and uses `VITE_HAWQ_API_URL` to locate the API.

Production runs the API and ingestion worker as separate Railway services. The web application is deployed independently.

## Repository components

| Component | Location | Responsibility |
|---|---|---|
| Web application | `apps/web` | TanStack Start, React interface, routing and market dashboards |
| API service | `services/api` | Fastify HTTP API and application data access |
| Ingestion worker | `services/ingestion` | Scheduled external data collection and database ingestion |
| Shared types | `packages/types` | Shared TypeScript contracts and validation schemas |
| Database package | `packages/db` | PostgreSQL/TimescaleDB schema and migrations |
| Infrastructure | `infra` | Local infrastructure and Docker Compose configuration |

## Web application structure

`apps/web/src` contains the main frontend implementation.

| Directory | Responsibility |
|---|---|
| `routes/` | Application pages and route-level logic |
| `components/` | Reusable interface components |
| `hooks/` | Shared React hooks and application data logic |
| `lib/` | API clients, integrations and utility functions |

Important frontend modules include:

- `components/Sidebar.tsx` — Application navigation.
- `components/PositionsTable.tsx` — Position monitoring and live P&L.
- `components/QuantPaperCard.tsx` — Quantitative paper-position display.
- `hooks/useLivePrice.ts` — Live price resolution across supported market types.
- `routes/markets.tsx` — Prediction market discovery.
- `routes/spot.tsx` — Stellar and Hyperliquid spot markets.
- `routes/perps.tsx` — Perpetual market interface.
- `routes/my-positions.tsx` — Position management.

TanStack Router manages navigation, while TanStack Query handles asynchronous data fetching, caching, and periodic refreshes.

## Backend services

### API service

`services/api` contains the Fastify backend.

It exposes HTTP endpoints for application data, market information, analytics, and position management. The frontend consumes these endpoints through the shared API client.

### Ingestion worker

`services/ingestion` collects external data on scheduled intervals, normalises provider responses, and persists historical snapshots.

Its data sources include DeFiLlama, CoinGecko, Hyperliquid, Polymarket Gamma, and supported blockchain RPC providers.

## Stellar integration

HawQ integrates Stellar through two distinct components:

- **Stellar Horizon:** Provides public Stellar network information and market-related data.
- **Albedo:** Provides browser-based wallet connectivity configured for Stellar Testnet.

The wallet connection is handled by the frontend and is separate from the backend ingestion pipeline. Testnet wallet connectivity does not imply mainnet transaction execution or live swap functionality.

## Data and storage

PostgreSQL with TimescaleDB stores application records and historical time-series data.

The database supports protocol metadata, market information, blockchain statistics, historical snapshots, and position records.

The ingestion worker writes collected data, while the Fastify API provides access to persisted application data.

## Deployment

Production infrastructure is separated into independently deployed services:

- **Web:** Frontend application.
- **API:** Fastify backend service.
- **Ingestion:** Scheduled data collection worker.
- **Database:** PostgreSQL/TimescaleDB.

Railway hosts the API and ingestion services, which connect to the configured database. The frontend is deployed separately and communicates with the API through `VITE_HAWQ_API_URL`.

Local development infrastructure is configured through `infra/docker-compose.yml`.
