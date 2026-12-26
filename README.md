# KrishiSetu (कृषीसेतू)
### *"Connecting Farmers to Better Markets"*

**Problem Statement ID:** 26132  
**Problem-statement context:** Government of Maharashtra / Maharashtra State Innovation Society  
**Department:** Maharashtra State Innovation Society (MSIS), Department of Skills, Employment, Entrepreneurship and Innovation  
**Theme:** Agriculture, FoodTech & Rural Development  

> **Project status:** KrishiSetu is a student/hackathon prototype developed in response to the referenced problem statement. It is not an official Government of Maharashtra, MSIS, MSAMB, or e-NAM service, and no government endorsement is claimed. All seeded user identities and contact details are synthetic demo placeholders.

---

## 🌾 Overview

**KrishiSetu** is an authentic agricultural market-intelligence and transaction-enablement web platform designed specifically for Indian farmers, Farmer Producer Organizations (FPOs), and agricultural buyers through demonstration workflows.

Unlike traditional mandi price portals that only display static prices, KrishiSetu's core purpose is:
> **"Tell a farmer where, when, and to whom they can potentially sell, based on real market information, real road logistics deductions, and the farmer's own crop lot details."**

---

## 🛡️ Data Provenance & Demo Separation

In accordance with strict hackathon requirements:
1. **Official price integrity**: Market prices are fetched from connected upstream sources; the application does not invent mandi prices when the source is unavailable. Seeded user and workflow records are synthetic demonstration data, not real buyers or transactions.
2. **Explicit Truthful Empty States**: When upstream data is temporarily unavailable or rate-limited, KrishiSetu communicates `"Live data unavailable from connected source"` or `"Currently no verified buyer matches available"`.
3. **Data Provenance**: Every market price point displays its official source (`source_name`), endpoint (`source_url`), retrieval timestamp (`retrieved_at`), official arrival date (`arrival_date`), and freshness status (`LIVE` / `STALE`). Clickable `[View Source]` citations and `DataSourceBadge` components are embedded throughout the interface.
4. **Segregated Demo Mode**: Development seed accounts and prototype calculation lots are strictly tagged with `is_demo = 1` and visibly labeled with an amber `"DEMO DATA"` badge, completely segregated from live production datasets.

---

## 🚀 Key Features & Differentiators

### 1. "Find My Best Selling Opportunity" & Net Realisation Engine
- Transparently ranks available selling options (APMC Mandis vs. Direct Verified Buyers) by **Estimated Net Realisation (₹ / quintal)**.
- **Formula:**
  $$\text{Gross Market Value} = \text{Price per Quintal} \times \text{Lot Quantity}$$
  $$\text{Net Realisation} = \text{Gross Value} - \text{Transport Cost} - \text{Loading/Unloading} - \text{Mandi Cess} - \text{Storage Cost}$$
  $$\text{Net Realisation Rate} = \frac{\text{Net Realisation}}{\text{Lot Quantity}}$$
- Transport cost is calculated from real road distances using **OpenStreetMap (OSRM)** or user-entered transport quotes.
- Clearly labeled as `"Calculated estimate based on official market data and user-entered assumptions"`.

### 2. Deterministic Buyer-Lot Matching Engine
- Multi-factor mathematical scoring:
  - **Crop Compatibility (30%)**
  - **Variety Match (15%)**
  - **Grade & Quality Match (20%)**
  - **Quantity Range Fit (15%)**
  - **Geographic Distance Decay (10%)**
  - **Price Alignment (10%)**
- Complete mathematical breakdown modal with zero black-box AI scores.

### 3. Role-Based Workflows
- **Farmer Module (Mobile-First)**: Crop lot creation (`LOT-YYYYMMDD-XXXX`), live APMC price exploration, best selling opportunity comparator, counter-offer negotiations, 11-step transaction lifecycle tracking, and agro-weather advisories.
- **Buyer Module**: Business KYC registration, APMC trader license verification, requirement posting, compatible lot discovery, direct offer issuance, order management.
- **FPO Aggregation Hub**: Member farmer produce pooling, automatic quantity aggregation (e.g. 10T + 15T + 8T = 33T), collective institutional buyer bargaining, and member payout share allocation.
- **Admin & Governance Console**: Live Data Health Dashboard (sync status, API latency, and diagnostic telemetry for all official sources), Buyer KYC review queue, Grievance & Dispute Resolution Center, and audit trails.

### 4. Database-Grounded Market Assistant
- Keyword-based commodity and district query matching with support for **English, मराठी (Marathi), and हिन्दी (Hindi)**.
- Queries stored market-price records before forming a response.
- Returns source citations with market names, arrival dates, and prices when matching records exist.
- Uses predefined multilingual response templates; it does not call an external LLM. When records are absent, it reports that live official data is unavailable.

### 5. Multilingual & Rural UX
- Purpose-built agricultural palette: Forest green (`#1b4332`), Warm rice field cream (`#fbfbfa`), Terracotta soil (`#934b00`).
- Large legible typography, a high-contrast palette, and mobile-first layouts intended for low-end smartphones.

---

## 🏗️ Architecture & Tech Stack

```
                                 [ User Browser ]
                       (React 18 + TypeScript + Vite + Tailwind)
                                        │
                         REST API (HTTP / JSON / Proxy)
                                        │
                             [ Express.js Backend ]
                   (Services, Deterministic Math Engines, RAG Assistant)
                                        │
           ┌────────────────────────────┼───────────────────────────┐
           ▼                            ▼                           ▼
[ Official Providers ]        [ SQLite Database ]         [ Routing & Weather ]
• data.gov.in (Agmarknet)     (Normalized Schema,         • OpenStreetMap (OSRM)
• MSAMB Adapter               Provenance Logs,            • Open-Meteo Weather
• e-NAM Adapter               Audit Events)
```

- **Frontend**: React 18, TypeScript, Vite, Tailwind CSS, Lucide Icons, Recharts.
- **Backend**: Express.js, TypeScript, Node.js.
- **Database**: SQLite via `sql.js` (WebAssembly-based JavaScript relational database).
- **Logistics**: OpenStreetMap OSRM Live Road Routing API.
- **Weather**: Open-Meteo Agro-Meteorological Service.
- **Testing**: Vitest automated test suite.

---

## ⚠️ Prototype, Authentication & Deployment Limitations

This repository is intended for learning, demonstration, and hackathon evaluation. It is **not production-ready** for real farmer, buyer, FPO, or government data.

- The current sign-in flow selects seeded demonstration accounts; it does not verify passwords or establish a secure authenticated session.
- Backend API routes do not yet enforce user authentication or role-based authorization. Do not expose this backend to the public internet with real user data.
- Demo identities are synthetic placeholders and must not be treated as real users.
- Configure `CORS_ORIGINS` to your exact frontend origin(s) before deployment. CORS is not a replacement for authentication or authorization.
- Use your own data.gov.in API key locally in `server/.env`. Never commit credentials, `.env` files, or local database files.
- Review applicable third-party API terms, privacy requirements, and security controls before any real-world deployment.

## 🛠️ Setup & Installation

### Prerequisites
- Node.js (v18+)
- npm (v9+)

### Installation
```bash
# Clone the repository
git clone https://github.com/YOUR_USERNAME/KrishiSetu.git
cd KrishiSetu

# Install dependencies exactly from the committed lockfile
npm ci
```

### Environment Variables
Copy `.env.example` to `server/.env` and edit the private file locally:
```powershell
Copy-Item .env.example server/.env
```

Set `DATA_GOV_IN_API_KEY` to your own data.gov.in key inside `server/.env`. Keep that file private and never commit it. The key is optional for starting the application; without it, live Agmarknet synchronization is reported as unavailable and the application does not send an empty-key request.

The template also sets `CORS_ORIGINS` to the local Vite frontend. When deploying, replace it with the exact frontend origin(s), comma-separated. `DB_PATH` points to a local SQLite file that is intentionally excluded from Git.

### Running Locally
```bash
# Run both Server and Client in development mode
npm run dev

# Or run separately:
# In terminal 1 (Server on http://localhost:4000):
npm run dev:server

# In terminal 2 (Client on http://localhost:5173):
npm run dev:client
```

### Running Automated Tests
```bash
# Execute Vitest test suite
npm run test
```

---

## 🧪 Automated Test Suite

KrishiSetu includes a comprehensive automated test suite covering:
1. `tests/zero_fake_data.test.ts`: **Mandatory Test** verifying that when upstream market APIs fail, rate-limit, or timeout, the system never returns fake prices.
2. `tests/net_realisation.test.ts`: Verifies exact mathematical deduction of transport, loading, storage, and mandi cess.
3. `tests/matching_engine.test.ts`: Verifies deterministic buyer compatibility formulas and subscores.
4. `tests/transaction_fsm.test.ts`: Verifies the 11-step transaction state machine and event logging.
5. `tests/data_provenance.test.ts`: Verifies that all market records contain complete provenance metadata.
6. `tests/stale_detection.test.ts`: Verifies freshness classification (>24h `STALE`).
7. `tests/lot_lifecycle.test.ts`: Verifies lot lifecycle transitions and related workflow rules.

---

## 📜 Documentation Index
- [`DATA_SOURCES.md`](DATA_SOURCES.md): Detailed audit of official data sources, API limitations, update frequency, and legal status.
- [`ASSUMPTIONS.md`](ASSUMPTIONS.md): Explicit classification of official data vs user-entered quotes vs calculated estimates.

---

## 🏛️ Acknowledgements & Problem Statement Alignment
- **Problem Statement ID:** 26132 (Strengthening market linkages and price discovery for farmers)
- **Organization:** Government of Maharashtra (Maharashtra State Innovation Society)
- **Theme:** Agriculture, FoodTech & Rural Development
