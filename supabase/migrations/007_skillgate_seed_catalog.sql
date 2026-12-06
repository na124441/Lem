-- LEM SkillGate Seed Catalog (007)
-- Seeds the 10 core engineering disciplines, initial qualification assessments,
-- practical tasks, and knowledge questions with isolated answer keys.

INSERT INTO public.skillgate_categories (id, slug, name, description, evaluation_focus, display_order)
VALUES
  ('a1000000-0000-4000-8000-000000000001', 'software-engineering', 'Software Engineering', 'Web apps, APIs, relational data modeling, system integration, and maintainable architecture.', 'System design, API safety, data modeling, debugging, and tested practical builds.', 1),
  ('a1000000-0000-4000-8000-000000000002', 'ai-ml', 'AI / ML', 'OCR pipelines, document extraction, forecasting, applied NLP, and grounded inference systems.', 'Evaluation metrics, data leakage prevention, latency/accuracy trade-offs, and reproducible pipelines.', 2),
  ('a1000000-0000-4000-8000-000000000003', 'data-engineering', 'Data Engineering', 'ETL workflows, Excel/Tally reconciliation, schema normalization, and reporting pipelines.', 'Idempotency, SQL correctness, data quality checks, and pipeline observability.', 3),
  ('a1000000-0000-4000-8000-000000000004', 'embedded-systems', 'Embedded Systems', 'Microcontrollers, firmware, sensor acquisition, serial protocols, and offline field hardware.', 'Interrupt safety, memory bounds, UART/I2C/SPI debugging, and hardware-in-the-loop testing.', 4),
  ('a1000000-0000-4000-8000-000000000005', 'electronics', 'Electronics', 'Circuit design, power management, PCB layout review, protection, and instrumentation.', 'Signal integrity, thermal/voltage margins, fault isolation, and test bench verification.', 5),
  ('a1000000-0000-4000-8000-000000000006', 'mechanical-engineering', 'Mechanical Engineering', 'CAD assemblies, jigs/fixtures, fabrication tolerances, thermal/structural sizing, and BOMs.', 'Tolerance stack-ups, DFM/DFA checks, material selection, and safety factor documentation.', 6),
  ('a1000000-0000-4000-8000-000000000007', 'robotics', 'Robotics', 'Actuation, kinematics, ROS2 integration, perception pipelines, and safety interlocks.', 'Control loop stability, sensor fusion, emergency stops, and deterministic state machines.', 7),
  ('a1000000-0000-4000-8000-000000000008', 'cloud-devops', 'Cloud and DevOps', 'CI/CD, containers, backup automation, TLS/DNS, monitoring, and zero-downtime deploys.', 'Rollback safety, secret management, observability, and resilient infrastructure.', 8),
  ('a1000000-0000-4000-8000-000000000009', 'cybersecurity', 'Cybersecurity', 'RLS auditing, auth hardening, OWASP mitigation, dependency hygiene, and access reviews.', 'Least privilege, threat modeling, input validation, and auditability.', 9),
  ('a1000000-0000-4000-8000-000000000010', 'ui-ux', 'UI/UX', 'Workflow simplification, accessible forms, mobile-first operator UIs, and clear feedback states.', 'Task completion speed, error recovery, accessibility, and clear state hierarchy.', 10)
ON CONFLICT (slug) DO NOTHING;

-- Initial LEM Verified assessments for core categories
INSERT INTO public.skillgate_assessments (
  id, category_id, title, level, description, duration_minutes, question_count, pass_percentage, practical_prompt, practical_test_criteria
)
VALUES
  (
    'b1000000-0000-4000-8000-000000000001',
    'a1000000-0000-4000-8000-000000000001',
    'Software Engineering — Core Systems & Delivery',
    'LEM Verified',
    'Evaluates relational modeling, API boundary security, debugging, and delivery of a small tested operational module.',
    40, 4, 70,
    'Build a small stock-movement ledger service (API or UI + SQL schema) that prevents negative stock balances atomically, exposes a CSV export, and includes automated unit tests.',
    ARRAY['Atomic stock update prevents race conditions', 'Clear database schema & validation errors', 'Passing unit tests and concise README setup instructions']
  ),
  (
    'b1000000-0000-4000-8000-000000000002',
    'a1000000-0000-4000-8000-000000000002',
    'AI / ML — Applied Document & Vision Systems',
    'LEM Verified',
    'Evaluates practical OCR/NLP evaluation, error handling on noisy real-world inputs, and grounded pipeline design.',
    40, 4, 70,
    'Submit a repository implementing a structured invoice/receipt field extractor with confidence thresholds, human-review fallback for uncertain fields, and an evaluation report on 10 sample inputs.',
    ARRAY['Explicit confidence threshold & low-confidence fallback', 'Reproducible evaluation metrics (precision/recall or field accuracy)', 'No fabricated ground-truth results']
  ),
  (
    'b1000000-0000-4000-8000-000000000003',
    'a1000000-0000-4000-8000-000000000003',
    'Data Engineering — Reconciliation & ETL Pipelines',
    'LEM Verified',
    'Evaluates SQL reconciliation, schema normalization, duplicate handling, and deterministic reporting.',
    35, 4, 70,
    'Submit a reproducible ETL script (Python/SQL) that ingests messy multi-sheet CSV exports, detects duplicate/mismatched records, produces a discrepancy report, and passes idempotency tests.',
    ARRAY['Idempotent re-runs produce identical outputs', 'Explicit discrepancy log for mismatched totals', 'Schema validation & test cases']
  ),
  (
    'b1000000-0000-4000-8000-000000000004',
    'a1000000-0000-4000-8000-000000000004',
    'Embedded Systems — Firmware & Field Reliability',
    'LEM Verified',
    'Evaluates microcontroller memory safety, sensor debouncing, offline buffering, and watchdog recovery.',
    40, 4, 70,
    'Submit firmware code (C/C++/MicroPython) plus architecture notes for an offline-tolerant sensor logger using ring-buffer storage, CRC checks, and watchdog recovery.',
    ARRAY['Bounded memory allocation (no unbounded heap growth)', 'CRC/checksum validation on persisted packets', 'Clear pinout & bench test verification report']
  ),
  (
    'b1000000-0000-4000-8000-000000000008',
    'a1000000-0000-4000-8000-000000000008',
    'Cloud and DevOps — Production Reliability & Security',
    'LEM Verified',
    'Evaluates automated backups, least-privilege IAM, container healthchecks, and rollback procedures.',
    35, 4, 70,
    'Submit a Docker Compose / Terraform / GitHub Actions setup demonstrating zero-secret-in-repo hygiene, automated Postgres backup verification, and healthcheck-gated deployment.',
    ARRAY['No hardcoded secrets or privileged root containers', 'Verified restore test documented', 'Clear runbook for rollback']
  )
ON CONFLICT (id) DO NOTHING;

-- Questions (NO answer keys stored in this table!)
INSERT INTO public.skillgate_questions (id, assessment_id, section, prompt, question_type, options, difficulty, explanation)
VALUES
  -- Software Engineering
  ('c1000000-0000-4000-8000-000000000001', 'b1000000-0000-4000-8000-000000000001', 'fundamentals', 'Two counter staff dispatch the last 3 units of an item simultaneously. Which database mechanism reliably prevents negative stock?', 'scenario', '["Checking quantity in React state before calling POST","Executing UPDATE stock SET qty = qty - $1 WHERE id = $2 AND qty >= $1 inside a transaction","Fetching the row first in Node.js and running Math.max(0, qty)","Adding a debounce timer on the submit button"]'::jsonb, 'Standard', 'Atomic conditional updates or row-level locks prevent TOCTOU race conditions.'),
  ('c1000000-0000-4000-8000-000000000002', 'b1000000-0000-4000-8000-000000000001', 'problem_solving', 'A React frontend hides admin buttons when user.role !== "admin", while Supabase RLS allows any authenticated user to UPDATE user_profiles. What is the real risk?', 'scenario', '["Only CSS styling breaks on mobile","Any authenticated user can call the Supabase REST API directly to escalate their role to admin","Vite build size increases","Tailwind dark mode stops working"]'::jsonb, 'Standard', 'Client UI checks never enforce authorization; RLS/triggers must enforce role boundaries.'),
  ('c1000000-0000-4000-8000-000000000003', 'b1000000-0000-4000-8000-000000000001', 'debugging', 'Your PostgreSQL query slows down as invoice_rows reaches 500k rows when filtering by (business_id, created_at DESC). What is the best first index?', 'mcq', '["CREATE INDEX idx_rows_created_asc ON invoice_rows(created_at)","CREATE INDEX idx_rows_biz_created ON invoice_rows(business_id, created_at DESC)","Adding a UNIQUE index on notes","Enabling SELECT * caching in localStorage"]'::jsonb, 'Intermediate', 'A composite B-tree index matching equality + sort column supports fast index scans.'),
  ('c1000000-0000-4000-8000-000000000004', 'b1000000-0000-4000-8000-000000000001', 'problem_solving', 'When building an operational tool for a non-technical shop owner, which deliverable best proves readiness for acceptance?', 'mcq', '["A screenshot of VS Code","Reproducible test report against acceptance criteria, setup docs, and realistic sample data","Only minified bundle files","A verbal confirmation on WhatsApp"]'::jsonb, 'Standard', 'Acceptance criteria verification + reproducible test docs ensure maintainable handover.'),

  -- AI / ML
  ('c1000000-0000-4000-8000-000000000005', 'b1000000-0000-4000-8000-000000000002', 'fundamentals', 'An OCR invoice parser extracts expiry dates from blurry thermal bills with 84% accuracy. How should the production workflow handle low-confidence reads?', 'scenario', '["Silently insert the best guess into accounting","Flag low-confidence fields for quick operator verification before committing to ledger","Retrain on the test set until accuracy hits 100%","Convert all unknown dates to today"]'::jsonb, 'Standard', 'Human-in-the-loop verification prevents silent financial or safety errors.'),
  ('c1000000-0000-4000-8000-000000000006', 'b1000000-0000-4000-8000-000000000002', 'debugging', 'Your demand forecasting model achieves 99% accuracy offline but fails badly in production because next-week promotions were included in training features using future realized sales. What bug occurred?', 'mcq', '["Vanishing gradients","Target / temporal data leakage","Insufficient batch size","Floating point underflow"]'::jsonb, 'Standard', 'Future data leaking into training features invalidates offline metrics.'),
  ('c1000000-0000-4000-8000-000000000007', 'b1000000-0000-4000-8000-000000000002', 'problem_solving', 'When an LLM extracts engineering requirements from a vague business note, which policy avoids dangerous hallucinations?', 'scenario', '["Invent standard budgets and compliance certifications automatically","Separate confirmed facts from inferred suggestions and surface missing information as clarification questions","Always default complexity to Low","Suppress uncertainties from the client"]'::jsonb, 'Standard', 'Explicit provenance and clarification prevent fabricated scope.'),
  ('c1000000-0000-4000-8000-000000000008', 'b1000000-0000-4000-8000-000000000002', 'fundamentals', 'For rare defect detection (1% positive rate), why is raw accuracy misleading?', 'mcq', '["A trivial model predicting all negative achieves 99% accuracy while catching 0 defects","Accuracy cannot be computed on binary labels","Precision is always equal to recall","Loss increases with batch size"]'::jsonb, 'Standard', 'Class imbalance requires precision/recall/F1 or PR-AUC evaluation.'),

  -- Data Engineering
  ('c1000000-0000-4000-8000-000000000009', 'b1000000-0000-4000-8000-000000000003', 'fundamentals', 'A daily Tally-to-Postgres sync job crashes halfway and is re-run. Which property guarantees no duplicate ledger entries?', 'mcq', '["Idempotent upserts keyed by deterministic natural/external transaction ID","Running INSERT INTO without constraints","Sleeping 5 seconds before each row","Increasing max_connections"]'::jsonb, 'Standard', 'Idempotency via natural keys prevents partial-run duplication.'),
  ('c1000000-0000-4000-8000-000000000010', 'b1000000-0000-4000-8000-000000000003', 'debugging', 'Why does SQL `LEFT JOIN` followed by `WHERE right_table.status = ''Active''` unexpectedly drop unmatched left rows?', 'mcq', '["PostgreSQL converts LEFT JOIN to INNER JOIN when non-null right-table predicates sit in WHERE","LEFT JOIN only matches primary keys","NULL equals Active in SQL","Indexes disable LEFT JOIN"]'::jsonb, 'Intermediate', 'Filtering right-table columns in WHERE eliminates NULL-padded rows; move condition to ON.'),
  ('c1000000-0000-4000-8000-000000000011', 'b1000000-0000-4000-8000-000000000003', 'problem_solving', 'Excel sheets submitted by staff use mixed date formats (DD/MM/YYYY and MM-DD-YY) and blank cells for unknown losses. How should ingestion treat blank numeric fields?', 'scenario', '["Coerce all blanks to 0","Preserve NULL and record an explicit value-basis flag (actual vs estimate vs unknown)","Drop the entire row silently","Replace blanks with column average"]'::jsonb, 'Standard', 'Coercing unknown to 0 corrupts financial/loss totals.'),
  ('c1000000-0000-4000-8000-000000000012', 'b1000000-0000-4000-8000-000000000003', 'fundamentals', 'What is the main advantage of normalizing order_items out of a giant JSONB blob on orders when running analytics?', 'mcq', '["Enforces foreign keys, item-level constraints, and fast indexed aggregations","Uses more CSS classes","Eliminates need for backups","Prevents UTF-8 encoding"]'::jsonb, 'Standard', 'Relational tables enforce integrity and indexable joins.'),

  -- Embedded Systems
  ('c1000000-0000-4000-8000-000000000013', 'b1000000-0000-4000-8000-000000000004', 'fundamentals', 'Why should an Interrupt Service Routine (ISR) on an MCU avoid malloc(), blocking I2C calls, or printf()?', 'mcq', '["It risks deadlock, heap corruption, and missed timing deadlines","Compilers forbid integer variables in ISRs","GPIO pins lose voltage","Flash memory erases automatically"]'::jsonb, 'Standard', 'ISRs must be short, deterministic, and non-blocking; defer work to main loop/RTOS task.'),
  ('c1000000-0000-4000-8000-000000000014', 'b1000000-0000-4000-8000-000000000004', 'debugging', 'A field sensor node freezes permanently once every 3–4 days after Wi-Fi drops. Which pair of mechanisms fixes root cause and field recovery?', 'scenario', '["Enable hardware watchdog timer + fix blocking network retry with bounded timeouts and static buffers","Remove all error logs","Double the LED blink rate","Disable brown-out detector"]'::jsonb, 'Intermediate', 'Bounded timeouts prevent hangs and WDT recovers from unforeseen faults.'),
  ('c1000000-0000-4000-8000-000000000015', 'b1000000-0000-4000-8000-000000000004', 'problem_solving', 'Why use `volatile` on a global flag modified inside an ISR and read in the main loop?', 'mcq', '["Prevents compiler optimization from caching the variable in a register across loop iterations","Makes the variable thread-safe automatically without atomic guards","Moves the variable into EEPROM","Increases clock speed"]'::jsonb, 'Standard', 'volatile prevents stale register caching; multi-byte access still needs critical sections.'),
  ('c1000000-0000-4000-8000-000000000016', 'b1000000-0000-4000-8000-000000000004', 'fundamentals', 'Which protocol requires open-drain pull-up resistors and uses explicit ACK/NACK bits per byte?', 'mcq', '["SPI","I2C","RS-485","CAN"]'::jsonb, 'Standard', 'I2C uses open-drain SDA/SCL lines with pull-ups and per-byte ACK/NACK.'),

  -- Cloud and DevOps
  ('c1000000-0000-4000-8000-000000000017', 'b1000000-0000-4000-8000-000000000008', 'fundamentals', 'Where must a Supabase service_role key NEVER be placed?', 'mcq', '["In frontend VITE_* environment variables or browser JS bundles","In a backend-only Edge Function secret","In server CI vault","In an isolated backend worker"]'::jsonb, 'Standard', 'VITE_* env vars are inlined into client JS and exposed to every browser user.'),
  ('c1000000-0000-4000-8000-000000000018', 'b1000000-0000-4000-8000-000000000008', 'problem_solving', 'How do you verify a database backup strategy is actually reliable?', 'mcq', '["Check that the cron job exited 0","Periodically perform an automated restore into an isolated test database and verify row counts/integrity","Confirm the backup file is > 1 KB","Store backups in the same container filesystem"]'::jsonb, 'Standard', 'Untested backups are not reliable backups; automated restore drills verify recoverability.'),
  ('c1000000-0000-4000-8000-000000000019', 'b1000000-0000-4000-8000-000000000008', 'debugging', 'A Dockerized web app restarts immediately after deployment because the healthcheck fails on /health while migrations run. Best fix?', 'scenario', '["Delete the healthcheck","Separate readiness/migration init job or configure start_period + graceful readiness endpoint","Run chmod 777 on /","Disable TLS"]'::jsonb, 'Standard', 'Decoupled migration steps and healthcheck start_period prevent premature kill loops.'),
  ('c1000000-0000-4000-8000-000000000020', 'b1000000-0000-4000-8000-000000000008', 'fundamentals', 'Why should CI pipelines pin action/dependency versions and run build + test + lint gates before deploy?', 'mcq', '["Prevents unverified regressions and supply-chain drift from reaching production","Increases bundle size","Skips TypeScript compilation","Disables HTTPS"]'::jsonb, 'Standard', 'Deterministic gates catch broken builds and security drift before release.')
ON CONFLICT (id) DO NOTHING;

-- Answer keys stored strictly in skillgate_question_keys (Admin-only RLS)
INSERT INTO public.skillgate_question_keys (question_id, correct_option_index)
VALUES
  ('c1000000-0000-4000-8000-000000000001', 1),
  ('c1000000-0000-4000-8000-000000000002', 1),
  ('c1000000-0000-4000-8000-000000000003', 1),
  ('c1000000-0000-4000-8000-000000000004', 1),
  ('c1000000-0000-4000-8000-000000000005', 1),
  ('c1000000-0000-4000-8000-000000000006', 1),
  ('c1000000-0000-4000-8000-000000000007', 1),
  ('c1000000-0000-4000-8000-000000000008', 0),
  ('c1000000-0000-4000-8000-000000000009', 0),
  ('c1000000-0000-4000-8000-000000000010', 0),
  ('c1000000-0000-4000-8000-000000000011', 1),
  ('c1000000-0000-4000-8000-000000000012', 0),
  ('c1000000-0000-4000-8000-000000000013', 0),
  ('c1000000-0000-4000-8000-000000000014', 0),
  ('c1000000-0000-4000-8000-000000000015', 0),
  ('c1000000-0000-4000-8000-000000000016', 1),
  ('c1000000-0000-4000-8000-000000000017', 0),
  ('c1000000-0000-4000-8000-000000000018', 1),
  ('c1000000-0000-4000-8000-000000000019', 1),
  ('c1000000-0000-4000-8000-000000000020', 0)
ON CONFLICT (question_id) DO NOTHING;
