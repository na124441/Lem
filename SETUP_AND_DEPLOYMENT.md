# LEM (Local Engineering Marketplace) — Architecture, Setup & Deployment Guide

## 1. Ecosystem Architecture Overview

LEM transforms field-discovered operational bottlenecks and direct Problem Pitcher submissions into structured, verifiable engineering deliveries through four interconnected portals sharing a single security-hardened PostgreSQL / Supabase backend:

1. **Public Website (`/`, `/gigs`, `/categories`, `/skillgate`, `/submit-problem`, `/become-solver`, `/talent`, `/how-it-works`, `/about`, `/contact`)**
2. **Problem Pitcher Portal (`/business/dashboard`, `/business/submit-problem`, `/business/problems`, `/business/gigs`)**
3. **Solver Portal (`/engineer/dashboard`, `/engineer/profile`, `/engineer/skillgate`, `/engineer/applications`, `/engineer/saved`, `/engineer/earnings`)**
4. **LEM Admin Control Center (`/admin`) & Private BTNA Surveying Studio (`/studio/*`, `/studio/intelligence`, `/studio/map`)**

Shared Contract & Delivery Workspaces live at `/projects` and `/projects/:id` (`ContractFlow`, Milestone Schedules, Versioned Deliverables & Joint QA, Task Board, Project Discussion, Disputes, Two-Sided Reputation).

---

## 2. Database Schema & Migrations

Apply the SQL migrations in order inside the **Supabase SQL Editor** or via `supabase db push`:

1. `supabase/migrations/001_initial_schema.sql` — Core BTNA schema (`businesses`, `contacts`, `surveys`, `problems`, `problem_financials`, `opportunities`, `followups`).
2. `supabase/migrations/002_enable_realtime.sql` — Realtime publication for Studio tables.
3. `supabase/migrations/003_marketplace_schema.sql` — Base marketplace (`user_profiles`, `engineer_profiles`, `engineer_skills`, `business_memberships`, `marketplace_gigs`, `gig_applications`, `projects`, `project_milestones`, `conversations`, `messages`, `reviews`, `notifications`).
4. `supabase/migrations/004_prospect_intelligence.sql` — Admin-only prospect research tables (`prospect_businesses`, `prospect_candidate_problems`).
5. `supabase/migrations/005_lem_ecosystem_foundation.sql` — Isolated `private_research` schema, `pitcher_profiles`, `solver_portfolios`, `problem_submissions`, `problem_clarifications`, `gig_drafts`, `skillgate_*` tables, `contracts`, `deliverables`, `project_tasks`, `disputes`, finance ledger tables, `reputation_reviews`, `admin_audit_logs`, `contact_inquiries`.
6. `supabase/migrations/006_lem_security_and_rls_hardening.sql` — Privilege-escalation triggers, strict RLS policies, SkillGate server-side grading RPCs, BTNA sanitization bridge RPC, PIE dual-approval publish RPC, and ContractFlow / Deliverable QA RPCs.
7. `supabase/migrations/007_skillgate_seed_catalog.sql` — Seeds the 10 engineering categories, initial `LEM Verified` assessments, questions, and admin-only answer keys.

---

## 3. Security & Privacy Boundaries

- **Private BTNA vs. Public Gigs:** `private_research` schema revokes all access from `anon` and `authenticated`. BTNA tables (`surveys`, `problems`, `contacts`, `problem_financials`, `opportunities`, `followups`, `prospect_businesses`) remain gated by `public.is_survey_admin()`.
- **No Client Bundling of Private Research:** `BusinessLocationMapPage` (`/studio/map`) queries `prospect_businesses` only for authenticated `survey_admin` sessions.
- **Role Escalation Prevention:** `trg_prevent_profile_escalation` blocks non-admin updates to `user_profiles.role` or `account_status`.
- **No Client Self-Verification:** `business_memberships` INSERT enforces `verification_status = 'Pending Verification'` on existing business claims.
- **SkillGate Answer Isolation:** Correct options are stored in `skillgate_question_keys` (admin-only RLS) and graded inside `SECURITY DEFINER` RPCs (`submit_skillgate_attempt`, `review_skillgate_attempt`).
- **Two-Gate Gig Publication:** `approve_and_publish_gig_draft` requires both Problem Pitcher scope approval (or verified BTNA disclosure confirmation) and LEM Admin approval.

---

## 4. Environment Setup & Commands

```bash
# 1. Configure .env.local from .env.example
cp .env.example .env.local

# 2. Install dependencies
npm install

# 3. Run unit & journey tests
npm test

# 4. Run TypeScript check & production build
npm run build

# 5. Run linter
npm run lint
```

---

## 5. Implementation Status & Known Limitations

### Implemented & Verified
- Public ecosystem pages (10 engineering disciplines, SkillGate overview, Problem Pitcher intake landing, Solver qualification landing, Contact inquiry form, honest empty gig states).
- Dual onboarding (`/join`, `/login`, password reset) supporting Individual / Business / Organization Problem Pitchers and Solvers.
- Problem Pitcher Submission Wizard, Clarification Q&A, and PIE Gig Draft scope approval.
- LEM Problem Intelligence Engine (`pieEngine.ts`) with provider abstraction and deterministic rule-based analyzer distinguishing `confirmed` vs `inferred` requirements and `missing_information`.
- LEM SkillGate timed assessment runner, server-side MCQ/scenario grading, practical repository submission, admin evaluation, and category-specific certifications.
- Transparent Gig Compatibility Analysis (deterministic rule match + SkillGate eligibility enforcement) and 10-field Structured Engineering Proposals (create, edit, withdraw).
- LEM ContractFlow agreements, milestone payment splits, versioned Deliverables & Joint QA acceptance, Workspace Task Board, Discussion, Disputes, and Two-Sided Reputation reviews.
- Non-live Finance Ledger & Payment Provider abstraction (`sandbox`, `razorpay_route`, `cashfree_easysplit`).
- LEM Admin Control Center (`/admin`) + preserved BTNA Surveying Studio (`/studio/*`).

### Pending External Integrations / Future Phases
- **Live Payment Gateway Webhooks:** `VITE_PAYMENT_PROVIDER` defaults to `sandbox`. Enabling live INR collection and split settlements via Razorpay Route or Cashfree Easy Split requires server-side Supabase Edge Functions for signed webhook verification, merchant onboarding, solver bank KYC, and legal/commercial review.
- **Optional External LLM Provider for PIE:** `pieEngine.ts` exposes the `PieProvider` interface (`ai_provider`); connect a server-side Edge Function when LLM-backed extraction is desired while retaining confirmed/inferred tagging.
- **Automated Code Runner Sandbox:** Practical SkillGate challenges and software deliverables currently record repository URLs, test reports, and QA checklists for LEM technical review; automated container CI execution can be wired into an external runner webhook.
- **Supabase Migration Application:** Migrations `005`–`007` are ready in `supabase/migrations/` and must be executed against your Supabase project (`supabase db push` or SQL Editor).
