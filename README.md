# HawQ

### DeFi Intelligence. Market Analytics. Precision Trading.

**HawQ** is a multi-market DeFi intelligence and non-custodial trading analytics platform designed to bring market discovery, real-time data, portfolio visibility, and quantitative analysis into one unified experience.

Built with a focus on the Stellar ecosystem, HawQ combines Stellar market infrastructure with cross-chain market intelligence, prediction markets, perpetual markets, and quantitative trading tools.

The platform is designed to make complex market information more accessible while providing traders with the tools to monitor opportunities, understand market movements, and evaluate trading strategies.

---

## Table of Contents

1. Overview
2. Vision and Philosophy
3. Core Features
4. Supported Ecosystems and Integrations
5. Stellar Integration
6. Wallet Connectivity
7. Market Intelligence
8. Spot Markets
9. Perpetual Markets
10. Prediction Markets
11. Portfolio and Position Tracking
12. Quantitative Analytics
13. Technology Stack
14. Project Architecture
15. Getting Started
16. Environment Configuration
17. Development
18. Security and Data Integrity
19. Current Limitations
20. Roadmap
21. Contributing

---

## 1. Overview

HawQ is a DeFi analytics and market intelligence platform that brings together several trading and market-data environments.

Rather than focusing exclusively on a single asset class or blockchain, HawQ aims to provide a unified interface for exploring different markets and monitoring trading activity.

The platform currently incorporates:

- Stellar ecosystem integration.
- Stellar spot market discovery.
- Hyperliquid market data.
- Cryptocurrency perpetual markets.
- Prediction market discovery and monitoring.
- Portfolio and position tracking.
- Live market price monitoring.
- Quantitative paper trading.
- Albedo wallet connectivity for Stellar Testnet.

HawQ is being developed with an emphasis on reliable market data, clear information architecture, and an interface that makes complex financial information easier to interpret.

## 2. Vision and Philosophy

The long-term vision behind HawQ is to build a sophisticated DeFi intelligence environment where market participants can discover opportunities, analyse market behaviour, and evaluate strategies across multiple ecosystems.

Three principles guide development:

**Precision**

Market information should be presented clearly, with a distinction between live data, simulated activity, and actual on-chain operations.

**Intelligence**

Market discovery and analytics should extend beyond simple price displays, providing users with useful information for understanding market behaviour.

**Accessibility**

Complex market infrastructure should be accessible through an intuitive interface without sacrificing technical depth.

## 3. Core Features

### Unified Market Discovery

HawQ brings multiple market categories into a unified discovery experience.

Users can explore different market environments without navigating between entirely separate applications.

### Multi-market Intelligence

The platform incorporates market information from different ecosystems, including Stellar and Hyperliquid.

### Live Market Monitoring

Market prices and available market information are refreshed periodically to provide updated market visibility.

### Position Management

Users can monitor their recorded positions, inspect entry prices, and compare positions against available live market prices.

### Quantitative Paper Trading

HawQ includes a paper-trading environment for evaluating strategies without treating simulated trades as actual exchange transactions.

---

## 4. Supported Ecosystems and Integrations

| Ecosystem / Service | Integration |
|---|---|
| Stellar | Blockchain ecosystem integration |
| Stellar Horizon | Stellar network data |
| Albedo | Stellar wallet connectivity |
| Hyperliquid | Spot and perpetual market data |
| Prediction markets | Market discovery and monitoring |

The platform is designed to expand its integrations as additional data providers and blockchain infrastructure become available.

---

## 5. Stellar Integration

Stellar is a central part of HawQ's ecosystem strategy.

The platform incorporates Stellar market infrastructure to make Stellar-based assets and trading pairs more accessible through its interface.

Current Stellar-related functionality includes:

- Stellar spot market discovery.
- Stellar exchange pair visibility.
- Stellar market data retrieval through Horizon.
- Stellar-first presentation in the Spot interface.
- Albedo wallet connection on Stellar Testnet.

The Spot interface prioritises Stellar pairs before Hyperliquid pairs, making the Stellar ecosystem the primary discovery experience.

### Stellar Testnet

Wallet connectivity is currently configured for Stellar Testnet.

Testnet functionality provides a development environment for testing wallet interactions and validating Stellar integration without presenting test assets as real mainnet funds.

---

## 6. Wallet Connectivity

### Albedo Wallet Integration

HawQ includes wallet connectivity through **Albedo**, a wallet provider for the Stellar ecosystem.

The integration allows users to connect their Albedo wallet within the HawQ interface using Stellar Testnet.

Wallet connectivity is an important part of developing HawQ's Stellar-native experience.

The integration is intended to provide the foundation for future wallet-aware functionality and deeper interaction with Stellar infrastructure.

**Network:** Stellar Testnet

**Wallet provider:** Albedo

**Blockchain ecosystem:** Stellar

Wallet connection should be distinguished from transaction execution. Connecting a wallet does not, by itself, mean that swaps, trading orders, or other transactions are enabled.

---

## 7. Market Intelligence

HawQ brings market information from different environments into a unified interface.

The market intelligence layer is designed to support:

- Market discovery.
- Asset monitoring.
- Price visibility.
- Market categorisation.
- Prediction market exploration.
- Cross-ecosystem market awareness.

Market information is retrieved from the respective providers and presented through dedicated interfaces.

---

## 8. Spot Markets

The Spot interface provides visibility into available spot trading pairs.

It combines Stellar and Hyperliquid spot market information.

### Features

- Stellar markets displayed first.
- Hyperliquid markets displayed after Stellar pairs.
- Market search.
- Live market information.
- Price visibility.
- Market-specific selection.
- Market venue identification.

The interface uses market-specific information to distinguish between Stellar and Hyperliquid assets.

Stellar data is retrieved through the Stellar integration, while Hyperliquid provides the corresponding market data for its supported assets.

**Important:** The current HawQ spot interface includes demo-only swap functionality. Displaying a market or connecting a wallet does not imply that an executable swap is available.

---

## 9. Perpetual Markets

HawQ incorporates Hyperliquid perpetual market information.

The Perps interface is designed to provide visibility into perpetual markets and their available market data.

### Features

- Perpetual market discovery.
- Live market prices.
- XLM prioritisation in the market listing.
- Market selection.
- Entry-price visibility.
- Paper-position evaluation.

Hyperliquid provides the underlying perpetual market data.

HawQ's interface is designed to make this information accessible without requiring users to navigate the underlying data provider directly.

---

## 10. Prediction Markets

HawQ includes prediction market discovery and monitoring.

The prediction market interface provides access to available markets across different categories and geographical regions.

### Features

- Nigeria market discovery.
- Global market discovery.
- Category filtering.
- Search functionality.
- Market grouping.
- Periodic data refresh.
- Market creation functionality for supported administrative workflows.

Nigeria markets are presented separately from other available markets to improve discovery and organisation.

The interface also filters expired markets from the Nigeria starter-pack publishing workflow.

---

## 11. Portfolio and Position Tracking

HawQ includes a position management interface designed to provide a unified view of recorded trading activity.

The My Positions interface brings together position information and available live market prices.

### Features

- Position monitoring.
- Entry-price visibility.
- Current market-price comparison.
- Live profit and loss calculations.
- Position status.
- Product-specific price retrieval.

The live-price integration supports different position categories:

- Prediction market positions.
- Perpetual market positions.
- Spot market positions.

Where an available market price cannot be identified, HawQ displays an unavailable value rather than inventing a price.

---

## 12. Quantitative Analytics

HawQ's quantitative component is designed to support strategy evaluation and market analysis.

The current implementation includes quantitative paper-position monitoring.

### Quant Paper Trading

The Quant Paper Card provides visibility into a locally stored paper position.

It includes:

- Asset identification.
- Position direction.
- Entry price.
- Current market price.
- Position quantity.
- Allocated capital.
- Fee assumptions.
- Estimated profit and loss.

The current paper-position information is stored locally in the browser.

This is intended for strategy evaluation and should not be confused with an exchange-connected trading account.

### Future Quantitative Development

The longer-term direction includes:

- Strategy evaluation.
- Quantitative market analytics.
- Historical performance analysis.
- Trading signal research.
- Risk and exposure analysis.
- Backtesting infrastructure.

These are development objectives, not claims of currently completed functionality.

---

## 13. Technology Stack

HawQ uses a modern web development stack.

| Technology | Purpose |
|---|---|
| React | Frontend application |
| TypeScript | Application development |
| TanStack Router | Application routing |
| TanStack Query | Data fetching and caching |
| Tailwind CSS | Interface styling |
| Bun | JavaScript runtime and package management |
| Python | Development-time patch automation, where used |
| Stellar Horizon | Stellar network data |
| Albedo | Stellar wallet connectivity |
| Hyperliquid API | Market data integration |

The frontend is organised into routes, reusable components, hooks, and API integration modules.

---

## 14. Project Architecture

The repository is organised into application, package, and service directories.

```text
HawQ/
│
├── apps/
│   └── web/
│       └── src/
│           ├── components/
│           │   ├── Sidebar.tsx
│           │   ├── PositionsTable.tsx
│           │   ├── QuantPaperCard.tsx
│           │   └── ...
│           │
│           ├── hooks/
│           │   ├── useLivePrice.ts
│           │   └── ...
│           │
│           ├── routes/
│           │   ├── markets.tsx
│           │   ├── spot.tsx
│           │   ├── perps.tsx
│           │   ├── my-positions.tsx
│           │   └── ...
│           │
│           └── ...
│
├── packages/
│
├── services/
│
├── infra/
│
└── package.json
```

The frontend contains the user-facing application, while the packages and services directories contain the project's supporting modules and backend services.

---

## 15. Getting Started

### Prerequisites

Before running HawQ locally, ensure you have:

- [Bun](https://bun.sh/) installed.
- Git installed.
- Access to the HawQ repository.
- Docker, if running the local database infrastructure.

### Clone the Repository

```bash
git clone https://github.com/rikkk-j/HawQ.git
```

Navigate into the project:

```bash
cd HawQ
```

### Install Dependencies

```bash
bun install
```

### Start the Web Application

Navigate to the web application:

```bash
cd apps/web
```

Install its dependencies if required by the workspace configuration:

```bash
bun install
```

Inspect the available development script:

```bash
Get-Content package.json
```

Run the development command defined in the web application's package configuration.

### Start Backend Services

From the repository root:

```bash
bun run api:dev
```

For ingestion development:

```bash
bun run ingestion:dev
```

### Database Infrastructure

Start the local database infrastructure:

```bash
bun run db:up
```

Stop it with:

```bash
bun run db:down
```

---

## 16. Environment Configuration

HawQ uses external services and data providers for its integrations.

Configuration should be supplied through environment variables rather than hardcoded credentials.

Depending on the enabled services, local development may require configuration for:

- Backend API services.
- Database connectivity.
- Data-provider endpoints.
- Stellar network configuration.
- Wallet integration.
- Administrative operations.

Create environment files using the variable names documented by the corresponding application and service configuration.

Never commit private keys, administrative credentials, API secrets, or sensitive wallet information to version control.

---

## 17. Development

HawQ is actively developed, with an emphasis on modular architecture and reusable application components.

### Frontend Development

Frontend functionality is organised around:

- Route-level application pages.
- Reusable UI components.
- Shared data hooks.
- API integration modules.
- Query-based market data retrieval.

### Data Refresh

Market data is refreshed at provider-specific intervals.

Examples in the current implementation include:

| Data | Refresh interval |
|---|---:|
| Hyperliquid mids | 3 seconds |
| Stellar spot markets | 5–10 seconds |
| Hyperliquid spot markets | 10 seconds |
| Perpetual markets | 10 seconds |
| Prediction markets | 15 seconds |

These intervals are application query refresh settings, not guarantees of exchange execution latency.

---

## 18. Security and Data Integrity

Security and data integrity are important considerations in HawQ's development.

The platform distinguishes between:

- Live market information.
- Locally recorded paper positions.
- Testnet wallet connectivity.
- Demo-only trading functionality.

A wallet connection should never be represented as proof that funds have been transferred or that a transaction has been executed.

Similarly, simulated positions should not be represented as actual exchange positions.

Future integrations involving transaction signing, asset transfers, or trading execution will require appropriate wallet permissions, transaction validation, and security reviews.

Users should never share wallet recovery phrases or private keys with HawQ.

---

## 19. Current Limitations

HawQ is under active development. Some functionality is still being validated.

Current limitations include:

- Albedo connectivity is configured for Stellar Testnet.
- Spot swap functionality is demo-only.
- Quantitative positions are paper trades.
- Quant paper-position information is stored locally in the browser.
- Live market availability depends on external providers.
- Some advanced analytics capabilities remain under development.

The distinction between available functionality and planned functionality is intentional.

---

## 20. Roadmap

The following areas represent the intended direction of HawQ's continued development.

### Stellar Ecosystem

- Further Stellar network integration.
- Expanded Stellar asset discovery.
- Deeper wallet-aware functionality.
- Mainnet integration after appropriate testing.
- Additional Stellar-native market infrastructure.

### Market Intelligence

- Expanded market coverage.
- More comprehensive market analytics.
- Improved market discovery.
- Additional data-provider integrations.

### Quantitative Analytics

- Advanced strategy research.
- Historical market analysis.
- Backtesting.
- Strategy performance reporting.
- Risk analytics.

### Portfolio Intelligence

- More comprehensive position monitoring.
- Improved cross-market portfolio visibility.
- Expanded performance analytics.
- Enhanced historical tracking.

### Platform Development

- Improved performance.
- Expanded application architecture.
- Stronger data validation.
- Additional security reviews.
- More comprehensive testing.

---

## 21. Contributing

Contributions, technical feedback, and development discussions are welcome.

When contributing:

1. Keep changes modular and maintainable.
2. Preserve existing application conventions.
3. Validate market data before presenting it.
4. Clearly distinguish simulated functionality from live functionality.
5. Avoid committing credentials or private keys.
6. Test affected application routes before submitting changes.

---

## Project

**HawQ — DeFi Intelligence & Market Analytics**

GitHub: https://github.com/rikkk-j/HawQ

Built with a focus on Stellar, market intelligence, and quantitative trading research.

*Precision in every market.*

## Soroban prediction market (Stellar testnet)

- Contract ID: `CBG24W4IQAZZY6DESXVMOSQX3CGIYFQYUTSSUNKOSROGQZ2KCI4LNPZS`
- Explorer: https://stellar.expert/explorer/testnet/contract/CBG24W4IQAZZY6DESXVMOSQX3CGIYFQYUTSSUNKOSROGQZ2KCI4LNPZS
- Upload tx: `cf70ca85e73016c0518f9e8bb4cdc8e57ef778d05b261e6029c47999dfaf8562`
- Create tx: `7d940b57a63beb48899ff35f99c210253f594f3015507c1d2436e4b7e31b02b8`
- Init tx: `7491f893df5ee447ebc66042b330a0bb4a89444a236d228a7c49c5d3e5e6aad5`

Deployed to testnet. The Markets page has an on-chain section that calls this contract. Other prediction cards remain demo trades.
