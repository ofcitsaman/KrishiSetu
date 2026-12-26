# KrishiSetu: Data Classifications & Calculation Assumptions

To ensure complete transparency and eliminate ambiguity for farmers, buyers, and government officials, this document explicitly defines what constitutes **Official Data**, **User-Entered Data**, **Calculated Estimates**, and **Segregated Demo Records**.

---

## 1. Data Classification Matrix

| Data Category | Definition | Visual Badge / Label | Example |
| :--- | :--- | :--- | :--- |
| **Official Data** | Unaltered wholesale market arrival and price records retrieved directly from official government databases (`data.gov.in`, Agmarknet, MSAMB). | `LIVE OFFICIAL DATA` or `STALE DATA (>24h)` | Lasalgaon APMC: ₹2,850/quintal (Source: data.gov.in Agmarknet API, Date: 23 Aug 2026). |
| **User-Entered Data** | Data entered by users through the prototype workflows. | User profile attribute / Form Input | Lot quantity: 80 quintals, Asking price: ₹2,750/quintal, Moisture: 11.5%, Custom transport quote: ₹1,800. |
| **Calculated Estimates** | Values derived using documented, transparent mathematical formulas combining official quotes and user costs. | `CALCULATED ESTIMATE` | Estimated Net Realisation: ₹2,580/quintal after deducting ₹180/q road transport, ₹15/q loading, and 1% APMC cess. |
| **Segregated Demo Data** | Isolated records used for platform development and workflow testing. Tagged with `is_demo = 1`. | `DEMO DATA` | Demo Buyer: Demo Buyer One, Demo Lot: LOT-20260823-1001. |
| **Unavailable Data** | Truthful notification when live connection or official records do not exist. | `DATA UNAVAILABLE` | "Live data unavailable from connected source for selected market." |

---

## 2. Mathematical Calculation Formulas

### A. Net Realisation Formula
$$\text{Gross Market Value} = \text{Quoted Price per Quintal} \times \text{Lot Quantity}$$
$$\text{Transport Cost} = \begin{cases} 
\text{User-Entered Transport Quote} & \text{if custom quote provided} \\ 
\text{Base Charge} + (\text{OSRM Distance km} \times \text{Rate/km}) & \text{if auto routing enabled} \\
0 & \text{if Buyer covers logistics} 
\end{cases}$$

$$\text{Loading & Unloading Cost} = \text{Loading Rate (Default ₹15/q)} \times \text{Lot Quantity}$$
$$\text{Mandi Cess} = \begin{cases} 
1.0\% \times \text{Gross Market Value} & \text{if APMC Mandi yard} \\
0 & \text{if direct verified buyer} 
\end{cases}$$

$$\text{Storage Cost} = \text{Storage Days} \times \text{Storage Rate (₹2.5/q/day)} \times \text{Lot Quantity}$$

$$\text{Estimated Net Realisation} = \text{Gross Market Value} - \text{Transport} - \text{Loading} - \text{Mandi Cess} - \text{Storage}$$
$$\text{Net Realisation Rate} = \frac{\text{Estimated Net Realisation}}{\text{Lot Quantity}}$$

### B. Freight Rate Tiers (Auto OSRM Routing)
- **Small Commercial Vehicle (SCV - Tata Ace / Mahindra Bolero)**: Up to 20 quintals $\rightarrow$ Base ₹500 + ₹16 / km.
- **Medium Goods Vehicle (MGV - 6-Wheeler Eicher Truck)**: Up to 70 quintals $\rightarrow$ Base ₹1,200 + ₹24 / km.
- **Heavy Commercial Vehicle (HCV - Multi-Axle Multi-Tonne Truck)**: Greater than 70 quintals $\rightarrow$ Base ₹2,500 + ₹34 / km.

### C. Buyer Matching Compatibility Score Formula
$$\text{Total Compatibility (\%)} = (S_{\text{crop}} \times 0.30) + (S_{\text{variety}} \times 0.15) + (S_{\text{grade}} \times 0.20) + (S_{\text{qty}} \times 0.15) + (S_{\text{dist}} \times 0.10) + (S_{\text{price}} \times 0.10)$$

Where:
- $S_{\text{crop}}$: 100% for exact commodity match, else 0%.
- $S_{\text{variety}}$: 100% exact variety, 75% for FAQ/Any, 0% mismatch.
- $S_{\text{grade}}$: 100% for matching or superior grade, 60% for acceptable variance.
- $S_{\text{qty}}$: 100% if lot quantity is within buyer [min, max] range, else linear ratio.
- $S_{\text{dist}}$: $\max(0, 100 - (\text{Distance km} / 5))$.
- $S_{\text{price}}$: 100% if asking price $\le$ buyer price ceiling, else penalty proportional to variance.

### D. Trust Score Calculation Formula
Trust scores are **NEVER** generated arbitrarily. They require a minimum of 3 completed orders and are calculated exclusively from verified transaction event logs:
$$\text{Trust Score} = (R_{\text{completion}} \times 0.50) + (R_{\text{payment\_punctuality}} \times 0.50) - (R_{\text{dispute}} \times 1.50)$$
If fewer than 3 completed deals exist, the platform explicitly displays:
> *"Trust score unavailable: insufficient transaction history (minimum 3 completed transactions required)."*
