import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

describe('Database & Security Boundary Invariants', () => {
  const m005 = fs.readFileSync(
    path.resolve(process.cwd(), 'supabase/migrations/005_lem_ecosystem_foundation.sql'),
    'utf8'
  );
  const m006 = fs.readFileSync(
    path.resolve(process.cwd(), 'supabase/migrations/006_lem_security_and_rls_hardening.sql'),
    'utf8'
  );
  const envExample = fs.readFileSync(path.resolve(process.cwd(), '.env.example'), 'utf8');
  const mapPage = fs.readFileSync(
    path.resolve(process.cwd(), 'src/pages/studio/BusinessLocationMapPage.tsx'),
    'utf8'
  );

  it('isolates private_research schema from anon and authenticated roles', () => {
    expect(m005).toContain('CREATE SCHEMA IF NOT EXISTS private_research');
    expect(m005).toContain('REVOKE ALL ON SCHEMA private_research FROM anon, authenticated');
  });

  it('prevents non-admin role privilege escalation on user_profiles and business_memberships', () => {
    expect(m006).toContain('prevent_user_profile_privilege_escalation');
    expect(m006).toContain("verification_status = 'Pending Verification'");
  });

  it('isolates SkillGate answer keys strictly to admins and locks marketplace_gigs writes', () => {
    expect(m005).toContain('CREATE TABLE IF NOT EXISTS public.skillgate_question_keys');
    expect(m006).toContain('Admins only access skillgate question keys');
    expect(m006).toContain('Survey admins create marketplace gigs');
  });

  it('never leaks private research JSON or service-role keys into frontend source', () => {
    expect(mapPage).not.toContain('research/businesses.json');
    expect(envExample).not.toContain('VITE_SUPABASE_SERVICE_ROLE');
  });
});
