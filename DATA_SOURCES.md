# Data Sources Audit & Integration Specification: KrishiSetu

This document outlines the official data sources investigated, integrated, or abstracted into the **KrishiSetu** platform in strict compliance with the **No Fake Data** and **Data Provenance** requirements.

---

## 1. Open Government Data (OGD) Platform India / Agmarknet API

| Parameter | Details |
| :--- | :--- |
| **Official Portal** | [data.gov.in](https://data.gov.in/) / [Agmarknet 2.0](https://agmarknet.gov.in/) |
| **Resource ID** | `9ef84268-d588-465a-a308-a864a43d0070` ("Current Daily Price of Various Commodities from Various Markets (Mandi)") |
| **API Endpoint** | `https://api.data.gov.in/resource/9ef84268-d588-465a-a308-a864a43d0070` |
| **Integration Status** | **IMPLEMENTED** (Live REST integration; a personal API key is required, and runtime availability is reported by the application) |
| **Available Fields** | `state`, `district`, `market`, `commodity`, `variety`, `grade`, `arrival_date`, `min_price`, `max_price`, `modal_price` |
| **Update Frequency** | Daily (uploaded directly by APMC market reporting officers) |
| **Authentication** | API Key (`api-key` query parameter) |
| **Rate Limits** | Shared sample keys are rate-limited to 10 records per request. KrishiSetu supports custom personal API keys via `.env` (`DATA_GOV_IN_API_KEY`) and implements intelligent 15-minute response caching to prevent HTTP 429 errors. |
| **Zero-Fake Guarantee** | If data.gov.in returns HTTP 429 or network timeouts occur, KrishiSetu reports status as `RATE_LIMITED` / `UNAVAILABLE` and never fabricates prices. |

---

## 2. Maharashtra State Agricultural Marketing Board (MSAMB)

| Parameter | Details |
| :--- | :--- |
| **Official Portal** | [msamb.com](https://www.msamb.com/) / [MSAMB APMC Price Info](https://www.msamb.com/ApmcDetail/APMCPriceInformation) |
| **Integration Status** | **INTEGRATION PENDING (Adapter Configured)** |
| **Reasoning** | MSAMB operates primarily via the internal **Marknet Project** computer system where APMCs upload daily arrivals. MSAMB does not provide an open, public-facing REST API for external third-party developers without formal Directorate authorization. |
| **Compliance Rule (Sec 2 & Sec 48)** | "Do not bypass authentication, CAPTCHAs, or private APIs. If an official source does not expose a usable API, do not invent an API." |
| **Platform Behavior** | KrishiSetu maintains the `MSAMBProvider` adapter with verified portal URLs, APMC market codes (`MSAMB-NSK-01`, `MSAMB-PUN-01`, etc.), and reports integration status truthfully in the Admin Data Health Monitor. |

---

## 3. National Agriculture Market (e-NAM)

| Parameter | Details |
| :--- | :--- |
| **Official Portal** | [enam.gov.in](https://enam.gov.in/) |
| **Integration Status** | **INTEGRATION PENDING (Adapter Configured)** |
| **Reasoning** | Direct programmatic REST access requires enterprise MOU / National Agriculture Portal credential approval. |
| **Platform Behavior** | KrishiSetu identifies whether APMC yards are e-NAM integrated (`enam_integrated: 1`) and links farmers to official auction trade slips. |

---

## 4. OpenStreetMap (OSRM Live Routing API)

| Parameter | Details |
| :--- | :--- |
| **Service** | [Project OSRM](http://project-osrm.org/) / OpenStreetMap Driving Router |
| **Endpoint** | `http://router.project-osrm.org/route/v1/driving/{originLon},{originLat};{destLon},{destLat}?overview=false` |
| **Integration Status** | **LIVE & OPERATIONAL** |
| **Output** | Authentic driving road distance (meters $\rightarrow$ km) and transit duration (seconds $\rightarrow$ hours) between farmer farmgate and any APMC market / buyer warehouse across Maharashtra. |
| **Fallback** | If network is unavailable, calculates Great-Circle Haversine distance with a standard 1.28x road winding factor, clearly marked with `quote_source: 'HAVERSINE_ESTIMATE'`. |

---

## 5. Open-Meteo Agro-Meteorological Service

| Parameter | Details |
| :--- | :--- |
| **Service** | [Open-Meteo Weather API](https://open-meteo.com/) |
| **Endpoint** | `https://api.open-meteo.com/v1/forecast` |
| **Integration Status** | **LIVE & OPERATIONAL** |
| **Output** | Real-time temperature, windspeed, WMO weather codes, and 5-day precipitation forecasts for crop harvest and dispatch risk evaluation. |
