# LEM Autonomous Business Research & Outreach Report (Full Dataset: 100 Businesses)

**Date:** 2026-12-06  
**Source Dataset:** `research/businesses.csv` (Immutable backup: `LEM_Research/input/business.csv`)  
**Scope:** Complete 100-business research across Batches 1–7 (`LEM-PROS-001` through `LEM-PROS-100`)  
**Approval Gate:** **0 emails sent · 0 automated calls placed · 0 appointments booked** (Pending human approval)

---

## 1. Dataset Overview

| Metric | Count | Share | Notes |
|---|---:|---:|---|
| Total Businesses in Dataset | 100 | 100.0% | Unique `business_id`s: 100; Unique names: 100 |
| Successfully Researched Businesses | 100 | 100.0% | 100% completion across Batches 1–7 |
| Duplicate / Sub-Unit / Related Records Flagged | 4 | 4.0% | `022` (Blood Bank inside `021`), `020` (restaurant inside `008`), `024/025` (co-located I.T.S. campus) |
| Closed / Stale Records Flagged | 2 | 2.0% | `045` (More Than Cafe reported closed), `023` (Dr. Nagar moved to Yatharth Omega-I) |
| Businesses with Verified Official/Brand Websites | 78 | 78.0% | Up from 45 in raw CSV |
| Businesses with Verified Official/Public Emails | 79 | 79.0% | 0 in raw CSV → 79 discovered & verified |
| Businesses with Verified Public Phone Numbers | 92 | 92.0% | Up from 13 in raw CSV |
| Named Decision-Makers Identified | 76 | 76.0% | Directors, Founders, MDs, CEOs, Principals, Partners |

---

## 2. Research Findings & Distributions

### Industry Distribution (Original Category Taxonomy)
| Category | Count |
|---|---:|
| Clinics & Healthcare Providers | 19 |
| Manufacturing & Industrial Suppliers | 16 |
| IT, Professional & Commercial Venues | 14 |
| Educational Institutions | 14 |
| Printing, Packaging & Stationery | 14 |
| Restaurants & Food Services | 13 |
| Hostels & PG Operators | 7 |
| Retail & Local Marketplaces | 2 |
| Logistics, Warehousing & Distributors | 1 |

### Technology Maturity Distribution (Researched)
| Technology Maturity Tier | Count |
|---|---:|
| Medium | 33 |
| Low-Medium | 23 |
| High | 23 |
| Medium-High | 11 |
| Low | 10 |

### Priority Score Distribution (100-Point Model)
| Priority Tier | Score Band | Count |
|---|---|---:|
| High priority | 80–100 | 48 |
| Medium priority | 60–79 | 34 |
| Low priority | 40–59 | 16 |
| Research later | < 40 | 2 |

---

## 3. Outreach Readiness

- **Personalized Email Drafts Prepared:** 100 / 100 (`LEM_Research/outreach/email_drafts/`)
- **Individual Phone Scripts Prepared:** 100 / 100 (`LEM_Research/outreach/phone_scripts/`)
- **Outreach Status Breakdown:**
  - `READY_FOR_APPROVAL`: **76**
  - `CONTACT_IDENTIFIED`: **4**
  - `ON_HOLD`: **14**
  - `RESEARCH_COMPLETED`: **5**
  - `INVALID_CONTACT`: **1**
- **Records Flagged for Manual Verification / Field Lookup:** 5 records with zero public email/phone online (`030`, `042`, `048`, `065`).

---

## 4. Engineering Opportunity Analysis (285 BTNA Hypotheses)

Prioritizing practical, simplest-effective engineering interventions rather than forced AI/ML hype:

| Engineering Category | Hypotheses Count | Typical Use Cases Observed |
|---|---:|---|
| Software Engineering | 113 | Practical workflow, BOM/WIP, inventory, CRM, or compliance automation |
| Data Engineering | 75 | Practical workflow, BOM/WIP, inventory, CRM, or compliance automation |
| Web and Mobile Applications | 44 | Practical workflow, BOM/WIP, inventory, CRM, or compliance automation |
| Systems Integration | 21 | Practical workflow, BOM/WIP, inventory, CRM, or compliance automation |
| IoT / Embedded Systems | 17 | Practical workflow, BOM/WIP, inventory, CRM, or compliance automation |
| Automation and Robotics | 6 | Practical workflow, BOM/WIP, inventory, CRM, or compliance automation |
| AI / Machine Learning | 5 | Practical workflow, BOM/WIP, inventory, CRM, or compliance automation |
| Cloud Infrastructure | 3 | Practical workflow, BOM/WIP, inventory, CRM, or compliance automation |
| Other Engineering | 1 | Practical workflow, BOM/WIP, inventory, CRM, or compliance automation |

---

## 5. High-Priority Businesses & Top 30 Shortlist

The **Top 30 most promising businesses** for Wave 1 LEM outreach—complete with verified representatives, contact channels, research findings, potential technical opportunities, confidence levels, 100-point scores, outreach strategies, and full personalized email drafts—are compiled in:

- [top_30_shortlist.md](file:///d:/LEM/LEM_Research/reports/top_30_shortlist.md)

### Top 15 Preview (High-Priority SMEs Leading Wave 1)

| Rank | ID | Business Name | Industry | Score | Representative | Primary Channel |
|---:|---|---|---|---:|---|---|
| 1 | LEM-PROS-078 | Vedanshi Industries (PEB) | Manufacturing & Industrial Suppliers (PEB & Structural Steel Fabrication) | **90** | Vikas Sharma | Direct Email (Vikassharma.1618@gmail.com) + Phone (+91 9870340080, +91 8384802066) |
| 2 | LEM-PROS-081 | S.P. Wiretech India Pvt. Ltd. | Manufacturing & Industrial Suppliers (Steel Wire & Metal Component Fabrication) | **90** | Vipul Garg | Direct Email (vipul_garg@hotmail.com) + Phone (+91-9818331896) |
| 3 | LEM-PROS-071 | Reliable Packaging (Unit 2) | Printing, Packaging & Stationery (Corrugated Box Manufacturing) | **88** | Nikhil Sipani | Email (info@relpackaging.com) + Phone (+91 89296 47575) |
| 4 | LEM-PROS-079 | Adarsh Thermopack Ind. Pvt. Ltd. | Printing, Packaging & Stationery (Industrial Thermocol / EPS Packaging) | **88** | Vipin Mahna | Email (kapilkchawla@gmail.com) + Phone (+91-9810077547) |
| 5 | LEM-PROS-066 | 3I Tech Engineers | Manufacturing & Industrial Suppliers / Dairy & Cold Storage Machinery | **87** | Chandra Mohan | Direct Email (chandra.mohan@3itechengineer.com) + Phone (+91-9312333666) |
| 6 | LEM-PROS-072 | Kesho Packaging Pvt. Ltd. | Printing, Packaging & Stationery (Corrugated & Duplex Carton Manufacturing) | **87** | Vikas Goyal | Email (vp@keshopackaging.com) + Phone (+91-8586926709) |
| 7 | LEM-PROS-076 | The Packaging Solutions | Printing, Packaging & Stationery (Corrugated, Rigid & Sustainable Packaging) | **87** | Kapil Kumar | Direct Email (kapil@thepackagingsolutions.com) + Phone (+91-9873294760) |
| 8 | LEM-PROS-080 | Inno Color & Compounds Pvt. Ltd. | Manufacturing & Industrial Suppliers (Polymer Masterbatches, Compounds & Sheets) | **87** | Sarvesh Gupta | Direct Email (sarveshgupta@innocolor.in) + Phone (+91-9810158238, +91-9560099434, +91-9560099432) |
| 9 | LEM-PROS-086 | US Printographics | Printing & Food-Grade Packaging Manufacturing | **87** | Sachin Paliwal | Direct Email (sachinpali@yahoo.com) + Phone (+91-120-4257808, +91-9810421135) |
| 10 | LEM-PROS-087 | Dhingra Graphics & Packaging Pvt. Ltd. | Corrugated & Offset Packaging Manufacturing | **87** | Sanjiv Dhingra | Email (info@dgpl.in) + Phone (+91-9560464777) |
| 11 | LEM-PROS-096 | Anand Packaging Pvt. Ltd. | Industrial & Corrugated Packaging Manufacturing | **87** | Rakesh Jain | Direct Email (rjain@anandpackaging.com) + Phone (+91-9810072446, +91-8700596958) |
| 12 | LEM-PROS-025 | Surya Hospital (Vedansh Medicare) | Healthcare (100-Bed Multi-Specialty Hospital) | **86** | Niraj Kumar Singh | Email (vedanshgr@gmail.com) + Phone (+91-9650494019) |
| 13 | LEM-PROS-060 | Navin Hospital & Multispecialty Clinic | Clinics & Healthcare Providers / Multispecialty Hospital | **86** | Dr. Pradeep Tyagi | Email (info.navinhospitals@gmail.com) + Phone (+91-9999625102) |
| 14 | LEM-PROS-067 | Ecotech Instruments | Manufacturing & Industrial Suppliers / Environmental Monitoring Instruments | **86** | Dr. Rajendra Prasad | Phone / In-Person Visit (+91-8043883887) to request official email & BTNA |
| 15 | LEM-PROS-073 | Delhi Plastic Works | Manufacturing & Industrial Suppliers (Plastic Injection Moulding & Tooling) | **86** | Not Found | Email (connect.kavyanjali@gmail.com) + Phone (+91-8042756830) |

---

## 6. Critical Data-Quality & Entity-Resolution Discoveries

1. **Duplicate / Sub-Unit / Related Clusters:**
   - `LEM-PROS-022` (*Sharda Hospital's Blood Bank*) is an internal F-Block unit of `LEM-PROS-021` (*Sharda Hospital*) — placed `ON_HOLD` to avoid duplicate outreach.
   - `LEM-PROS-020` (*Fusion By Stellar*) is the poolside restaurant inside `LEM-PROS-008` (*The Stellar Gymkhana*, R-1 KP II) — placed `ON_HOLD` to coordinate via Stellar Group.
   - `LEM-PROS-024` (*I.T.S. Dental Hospital*) and `LEM-PROS-025` (*Surya Hospital - Vedansh Medicare*) are co-located on Plot No. 47, Knowledge Park III as partner dental/medical campus units.
2. **Closed / Relocated Records:**
   - `LEM-PROS-045` (*More Than Cafe - Sharda Campus*) is reported closed on Justdial -> marked `INVALID_CONTACT`.
   - `LEM-PROS-023` (*Dr Sandeep Nagar Clinic*) has an inactive domain and Dr. Nagar now practices primarily at Yatharth Super Speciality Hospital, Omega-I.
3. **Corrections to Raw CSV Classifications:**
   - Multiple raw CSV entries had misattributed `top_inferred_problem` values or placeholder `source_url`s (e.g., `LEM-PROS-001` Ratan Medicos is a multi-branch retail/wholesale pharmacy & surgical supplier; `LEM-PROS-006` Propenzyme Realty is a 2025 real estate brokerage, not an event venue; `LEM-PROS-082` Swap India Mobility is a Dec 2024 EV battery-swapping IoT startup with template placeholder phone numbers on its website).
