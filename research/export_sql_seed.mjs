import fs from 'node:fs';

const businesses = JSON.parse(fs.readFileSync('d:/LEM/research/businesses.json', 'utf8'));
const problems = JSON.parse(fs.readFileSync('d:/LEM/research/candidate_problems.json', 'utf8'));

const esc = (v) =>
  v === null || v === undefined ? 'NULL' : "'" + String(v).replace(/'/g, "''") + "'";
const arr = (a) => 'ARRAY[' + (a || []).map(esc).join(',') + ']::text[]';

let sql = '-- Private Prospect Intelligence Seed (100 Businesses + 400 Candidate Problems)\n';
sql += '-- Run AFTER 004_prospect_intelligence.sql\n\n';

for (const b of businesses) {
  sql +=
    'INSERT INTO public.prospect_businesses (business_id, business_name, category, subcategory, tier, city, locality, sector, address, latitude, longitude, website, public_business_contact, public_business_email, source_urls, discovery_date, operational_profile, digital_maturity_estimate, business_size_estimate, business_complexity_estimate, inferred_technical_problems, confidence_distribution, evidence_quality, estimated_problem_severity, estimated_economic_value, lem_suitability, registration_probability, paid_project_probability, prospect_priority_score, founder_field_score, recommended_discovery_questions, counterevidence, research_status, last_verified_date) VALUES (' +
    [
      esc(b.business_id),
      esc(b.business_name),
      esc(b.category),
      esc(b.subcategory),
      esc(b.tier),
      esc(b.city),
      esc(b.locality),
      esc(b.sector),
      esc(b.address),
      b.latitude ?? 'NULL',
      b.longitude ?? 'NULL',
      esc(b.website),
      esc(b.public_business_contact),
      esc(b.public_business_email),
      arr(b.source_urls),
      esc(b.discovery_date),
      esc(b.operational_profile),
      esc(b.digital_maturity_estimate),
      esc(b.business_size_estimate),
      esc(b.business_complexity_estimate),
      arr(b.inferred_technical_problems),
      esc(JSON.stringify(b.confidence_distribution)) + '::jsonb',
      esc(b.evidence_quality),
      b.estimated_problem_severity,
      b.estimated_economic_value,
      esc(b.LEM_suitability),
      b.registration_probability,
      b.paid_project_probability,
      b.prospect_priority_score,
      b.founder_field_score,
      arr(b.recommended_discovery_questions),
      esc(b.counterevidence),
      esc(b.research_status),
      esc(b.last_verified_date),
    ].join(', ') +
    ') ON CONFLICT (business_id) DO NOTHING;\n';
}

sql += '\n';

for (const p of problems) {
  sql +=
    'INSERT INTO public.prospect_candidate_problems (candidate_problem_id, business_id, business_name, problem_class, problem_title, supporting_characteristics, observable_evidence, industry_evidence, estimated_frequency, estimated_severity, potential_impact, existing_solutions, alternative_explanations, disproving_evidence, p_problem_exists, p_painful, p_willing_to_pay, p_lem_feasible, p_discovery_conversation, distribution_weight, evidence_tier, proposed_engineering_solution, solution_complexity) VALUES (' +
    [
      esc(p.candidate_problem_id),
      esc(p.business_id),
      esc(p.business_name),
      esc(p.problem_class),
      esc(p.problem_title),
      esc(p.supporting_characteristics),
      esc(p.observable_evidence),
      esc(p.industry_evidence),
      esc(p.estimated_frequency),
      p.estimated_severity,
      p.potential_impact,
      esc(p.existing_solutions),
      esc(p.alternative_explanations),
      esc(p.disproving_evidence),
      p.p_problem_exists,
      p.p_painful,
      p.p_willing_to_pay,
      p.p_lem_feasible,
      p.p_discovery_conversation,
      p.distribution_weight,
      esc(p.evidence_tier),
      esc(p.proposed_engineering_solution),
      esc(p.solution_complexity),
    ].join(', ') +
    ') ON CONFLICT (candidate_problem_id) DO NOTHING;\n';
}

fs.writeFileSync('d:/LEM/supabase/seed_prospect_intelligence.sql', sql);
console.log('Generated seed_prospect_intelligence.sql:', businesses.length, 'businesses,', problems.length, 'problems');
