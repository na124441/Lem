# Noida & Greater Noida Predictive Business Intelligence Architecture (LEM)

## 1. Research Objective & Core Distinction
This intelligence system identifies businesses across **Greater Noida (Tier 1: Knowledge Park I–V, Tier 2: Alpha/Beta/Gamma/Pari Chowk/Jagat Farm/Surajpur/Ecotech)** and **Noida (Tier 3: Sectors 2, 3, 18, 62, 63, etc.)** that are plausible candidates for genuine, economically meaningful technical problems discoverable via **LEM (Local Engineering Marketplace)**.

- **Observation vs. Inference:** Observable business characteristics (e.g., multi-campus student traffic, B2B manufacturing job-shops, diagnostic sample collection volume, multi-platform delivery presence) are strictly separated from latent technical problem hypotheses.
- **Zero-Mock Policy:** No synthetic or fabricated businesses, addresses, websites, or phone numbers are included. All records are tied to verified public sources observed on `2026-12-05`.
- **Probabilistic Model:** Every business carries a conditional probability distribution over candidate technical problems summing to `1.00` (including `Other / Unknown`), plus explicit separation between `p_problem_exists`, `p_painful`, `p_willing_to_pay`, `p_lem_feasible`, and `p_discovery_conversation`.

---

## 2. Geographic Hierarchy
- **Tier 1 (Priority Core):** Knowledge Park I, Knowledge Park II, Knowledge Park III, Knowledge Park IV, Knowledge Park V (Greater Noida, UP 201306 / 201308 / 201310).
- **Tier 2 (Greater Noida Commercial & Industrial Belt):** Alpha I/II, Beta I/II, Gamma I/II, Jagat Farm, Pari Chowk / Omega II, Surajpur Site B/C, Ecotech I, II, III, VI, XII.
- **Tier 3 (Noida Core Clusters):** Sector 18 (retail/healthcare/commercial), Sector 62 (IT/logistics/institutional), Sector 63 (manufacturing/printing/packaging/B2B).

---

## 3. Hierarchical Business Taxonomy
1. `Educational Institutions` (Universities, Engineering/Management Colleges)
2. `Hostels & PG Operators` (Student housing, Co-living, Mess operators)
3. `Clinics & Healthcare Providers` (Multi-specialty hospitals, Dental/Specialist clinics, Pathology & Diagnostic labs, Pharmacies)
4. `Restaurants & Food Services` (QSRs, Campus eateries, Cloud kitchens, Cafes & Bakeries)
5. `Printing, Packaging & Stationery` (Campus print hubs, Commercial offset/flex presses, Corrugated/packaging units)
6. `Manufacturing & Industrial Suppliers` (SPMs, Instruments, Plastics, Metal fabrication, Electronics assembly)
7. `Logistics, Warehousing & Distributors` (Courier hubs, B2B distributors, Cold/dry warehousing)
8. `Retail & Local Marketplaces` (High-street retail, Electronics, Apparel, Grocery)
9. `IT, Professional & Commercial Venues` (Expo/Trade centers, Gymkhana/Hospitality, Consulting, Agencies)

---

## 4. Technical Problem Taxonomy
- **Operational Software (`OP-SW`)**: Manual record-keeping, disconnected Excel sheets, appointment/queue friction, hostel/rent/mess tracking, batch/expiry tracking.
- **Business Systems (`BIZ-SYS`)**: Tally/ERP/POS sync gaps, duplicate data entry, multi-branch/franchise reporting lag, vendor & distributor reconciliation.
- **Data & Analytics (`DATA-AN`)**: Demand/inventory wastage forecasting, student/patient footfall analytics, pricing & margin intelligence.
- **Automation (`AUTO`)**: WhatsApp/PDF order intake & pricing automation, OCR invoice ingestion, automated payment reminders & status updates, compliance/calibration alerts.
- **Digital Infrastructure (`DIG-INF`)**: Outdated static sites, broken booking/intake flows, mobile usability gaps, internal workflow portals.
- **Specialized / Hardware-IoT (`SPEC-IOT`)**: Test-rig telemetry, factory QC logging, QR token counter displays, biometric/meter sub-billing integrations.
- **Other / Unknown (`OTHER`)**: Residual uncertainty bucket ensuring total probability distribution equals `1.00`.

---

## 5. Evidence Quality Rubric (E1–E5)
- **E1**: Direct evidence of a specific technical/operational failure or public request.
- **E2**: Strong indirect evidence from the business itself (e.g., manual WhatsApp intake, job postings for manual data entry, multi-counter queue structure, paper-heavy portals).
- **E3**: Industry-level evidence supporting a plausible bottleneck in that exact business model/scale.
- **E4**: Weak inference from general category characteristics.
- **E5**: Unsupported speculation (prohibited from justifying high confidence).

---

## 6. Transparent Weighted Scoring Model (`prospect_priority_score`, 0–100)
`Score = 100 × (0.20 * P_problem + 0.15 * Severity + 0.15 * Econ_Impact + 0.15 * Tech_Feasibility + 0.10 * Willingness + 0.10 * Decision_Maker_Access + 0.10 * Repeat_Potential + 0.05 * Evidence_Quality)`

Five distinct rankings are computed from these explicit dimensions:
1. `rank_problem_probability`
2. `rank_economic_value`
3. `rank_registration_probability`
4. `rank_paid_project_probability`
5. `rank_founder_field_research` (balances Tier 1 KP proximity, decision-maker reachability, and LEM engineering suitability).
