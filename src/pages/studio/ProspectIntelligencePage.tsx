import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ClipboardPlus,
  ExternalLink,
  Lock,
  MapPin,
  Search,
  ShieldCheck,
  Upload,
} from 'lucide-react';
import { getSupabaseClient } from '@/db/supabaseClient';
import { useAuth } from '@/context/AuthContext';
import { Badge, Button, Card, inputBaseClass } from '@/components/ui/Primitives';

interface ProspectBusinessRow {
  business_id: string;
  business_name: string;
  category: string;
  subcategory: string | null;
  tier: string;
  city: string;
  locality: string;
  address: string;
  website: string | null;
  public_business_contact: string | null;
  source_urls: string[];
  operational_profile: string;
  digital_maturity_estimate: string | null;
  business_size_estimate: string | null;
  confidence_distribution: Record<string, number>;
  evidence_quality: string | null;
  estimated_problem_severity: number;
  estimated_economic_value: number;
  lem_suitability: string | null;
  registration_probability: number;
  paid_project_probability: number;
  prospect_priority_score: number;
  founder_field_score: number;
  recommended_discovery_questions: string[];
  counterevidence: string | null;
}

interface ProspectProblemRow {
  candidate_problem_id: string;
  business_id: string;
  problem_class: string;
  problem_title: string;
  distribution_weight: number;
  p_problem_exists: number;
  p_painful: number;
  p_willing_to_pay: number;
  p_lem_feasible: number;
  p_discovery_conversation: number;
  proposed_engineering_solution: string | null;
  solution_complexity: string | null;
  disproving_evidence: string | null;
}

type SortMode =
  | 'founder_field'
  | 'priority'
  | 'economic'
  | 'paid_prob'
  | 'severity';

export function ProspectIntelligencePage() {
  const navigate = useNavigate();
  const { authLoading, authUser, profile } = useAuth();

  const [businesses, setBusinesses] = useState<ProspectBusinessRow[]>([]);
  const [problems, setProblems] = useState<ProspectProblemRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [importMsg, setImportMsg] = useState<string | null>(null);
  const [importing, setImporting] = useState(false);

  const [query, setQuery] = useState('');
  const [tierFilter, setTierFilter] = useState('');
  const [catFilter, setCatFilter] = useState('');
  const [suitabilityFilter, setSuitabilityFilter] = useState('');
  const [sortMode, setSortMode] = useState<SortMode>('founder_field');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const isAdmin = Boolean(authUser && profile?.role === 'survey_admin');

  const loadProspects = async () => {
    const supabase = getSupabaseClient();
    if (!supabase || !isAdmin) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setErrorMsg(null);
    try {
      const [bRes, pRes] = await Promise.all([
        supabase.from('prospect_businesses').select('*'),
        supabase.from('prospect_candidate_problems').select('*'),
      ]);
      if (bRes.error) throw bRes.error;
      if (pRes.error) throw pRes.error;
      setBusinesses((bRes.data as ProspectBusinessRow[]) ?? []);
      setProblems((pRes.data as ProspectProblemRow[]) ?? []);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Could not query prospect tables. Ensure 004_prospect_intelligence.sql is applied.'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!authLoading && isAdmin) {
      void loadProspects();
    } else if (!authLoading) {
      setLoading(false);
    }
  }, [authLoading, isAdmin]);

  const categories = useMemo(
    () => [...new Set(businesses.map((b) => b.category))].sort(),
    [businesses]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = businesses.filter((b) => {
      if (
        q &&
        !b.business_name.toLowerCase().includes(q) &&
        !b.locality.toLowerCase().includes(q) &&
        !b.operational_profile.toLowerCase().includes(q)
      ) {
        return false;
      }
      if (tierFilter && b.tier !== tierFilter) return false;
      if (catFilter && b.category !== catFilter) return false;
      if (suitabilityFilter && b.lem_suitability !== suitabilityFilter) return false;
      return true;
    });

    return [...list].sort((a, b) => {
      switch (sortMode) {
        case 'priority':
          return (b.prospect_priority_score ?? 0) - (a.prospect_priority_score ?? 0);
        case 'economic':
          return (b.estimated_economic_value ?? 0) - (a.estimated_economic_value ?? 0);
        case 'paid_prob':
          return (b.paid_project_probability ?? 0) - (a.paid_project_probability ?? 0);
        case 'severity':
          return (b.estimated_problem_severity ?? 0) - (a.estimated_problem_severity ?? 0);
        default:
          return (b.founder_field_score ?? 0) - (a.founder_field_score ?? 0);
      }
    });
  }, [businesses, query, tierFilter, catFilter, suitabilityFilter, sortMode]);

  const handleJsonImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    const supabase = getSupabaseClient();
    if (!files || files.length === 0 || !supabase) return;

    setImporting(true);
    setImportMsg(null);
    setErrorMsg(null);

    try {
      let bizCount = 0;
      let probCount = 0;

      for (const file of Array.from(files)) {
        const text = await file.text();
        const parsed = JSON.parse(text) as Record<string, unknown>[];
        if (!Array.isArray(parsed) || parsed.length === 0) continue;

        if ('operational_profile' in parsed[0]) {
          const rows = parsed.map((b) => ({
            business_id: b.business_id,
            business_name: b.business_name,
            category: b.category,
            subcategory: b.subcategory ?? null,
            tier: b.tier,
            city: b.city,
            locality: b.locality,
            sector: b.sector ?? null,
            address: b.address,
            latitude: b.latitude ?? null,
            longitude: b.longitude ?? null,
            website: b.website ?? null,
            public_business_contact: b.public_business_contact ?? null,
            public_business_email: b.public_business_email ?? null,
            source_urls: b.source_urls ?? [],
            discovery_date: b.discovery_date,
            operational_profile: b.operational_profile,
            digital_maturity_estimate: b.digital_maturity_estimate ?? null,
            business_size_estimate: b.business_size_estimate ?? null,
            business_complexity_estimate: b.business_complexity_estimate ?? null,
            inferred_technical_problems: b.inferred_technical_problems ?? [],
            confidence_distribution: b.confidence_distribution ?? {},
            evidence_quality: b.evidence_quality ?? null,
            estimated_problem_severity: b.estimated_problem_severity ?? null,
            estimated_economic_value: b.estimated_economic_value ?? null,
            lem_suitability: b.LEM_suitability ?? b.lem_suitability ?? null,
            registration_probability: b.registration_probability ?? null,
            paid_project_probability: b.paid_project_probability ?? null,
            prospect_priority_score: b.prospect_priority_score ?? null,
            founder_field_score: b.founder_field_score ?? null,
            recommended_discovery_questions: b.recommended_discovery_questions ?? [],
            counterevidence: b.counterevidence ?? null,
            research_status: b.research_status ?? null,
            last_verified_date: b.last_verified_date ?? null,
          }));
          const { error } = await supabase
            .from('prospect_businesses')
            .upsert(rows, { onConflict: 'business_id' });
          if (error) throw error;
          bizCount += rows.length;
        } else if ('candidate_problem_id' in parsed[0]) {
          const rows = parsed.map((p) => ({
            candidate_problem_id: p.candidate_problem_id,
            business_id: p.business_id,
            business_name: p.business_name,
            problem_class: p.problem_class,
            problem_title: p.problem_title,
            supporting_characteristics: p.supporting_characteristics ?? null,
            observable_evidence: p.observable_evidence ?? null,
            industry_evidence: p.industry_evidence ?? null,
            estimated_frequency: p.estimated_frequency ?? null,
            estimated_severity: p.estimated_severity ?? null,
            potential_impact: p.potential_impact ?? null,
            existing_solutions: p.existing_solutions ?? null,
            alternative_explanations: p.alternative_explanations ?? null,
            disproving_evidence: p.disproving_evidence ?? null,
            p_problem_exists: p.p_problem_exists ?? null,
            p_painful: p.p_painful ?? null,
            p_willing_to_pay: p.p_willing_to_pay ?? null,
            p_lem_feasible: p.p_lem_feasible ?? null,
            p_discovery_conversation: p.p_discovery_conversation ?? null,
            distribution_weight: p.distribution_weight ?? null,
            evidence_tier: p.evidence_tier ?? null,
            proposed_engineering_solution: p.proposed_engineering_solution ?? null,
            solution_complexity: p.solution_complexity ?? null,
          }));
          const { error } = await supabase
            .from('prospect_candidate_problems')
            .upsert(rows, { onConflict: 'candidate_problem_id' });
          if (error) throw error;
          probCount += rows.length;
        }
      }

      setImportMsg(`Imported ${bizCount} businesses and ${probCount} candidate problems.`);
      await loadProspects();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to import JSON.');
    } finally {
      setImporting(false);
    }
  };

  const launchBtnaSurvey = (b: ProspectBusinessRow) => {
    const params = new URLSearchParams({
      prospectName: b.business_name,
      prospectAddress: b.address,
      prospectLocality: b.locality,
      prospectPhone: b.public_business_contact ?? '',
      prospectWebsite: b.website ?? '',
    });
    navigate(`/studio/survey/new?${params.toString()}`);
  };

  if (authLoading) {
    return (
      <Card className="py-12 text-center text-sm text-zinc-500">
        Verifying admin session...
      </Card>
    );
  }

  // Strict Admin-Only Guard
  if (!isAdmin) {
    return (
      <div className="mx-auto max-w-md py-10">
        <Card className="space-y-4 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#EF4444]/15 text-[#EF4444]">
            <Lock className="h-6 w-6" />
          </div>
          <h1 className="text-lg font-bold">Private Admin Intelligence</h1>
          <p className="text-xs leading-relaxed text-zinc-500 dark:text-[#9ca396]">
            {authUser
              ? `Signed in as "${profile?.role ?? 'standard user'}". This Noida/KP prospect intelligence database is restricted exclusively to survey_admin accounts.`
              : 'Sign in with your survey_admin account to access private Noida & Greater Noida prospect intelligence.'}
          </p>
          <div className="flex justify-center gap-2 pt-1">
            <Button variant="accent" onClick={() => navigate('/login')}>
              Admin Login
            </Button>
            <Button variant="secondary" onClick={() => navigate('/')}>
              Marketplace Home
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold tracking-tight">
              Private Prospect Intelligence
            </h1>
            <Badge variant="lime">
              <ShieldCheck className="h-3 w-3" />
              Admin Only
            </Badge>
          </div>
          <p className="mt-0.5 text-xs text-zinc-500 dark:text-[#9ca396]">
            Noida & Greater Noida predictive business database · Protected by RLS
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="accent"
            size="sm"
            onClick={() => navigate('/studio/map')}
          >
            <MapPin className="h-3.5 w-3.5" />
            Open Live Map
          </Button>
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-[#CBE6D4] px-4 py-2 text-xs font-bold text-[#111310] hover:bg-[#bdddca]">
            <Upload className="h-3.5 w-3.5" />
            {importing ? 'Importing...' : 'Import Research JSON'}
            <input
              type="file"
              multiple
              accept=".json"
              className="hidden"
              onChange={(e) => void handleJsonImport(e)}
            />
          </label>
        </div>
      </div>

      {importMsg && (
        <div className="rounded-2xl bg-[#CBE6D4] px-4 py-2.5 text-xs font-bold text-[#111310]">
          {importMsg}
        </div>
      )}
      {errorMsg && (
        <div className="rounded-2xl bg-[#EF4444]/15 px-4 py-2.5 text-xs font-bold text-[#EF4444]">
          {errorMsg}
        </div>
      )}

      {/* KPI Strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Card tone="white">
          <div className="text-xs font-bold text-zinc-600">Total Prospects</div>
          <div className="mt-1.5 text-2xl font-bold tabular-nums text-[#111310]">
            {businesses.length}
          </div>
        </Card>
        <Card tone="mint">
          <div className="text-xs font-bold text-[#111310]/80">Tier 1 (Knowledge Park)</div>
          <div className="mt-1.5 text-2xl font-bold tabular-nums text-[#111310]">
            {businesses.filter((b) => b.tier.startsWith('Tier 1')).length}
          </div>
        </Card>
        <Card>
          <div className="text-xs font-bold text-zinc-500">High Suitability</div>
          <div className="mt-1.5 text-2xl font-bold tabular-nums text-[#CCF033]">
            {businesses.filter((b) => b.lem_suitability === 'High').length}
          </div>
        </Card>
        <Card tone="lime">
          <div className="text-xs font-bold text-[#111310]/80">Candidate Problems</div>
          <div className="mt-1.5 text-2xl font-bold tabular-nums text-[#111310]">
            {problems.length}
          </div>
        </Card>
      </div>

      {/* Filters & 5 Ranking Modes */}
      <Card className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-zinc-400" />
          <input
            type="search"
            className={`${inputBaseClass} pl-10`}
            placeholder="Search business or locality..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>

        <select
          className={inputBaseClass}
          value={tierFilter}
          onChange={(e) => setTierFilter(e.target.value)}
        >
          <option value="">All Geographic Tiers</option>
          <option value="Tier 1: Knowledge Park">Tier 1: Knowledge Park</option>
          <option value="Tier 2: Greater Noida">Tier 2: Greater Noida</option>
          <option value="Tier 3: Noida">Tier 3: Noida</option>
        </select>

        <select
          className={inputBaseClass}
          value={catFilter}
          onChange={(e) => setCatFilter(e.target.value)}
        >
          <option value="">All Categories</option>
          {categories.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>

        <select
          className={inputBaseClass}
          value={suitabilityFilter}
          onChange={(e) => setSuitabilityFilter(e.target.value)}
        >
          <option value="">All Suitability Levels</option>
          <option value="High">High Suitability</option>
          <option value="Medium">Medium Suitability</option>
          <option value="Low">Low Suitability</option>
        </select>

        <select
          className={inputBaseClass}
          value={sortMode}
          onChange={(e) => setSortMode(e.target.value as SortMode)}
        >
          <option value="founder_field">Rank: Founder Field Score</option>
          <option value="priority">Rank: Priority Score</option>
          <option value="economic">Rank: Economic Value</option>
          <option value="paid_prob">Rank: Paid Project Prob.</option>
          <option value="severity">Rank: Problem Severity</option>
        </select>
      </Card>

      {loading ? (
        <Card className="py-12 text-center text-sm text-zinc-500">
          Loading private prospect dataset...
        </Card>
      ) : businesses.length === 0 ? (
        <Card className="py-12 text-center space-y-2">
          <p className="text-sm font-bold">No prospects loaded in Supabase yet</p>
          <p className="mx-auto max-w-lg text-xs text-zinc-500 dark:text-[#9ca396]">
            Run <code>004_prospect_intelligence.sql</code> and{' '}
            <code>seed_prospect_intelligence.sql</code> in Supabase SQL Editor, or click{' '}
            <strong>Import Research JSON</strong> above and select{' '}
            <code>d:\LEM\research\businesses.json</code> and{' '}
            <code>candidate_problems.json</code>.
          </p>
        </Card>
      ) : (
        <div className="space-y-3">
          {filtered.map((b, idx) => {
            const bProbs = problems.filter((p) => p.business_id === b.business_id);
            const open = expandedId === b.business_id;
            return (
              <Card key={b.business_id} className="space-y-3">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full bg-black/8 px-2 py-0.5 text-[10px] font-bold dark:bg-white/10">
                        #{idx + 1} · {b.business_id}
                      </span>
                      <Badge variant="mint">{b.locality}</Badge>
                      <Badge
                        variant={
                          b.lem_suitability === 'High'
                            ? 'lime'
                            : b.lem_suitability === 'Medium'
                              ? 'warning'
                              : 'neutral'
                        }
                      >
                        {b.lem_suitability} Suitability
                      </Badge>
                    </div>

                    <h3
                      onClick={() => setExpandedId(open ? null : b.business_id)}
                      className="mt-1.5 cursor-pointer text-base font-bold hover:text-[#CCF033]"
                    >
                      {b.business_name}
                    </h3>
                    <div className="text-xs text-zinc-500 dark:text-[#9ca396]">
                      {b.category} · {b.subcategory} · {b.business_size_estimate} · Digital
                      Maturity: {b.digital_maturity_estimate}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <div className="text-right text-xs">
                      <div className="font-bold tabular-nums text-[#CCF033] [.light_&]:text-blue-700">
                        Field {b.founder_field_score} · Priority {b.prospect_priority_score}
                      </div>
                      <div className="text-[11px] text-zinc-500">
                        Paid Prob: {Math.round((b.paid_project_probability ?? 0) * 100)}% ·{' '}
                        {b.evidence_quality}
                      </div>
                    </div>

                    <Button
                      size="sm"
                      variant="accent"
                      onClick={() => launchBtnaSurvey(b)}
                    >
                      <ClipboardPlus className="h-3.5 w-3.5" />
                      Start BTNA
                    </Button>
                  </div>
                </div>

                <p className="text-xs text-zinc-600 dark:text-[#9ca396]">
                  {b.operational_profile}
                </p>

                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <button
                    type="button"
                    onClick={() => setExpandedId(open ? null : b.business_id)}
                    className="font-bold text-[#CBE6D4] [.light_&]:text-blue-700 hover:underline"
                  >
                    {open
                      ? 'Hide intelligence & discovery questions ↑'
                      : `Inspect ${bProbs.length} problem hypotheses, probabilities & questions ↓`}
                  </button>

                  {b.website && (
                    <a
                      href={b.website}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-zinc-500 hover:underline"
                    >
                      Website <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>

                {open && (
                  <div className="space-y-4 border-t border-black/8 pt-3 text-xs dark:border-white/10">
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div>
                        <div className="font-bold mb-1">
                          Problem Confidence Distribution (Total = 1.00)
                        </div>
                        <div className="space-y-1">
                          {Object.entries(b.confidence_distribution ?? {}).map(
                            ([label, prob]) => (
                              <div
                                key={label}
                                className="flex items-center justify-between gap-2"
                              >
                                <span className="truncate text-zinc-500 dark:text-[#9ca396]">
                                  {label}
                                </span>
                                <span className="font-bold tabular-nums">
                                  {Number(prob).toFixed(2)}
                                </span>
                              </div>
                            )
                          )}
                        </div>
                      </div>

                      <div>
                        <div className="font-bold mb-1">Counterevidence & Address</div>
                        <p className="text-zinc-500 dark:text-[#9ca396]">
                          <strong>Address:</strong> {b.address}
                          {b.public_business_contact
                            ? ` · Phone: ${b.public_business_contact}`
                            : ''}
                        </p>
                        <p className="mt-1 text-amber-700 dark:text-[#FACC15]">
                          <strong>Counterevidence:</strong> {b.counterevidence}
                        </p>
                      </div>
                    </div>

                    {bProbs.length > 0 && (
                      <div>
                        <div className="font-bold mb-1.5">
                          Candidate Technical Problems ({bProbs.length})
                        </div>
                        <div className="grid gap-2 sm:grid-cols-2">
                          {bProbs.map((cp) => (
                            <div
                              key={cp.candidate_problem_id}
                              className="rounded-2xl border border-black/10 p-2.5 dark:border-white/10"
                            >
                              <div className="flex items-center justify-between gap-1 font-bold">
                                <span>
                                  [{cp.problem_class}] {cp.problem_title}
                                </span>
                                <Badge variant="neutral">{cp.solution_complexity}</Badge>
                              </div>
                              <div className="mt-1 text-zinc-500 dark:text-[#9ca396]">
                                {cp.proposed_engineering_solution}
                              </div>
                              <div className="mt-1 text-[11px] tabular-nums text-[#CBE6D4] [.light_&]:text-blue-700">
                                P(exists) {cp.p_problem_exists} · P(pay){' '}
                                {cp.p_willing_to_pay} · P(feasible) {cp.p_lem_feasible}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    <div>
                      <div className="font-bold mb-1">
                        Tailored Field Discovery Questions
                      </div>
                      <ol className="list-decimal space-y-1 pl-4 text-zinc-600 dark:text-[#9ca396]">
                        {(b.recommended_discovery_questions ?? []).map((q) => (
                          <li key={q}>{q}</li>
                        ))}
                      </ol>
                    </div>
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
