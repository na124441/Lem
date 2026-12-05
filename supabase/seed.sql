-- Realistic development seed data for Knowledge Park 2 (KP2), Greater Noida, India
-- Run after 001_initial_schema.sql

INSERT INTO public.businesses (id, business_code, business_name, industry, business_size, address, locality, website, contact_number)
VALUES
  ('11111111-1111-4111-8111-111111111101', 'KP2-BIZ-001', 'Sharda Medicos & Diagnostics', 'Healthcare & Pharmacy', 'Small', 'Plot 14, Ground Floor, Near IIMT Gate, Knowledge Park 2', 'Knowledge Park 2 (KP2)', 'https://shardamedicos.example.in', '+919811223344'),
  ('11111111-1111-4111-8111-111111111102', 'KP2-BIZ-002', 'CampusPrint & Binding Hub', 'Printing & Stationery', 'Micro', 'Shop 7, Institutional Market, Knowledge Park 2', 'Knowledge Park 2 (KP2)', NULL, '+919876543210'),
  ('11111111-1111-4111-8111-111111111103', 'KP2-BIZ-003', 'Galgotia Residency & PG', 'Hospitality & Student Housing', 'Medium', 'Plot 22, Block B, Knowledge Park 2', 'Knowledge Park 2 (KP2)', 'https://galgotiaresidency.example.in', '+919910011223')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.contacts (id, business_id, contact_name, role, designation, contact_number)
VALUES
  ('22222222-2222-4222-8222-222222222201', '11111111-1111-4111-8111-111111111101', 'Rajesh Sharma', 'Owner', 'Managing Proprietor', '+919811223344'),
  ('22222222-2222-4222-8222-222222222202', '11111111-1111-4111-8111-111111111102', 'Amit Verma', 'Owner', 'Founder', '+919876543210'),
  ('22222222-2222-4222-8222-222222222203', '11111111-1111-4111-8111-111111111103', 'Sunita Nair', 'Manager', 'Operations Manager', '+919910011223')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.surveys (id, business_id, contact_id, survey_date, survey_area, status, operations_data, technology_data, commercial_data, notes)
VALUES
  (
    '33333333-3333-4333-8333-333333333301',
    '11111111-1111-4111-8111-111111111101',
    '22222222-2222-4222-8222-222222222201',
    NOW() - INTERVAL '2 days',
    'KP2 Main Institutional Road',
    'Completed',
    '{"primaryProducts":"Prescription medicines, diagnostic sample collection, OTC supplies","employeeCount":6,"dailyOperations":["Counter billing","Supplier restocking","Expiry checks"],"repetitiveManualActivities":["Manual expiry date checking across shelves","WhatsApp supplier order reconciliation"],"mostTimeConsuming":"Reconciling distributor invoices with stock","externalRelationships":"4 wholesale pharma distributors in Noida Sector 18","mostDifficultOperations":"Tracking near-expiry batches and credit customers","additionalNotes":"Peak rush between 6 PM and 9 PM"}'::jsonb,
    '{"usesBusinessSoftware":"Yes","usesBusinessSoftwareTools":["Tally","Accounting Software"],"maintainsExcel":"Yes","maintainsExcelTools":["Microsoft Excel"],"hasWebsite":"No","usesCloud":"No","hasAutomatedWorkflows":"No","hasInternalIT":"No","outsourcedTech":"Yes","outsourcedTechTools":["Other"],"selectedTags":["Tally","Microsoft Excel","WhatsApp Business","Accounting Software"]}'::jsonb,
    '{"interestedInProposal":"Yes","willingToWorkWithStudents":"Yes","preferredEngagement":"One-time project","interestedInPaidPilot":"Yes","decisionMaker":"Rajesh Sharma (Owner)","desiredTimeline":"Within 1 month","followupPermission":true,"followupContactPreference":"WhatsApp","followupStatus":"Interested"}'::jsonb,
    'Very receptive to a lightweight expiry-alert & invoice-OCR tool.'
  ),
  (
    '33333333-3333-4333-8333-333333333302',
    '11111111-1111-4111-8111-111111111102',
    '22222222-2222-4222-8222-222222222202',
    NOW(),
    'KP2 Institutional Market',
    'Follow-up Required',
    '{"primaryProducts":"Thesis printing, spiral binding, CAD plotting, lamination","employeeCount":3,"dailyOperations":["WhatsApp file intake","Printing & binding","UPI payment tracking"],"repetitiveManualActivities":["Downloading student PDFs from WhatsApp & renaming","Calculating page counts manually"],"mostTimeConsuming":"Sorting print jobs during exam weeks","externalRelationships":"Paper wholesalers in Chawri Bazar","mostDifficultOperations":"Queue management and unpaid pending pickups","additionalNotes":"Overwhelmed during semester submissions"}'::jsonb,
    '{"usesBusinessSoftware":"No","maintainsExcel":"No","hasWebsite":"No","usesCloud":"Yes","usesCloudTools":["Google Sheets"],"hasAutomatedWorkflows":"No","hasInternalIT":"No","outsourcedTech":"No","selectedTags":["WhatsApp Business","Google Sheets"]}'::jsonb,
    '{"interestedInProposal":"Yes","willingToWorkWithStudents":"Yes","preferredEngagement":"One-time project","interestedInPaidPilot":"Maybe","decisionMaker":"Amit Verma (Owner)","desiredTimeline":"Before next semester exams","followupPermission":true,"followupContactPreference":"Phone Call","followupStatus":"Pending"}'::jsonb,
    'Needs a QR-based print job upload & auto-page-count estimator.'
  ),
  (
    '33333333-3333-4333-8333-333333333303',
    '11111111-1111-4111-8111-111111111103',
    '22222222-2222-4222-8222-222222222203',
    NOW() - INTERVAL '5 days',
    'KP2 Block B',
    'Completed',
    '{"primaryProducts":"Student hostel accommodation & mess catering (180 beds)","employeeCount":14,"dailyOperations":["Rent collection","Mess attendance","Maintenance tickets"],"repetitiveManualActivities":["Sending monthly rent reminders on WhatsApp","Tracking maintenance complaints in paper register"],"mostTimeConsuming":"Monthly fee reconciliation across UPI and cash","externalRelationships":"Grocery vendors, laundry contractor","mostDifficultOperations":"Tracking pending dues and room-wise electricity meter readings","additionalNotes":"Management wants digital receipts"}'::jsonb,
    '{"usesBusinessSoftware":"No","maintainsExcel":"Yes","maintainsExcelTools":["Microsoft Excel","Google Sheets"],"hasWebsite":"Yes","hasWebsiteTools":["Website / E-commerce"],"usesCloud":"Yes","usesCloudTools":["Cloud Services"],"hasAutomatedWorkflows":"No","hasInternalIT":"No","outsourcedTech":"Yes","outsourcedTechTools":["Website / E-commerce"],"selectedTags":["Microsoft Excel","Google Sheets","WhatsApp Business","Website / E-commerce"]}'::jsonb,
    '{"interestedInProposal":"Yes","willingToWorkWithStudents":"Yes","preferredEngagement":"Monthly maintenance","interestedInPaidPilot":"Yes","decisionMaker":"Director + Operations Manager","desiredTimeline":"2-3 months","followupPermission":true,"followupContactPreference":"Email & WhatsApp","followupStatus":"Proposal Sent"}'::jsonb,
    'Strong candidate for a hostel rent + maintenance portal.'
  )
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.problems (id, problem_code, business_id, survey_id, title, description, current_workflow, existing_tools, frequency, employees_affected, time_consumed, error_frequency, impact, desired_outcome, existing_workaround, priority, surveyor_notes)
VALUES
  (
    '44444444-4444-4444-8444-444444444401',
    'PRB-001',
    '11111111-1111-4111-8111-111111111101',
    '33333333-3333-4333-8333-333333333301',
    'Manual Expiry & Stock Invoice Reconciliation',
    'Staff manually check medicine strips and re-enter distributor PDF/paper invoices into Tally, leading to missed return windows for expired stock.',
    'Distributor sends paper/PDF bill -> staff types line items into Tally -> monthly physical shelf check for expiry.',
    ARRAY['Tally', 'Microsoft Excel'],
    'Daily',
    3,
    '2.5 hours/day',
    '5-8 billing or expiry misses/month',
    'Direct inventory write-offs on expired medicines and delayed counter service.',
    'Automated invoice scan into stock ledger + 60-day expiry alerts.',
    'Highlighting near-expiry boxes with marker pens.',
    'High',
    'High ROI if OCR + Tally/CSV export works reliably.'
  ),
  (
    '44444444-4444-4444-8444-444444444402',
    'PRB-002',
    '11111111-1111-4111-8111-111111111102',
    '33333333-3333-4333-8333-333333333302',
    'Chaotic WhatsApp Print Queue & Manual Pricing',
    'Students send 100+ PDFs daily on WhatsApp with inconsistent instructions; staff manually open each file to count pages and calculate price.',
    'Student sends file on WhatsApp -> staff downloads to PC -> opens PDF -> counts pages -> quotes price verbally.',
    ARRAY['WhatsApp Business'],
    'Daily',
    2,
    '3 hours/day',
    'Daily wrong print specs or lost files',
    'Long customer queues, lost orders during exam rush, and undercharging.',
    'Self-service web upload link via QR code with auto page count and token number.',
    'Writing token numbers on sticky notes.',
    'Critical',
    'Immediate pain point; owner asked for a demo.'
  ),
  (
    '44444444-4444-4444-8444-444444444403',
    'PRB-003',
    '11111111-1111-4111-8111-111111111103',
    '33333333-3333-4333-8333-333333333303',
    'Manual Hostel Rent & Maintenance Tracking',
    'Rent, electricity sub-meter readings, and maintenance tickets are tracked across disconnected Excel sheets and paper registers.',
    'Warden notes meter reading -> enters in Excel -> sends manual WhatsApp message -> verifies UPI screenshots.',
    ARRAY['Microsoft Excel', 'WhatsApp Business'],
    'Monthly',
    4,
    '18 hours/month',
    'Frequent payment mismatch',
    'Delayed rent collection and unresolved student complaints.',
    'Centralized tenant portal with automated WhatsApp reminders and ticket status.',
    'Checking bank statement line-by-line.',
    'High',
    'Decision maker ready for paid pilot.'
  )
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.problem_financials (id, problem_id, time_per_occurrence_mins, occurrences_count, occurrences_unit, employees_affected, estimated_labor_cost, reported_loss, reported_loss_basis, estimated_loss, estimated_loss_basis, previous_attempts, previous_spending, previous_spending_basis, proposed_budget, proposed_budget_basis, preferred_engagement)
VALUES
  ('55555555-5555-4555-8555-555555555501', '44444444-4444-4444-8444-444444444401', 150, 1, 'day', 3, 18000, 12000, 'actual', 15000, 'estimate', 'Tried hiring extra part-time helper', 8000, 'actual', 25000, 'estimate', 'One-time project'),
  ('55555555-5555-4555-8555-555555555502', '44444444-4444-4444-8444-444444444402', 180, 1, 'day', 2, 12000, NULL, 'unknown', 10000, 'estimate', 'None', NULL, 'unknown', 15000, 'actual', 'One-time project'),
  ('55555555-5555-4555-8555-555555555503', '44444444-4444-4444-8444-444444444403', 270, 4, 'month', 4, 22000, NULL, 'unknown', 25000, 'estimate', 'Outsourced static website earlier', 15000, 'actual', 40000, 'estimate', 'Monthly maintenance')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.opportunities (id, problem_id, proposed_solution, technical_domain, required_skills, complexity, estimated_duration, hardware_requirements, external_dependencies, data_availability, integration_requirements, quality_requirements, testing_requirements, documentation_requirements, feasibility_status, is_promoted_gig)
VALUES
  ('66666666-6666-4666-8666-666666666601', '44444444-4444-4444-8444-444444444401', 'Invoice OCR + Expiry Alert Web App with Tally CSV export', 'AI / ML', ARRAY['Python', 'OCR', 'React', 'PostgreSQL'], 'Medium', '3-4 weeks', 'Existing counter PC / mobile camera', 'Distributor invoice formats vary', 'Sample paper & PDF invoices available', 'CSV export compatible with Tally', 'High accuracy on batch & expiry dates', 'Test with 20 real distributor invoices', 'Staff quick-start guide', 'Feasible', true),
  ('66666666-6666-4666-8666-666666666602', '44444444-4444-4444-8444-444444444402', 'QR Print-Queue Web App with PDF Page Counter & Token Display', 'Web Development', ARRAY['React', 'TypeScript', 'PDF.js', 'Supabase'], 'Low', '2 weeks', 'Existing shop desktop + counter QR standee', 'Local Wi-Fi / 4G reliability', 'No prior database needed', 'Optional UPI QR display', 'Fast upload on mobile browsers', 'Load test with 50 concurrent PDFs', '1-page operator manual', 'Feasible', true),
  ('66666666-6666-4666-8666-666666666603', '44444444-4444-4444-8444-444444444403', 'Hostel Operations, Rent Ledger & Maintenance Ticketing Portal', 'Automation', ARRAY['Next.js', 'PostgreSQL', 'WhatsApp API'], 'Medium', '4-6 weeks', 'None', 'WhatsApp Business API approval', 'Existing Excel tenant roster available', 'Excel import/export', 'Role-based access for warden & owner', 'End-to-end billing cycle test', 'Admin & warden handbook', 'Feasible', false)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.followups (id, business_id, survey_id, contact_person, followup_permission, contact_preference, followup_status, next_followup_date, notes)
VALUES
  ('77777777-7777-4777-8777-777777777701', '11111111-1111-4111-8111-111111111101', '33333333-3333-4333-8333-333333333301', 'Rajesh Sharma', true, 'WhatsApp', 'Interested', CURRENT_DATE + 2, 'Send 1-page OCR + expiry alert mockup'),
  ('77777777-7777-4777-8777-777777777702', '11111111-1111-4111-8111-111111111102', '33333333-3333-4333-8333-333333333302', 'Amit Verma', true, 'Phone Call', 'Pending', CURRENT_DATE + 1, 'Demo QR print queue prototype'),
  ('77777777-7777-4777-8777-777777777703', '11111111-1111-4111-8111-111111111103', '33333333-3333-4333-8333-333333333303', 'Sunita Nair', true, 'Email & WhatsApp', 'Proposal Sent', CURRENT_DATE + 4, 'Follow up on pilot sign-off')
ON CONFLICT (id) DO NOTHING;
