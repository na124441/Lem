import fs from 'node:fs';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const XLSX = require('xlsx');

const SECTOR_CENTROIDS = {
  'Knowledge Park I': [28.4675, 77.5065],
  'Knowledge Park I / Tugalpur Border': [28.4655, 77.4985],
  'Knowledge Park II': [28.4618, 77.4962],
  'Knowledge Park II & III': [28.4695, 77.4910],
  'Knowledge Park III': [28.4748, 77.4855],
  'Knowledge Park IV': [28.4680, 77.5160],
  'Knowledge Park V': [28.5185, 77.4820],
  'Pari Chowk / Omega II': [28.4648, 77.5150],
  'Alpha 1': [28.4742, 77.5130],
  'Alpha 2': [28.4785, 77.5175],
  'Beta 1': [28.4810, 77.5070],
  'Beta 2': [28.4875, 77.5145],
  'Gamma 2': [28.4915, 77.5095],
  'Jagat Farm / Gamma 1': [28.4835, 77.5020],
  'Ecotech I Extension': [28.4420, 77.5350],
  'Ecotech II (Udyog Vihar)': [28.5080, 77.4720],
  'Ecotech II & III': [28.5140, 77.4650],
  'Ecotech III': [28.5230, 77.4580],
  'Ecotech III / Udyog Kendra': [28.5210, 77.4560],
  'Ecotech Industrial Zone': [28.5160, 77.4620],
  'Ecotech XII': [28.5450, 77.4690],
  'Surajpur Site B': [28.5155, 77.4850],
  'Surajpur Site C': [28.5095, 77.4915],
  'Sector 63': [28.6279, 77.3812],
  'Sector 62': [28.6208, 77.3639],
  'Sector 3': [28.5830, 77.3185],
  'Sector 2': [28.5845, 77.3135],
  'Sector 6': [28.5920, 77.3210],
};

const businesses = JSON.parse(fs.readFileSync('d:/LEM/research/businesses.json', 'utf8'));

businesses.forEach((b, idx) => {
  if (b.latitude && b.longitude) return;
  const base = SECTOR_CENTROIDS[b.locality] || SECTOR_CENTROIDS[b.sector] || [28.4744, 77.5040];
  // Deterministic micro-offset (~80-250m) so pins in the same sector don't stack on one pixel
  const angle = (idx * 137.5 * Math.PI) / 180;
  const radius = 0.0012 + (idx % 5) * 0.0005;
  b.latitude = Math.round((base[0] + Math.sin(angle) * radius) * 100000) / 100000;
  b.longitude = Math.round((base[1] + Math.cos(angle) * radius) * 100000) / 100000;
});

fs.writeFileSync('d:/LEM/research/businesses.json', JSON.stringify(businesses, null, 2));

const flatBusinesses = businesses.map((b) => ({
  business_id: b.business_id,
  business_name: b.business_name,
  category: b.category,
  subcategory: b.subcategory,
  tier: b.tier,
  city: b.city,
  locality: b.locality,
  address: b.address,
  latitude: b.latitude,
  longitude: b.longitude,
  website: b.website ?? '',
  public_phone: b.public_business_contact ?? '',
  digital_maturity: b.digital_maturity_estimate,
  size: b.business_size_estimate,
  evidence_quality: b.evidence_quality,
  lem_suitability: b.LEM_suitability,
  prospect_priority_score: b.prospect_priority_score,
  founder_field_score: b.founder_field_score,
  registration_probability: b.registration_probability,
  paid_project_probability: b.paid_project_probability,
  top_inferred_problem: b.inferred_technical_problems[0],
  source_url: b.source_urls[0],
}));

XLSX.writeFile(
  { SheetNames: ['Businesses'], Sheets: { Businesses: XLSX.utils.json_to_sheet(flatBusinesses) } },
  'd:/LEM/research/businesses.csv',
  { bookType: 'csv' }
);

console.log('Geocoded', businesses.length, 'businesses with latitude & longitude.');
