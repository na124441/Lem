import { useEffect, useState } from 'react';
import { CheckCircle2, Eye, Globe, ShieldAlert } from 'lucide-react';
import { useLem } from '@/context/LemContext';
import { useAuth } from '@/context/AuthContext';
import {
  fetchAllMarketplaceGigsForAdmin,
  publishOrUpdateMarketplaceGig,
} from '@/services/marketplaceService';
import {
  COMMON_TECH_SKILLS,
  MARKETPLACE_CATEGORIES,
  WORK_MODES,
  type MarketplaceGig,
  type WorkMode,
} from '@/types/marketplace';
import {
  Badge,
  Button,
  Card,
  FieldLabel,
  MultiChipSelect,
  ToggleGroup,
  inputBaseClass,
  textareaBaseClass,
} from '@/components/ui/Primitives';

export function PublishQueuePage() {
  const { businesses, problems, financials, opportunities } = useLem();
  const { profile } = useAuth();

  const [existingGigs, setExistingGigs] = useState<MarketplaceGig[]>([]);
  const [selectedProblemId, setSelectedProblemId] = useState<string>('');

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [workflowSummary, setWorkflowSummary] = useState('');
  const [desiredOutcome, setDesiredOutcome] = useState('');
  const [domain, setDomain] = useState('Web Development');
  const [skills, setSkills] = useState<string[]>([]);
  const [complexity, setComplexity] = useState<'Low' | 'Medium' | 'High'>('Medium');
  const [budgetMin, setBudgetMin] = useState('');
  const [budgetMax, setBudgetMax] = useState('');
  const [budgetType, setBudgetType] = useState('Fixed / Negotiable');
  const [duration, setDuration] = useState('');
  const [workMode, setWorkMode] = useState<WorkMode>('Hybrid');
  const [deliverables, setDeliverables] = useState('');
  const [constraints, setConstraints] = useState('');
  const [showPreview, setShowPreview] = useState(false);
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const loadGigs = async () => {
    const res = await fetchAllMarketplaceGigsForAdmin();
    setExistingGigs(res);
  };

  useEffect(() => {
    void loadGigs();
  }, []);

  const selectProblem = (problemId: string) => {
    setSelectedProblemId(problemId);
    setStatusMsg(null);
    const prob = problems.find((p) => p.id === problemId);
    if (!prob) return;

    const existing = existingGigs.find((g) => g.source_problem_id === prob.id);
    const fin = financials.find((f) => f.problem_id === prob.id);
    const opp = opportunities.find((o) => o.problem_id === prob.id);

    if (existing) {
      setTitle(existing.published_title);
      setDescription(existing.published_description);
      setWorkflowSummary(existing.current_workflow_summary ?? '');
      setDesiredOutcome(existing.desired_outcome ?? '');
      setDomain(existing.technical_domain ?? 'Web Development');
      setSkills(existing.required_skills);
      setComplexity(existing.complexity ?? 'Medium');
      setBudgetMin(existing.budget_min ? String(existing.budget_min) : '');
      setBudgetMax(existing.budget_max ? String(existing.budget_max) : '');
      setBudgetType(existing.budget_type ?? 'To be discussed');
      setDuration(existing.estimated_duration ?? '');
      setWorkMode(existing.work_mode);
      setDeliverables(existing.approved_requirements?.deliverables ?? '');
      setConstraints(existing.approved_requirements?.known_constraints ?? '');
    } else {
      // Pre-populate sanitized draft from BTNA data (never copies private phone/notes)
      setTitle(prob.title);
      setDescription(prob.description);
      setWorkflowSummary(prob.current_workflow ?? '');
      setDesiredOutcome(prob.desired_outcome ?? '');
      setDomain(opp?.technical_domain ?? 'Web Development');
      setSkills(opp?.required_skills ?? []);
      setComplexity(opp?.complexity ?? 'Medium');
      setBudgetMin(fin?.proposed_budget ? String(fin.proposed_budget) : '');
      setBudgetMax(fin?.proposed_budget ? String(fin.proposed_budget) : '');
      setBudgetType(fin?.proposed_budget ? 'Estimated Budget' : 'To be discussed');
      setDuration(opp?.estimated_duration ?? '');
      setWorkMode('Hybrid');
      setDeliverables(opp?.proposed_solution ?? '');
      setConstraints(opp?.external_dependencies ?? '');
    }
  };

  const selectedProb = problems.find((p) => p.id === selectedProblemId);
  const selectedBiz = selectedProb
    ? businesses.find((b) => b.id === selectedProb.business_id)
    : undefined;
  const linkedGig = selectedProb
    ? existingGigs.find((g) => g.source_problem_id === selectedProb.id)
    : undefined;

  const handlePublishAction = async (
    nextStatus: 'Draft' | 'Publication Pending' | 'Published' | 'Archived'
  ) => {
    if (!selectedProb || !selectedBiz) return;
    setSaving(true);
    setStatusMsg(null);
    try {
      await publishOrUpdateMarketplaceGig({
        id: linkedGig?.id,
        source_problem_id: selectedProb.id,
        source_survey_id: selectedProb.survey_id,
        business_id: selectedBiz.id,
        published_title: title,
        published_description: description,
        current_workflow_summary: workflowSummary || null,
        desired_outcome: desiredOutcome || null,
        approved_requirements: {
          deliverables,
          known_constraints: constraints,
        },
        technical_domain: domain,
        required_skills: skills,
        complexity,
        budget_min: budgetMin ? Number(budgetMin) : null,
        budget_max: budgetMax ? Number(budgetMax) : null,
        budget_type: budgetType,
        estimated_duration: duration || null,
        work_mode: workMode,
        city: 'Greater Noida',
        locality: selectedBiz.locality,
        business_display_name: selectedBiz.business_name,
        business_industry: selectedBiz.industry,
        business_verification_status: 'Unverified',
        publication_status: nextStatus,
        actor_profile_id: profile?.id ?? null,
      });
      await loadGigs();
      setStatusMsg(`Gig status updated to "${nextStatus}".`);
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'Publication update failed.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold">Marketplace Publication Queue</h1>
        <p className="text-xs text-zinc-500 dark:text-[#9ca396]">
          Review surveyed BTNA problems, sanitize confidential details, and publish
          validated engineering gigs to the public marketplace.
        </p>
      </div>

      {profile?.role !== 'survey_admin' && (
        <Card className="flex items-start gap-3 border-[#FACC15]/40 bg-[#FACC15]/10">
          <ShieldAlert className="h-5 w-5 shrink-0 text-[#FACC15]" />
          <div className="text-xs">
            <strong>Survey Admin Role Required for Supabase Writes:</strong> Ensure your
            `user_profiles.role` is set to `'survey_admin'` in Supabase to approve and
            publish gigs to the live database.
          </div>
        </Card>
      )}

      <div className="grid gap-5 lg:grid-cols-12">
        {/* Problem List */}
        <Card className="lg:col-span-4 space-y-3">
          <h2 className="text-sm font-bold">BTNA Problems ({problems.length})</h2>
          {problems.length === 0 ? (
            <p className="text-xs text-zinc-500">
              No BTNA problems recorded yet. Complete a field survey first.
            </p>
          ) : (
            <div className="space-y-2">
              {problems.map((p) => {
                const biz = businesses.find((b) => b.id === p.business_id);
                const gig = existingGigs.find((g) => g.source_problem_id === p.id);
                const active = p.id === selectedProblemId;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => selectProblem(p.id)}
                    className={`w-full rounded-2xl border p-3 text-left text-xs transition-colors ${
                      active
                        ? 'border-[#CCF033] bg-[#CCF033]/15'
                        : 'border-black/10 hover:bg-black/5 dark:border-white/10 dark:hover:bg-white/5'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold">{p.problem_code}</span>
                      <Badge
                        variant={
                          gig?.publication_status === 'Published'
                            ? 'lime'
                            : gig
                              ? 'mint'
                              : 'neutral'
                        }
                      >
                        {gig?.publication_status ?? 'Unpublished'}
                      </Badge>
                    </div>
                    <div className="mt-1 font-bold text-sm">{p.title}</div>
                    <div className="mt-0.5 text-zinc-500 dark:text-[#9ca396]">
                      {biz?.business_name ?? '—'}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </Card>

        {/* Sanitized Editor */}
        <Card className="lg:col-span-8 space-y-4">
          {!selectedProb ? (
            <div className="py-14 text-center text-sm text-zinc-500">
              Select a surveyed problem on the left to prepare its sanitized marketplace
              gig.
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-black/8 pb-3 dark:border-white/8">
                <div>
                  <div className="text-xs text-zinc-500 dark:text-[#9ca396]">
                    Source: {selectedProb.problem_code} · {selectedBiz?.business_name}
                  </div>
                  <h2 className="text-base font-bold">Sanitized Public Gig Draft</h2>
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  onClick={() => setShowPreview((s) => !s)}
                >
                  <Eye className="h-3.5 w-3.5" />
                  {showPreview ? 'Edit Draft' : 'Preview Public Gig'}
                </Button>
              </div>

              {statusMsg && (
                <div className="rounded-2xl bg-[#CBE6D4] px-4 py-2.5 text-xs font-bold text-[#111310]">
                  {statusMsg}
                </div>
              )}

              {showPreview ? (
                <Card tone="white" className="space-y-3">
                  <div className="flex gap-2">
                    <Badge variant="lime">{domain}</Badge>
                    <Badge variant="mint">{selectedBiz?.industry}</Badge>
                  </div>
                  <h3 className="text-lg font-bold text-[#111310]">{title}</h3>
                  <p className="text-xs text-zinc-600">{description}</p>
                  <div className="flex flex-wrap gap-1.5">
                    {skills.map((s) => (
                      <Badge key={s} variant="neutral">
                        {s}
                      </Badge>
                    ))}
                  </div>
                  <div className="text-xs font-bold text-[#111310]">
                    Location: {selectedBiz?.locality}, Greater Noida · {workMode} ·{' '}
                    {duration || 'Flexible timeline'}
                  </div>
                </Card>
              ) : (
                <div className="space-y-4">
                  <div>
                    <FieldLabel required>Public Gig Title</FieldLabel>
                    <input
                      type="text"
                      className={inputBaseClass}
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                    />
                  </div>

                  <div>
                    <FieldLabel required>
                      Sanitized Problem Description (No Private Phone/Notes)
                    </FieldLabel>
                    <textarea
                      rows={3}
                      className={textareaBaseClass}
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                    />
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <FieldLabel>Workflow Summary</FieldLabel>
                      <input
                        type="text"
                        className={inputBaseClass}
                        value={workflowSummary}
                        onChange={(e) => setWorkflowSummary(e.target.value)}
                      />
                    </div>
                    <div>
                      <FieldLabel>Desired Outcome</FieldLabel>
                      <input
                        type="text"
                        className={inputBaseClass}
                        value={desiredOutcome}
                        onChange={(e) => setDesiredOutcome(e.target.value)}
                      />
                    </div>
                    <div>
                      <FieldLabel>Technical Domain</FieldLabel>
                      <select
                        className={inputBaseClass}
                        value={domain}
                        onChange={(e) => setDomain(e.target.value)}
                      >
                        {MARKETPLACE_CATEGORIES.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <FieldLabel>Estimated Duration</FieldLabel>
                      <input
                        type="text"
                        className={inputBaseClass}
                        placeholder="e.g. 2-4 weeks"
                        value={duration}
                        onChange={(e) => setDuration(e.target.value)}
                      />
                    </div>
                    <div>
                      <FieldLabel hint="INR (₹)">Approved Budget Min</FieldLabel>
                      <input
                        type="number"
                        className={inputBaseClass}
                        value={budgetMin}
                        onChange={(e) => setBudgetMin(e.target.value)}
                      />
                    </div>
                    <div>
                      <FieldLabel hint="INR (₹)">Approved Budget Max</FieldLabel>
                      <input
                        type="number"
                        className={inputBaseClass}
                        value={budgetMax}
                        onChange={(e) => setBudgetMax(e.target.value)}
                      />
                    </div>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <FieldLabel>Complexity</FieldLabel>
                      <ToggleGroup
                        options={['Low', 'Medium', 'High'] as const}
                        value={complexity}
                        onChange={setComplexity}
                        columns={3}
                      />
                    </div>
                    <div>
                      <FieldLabel>Work Arrangement</FieldLabel>
                      <ToggleGroup
                        options={WORK_MODES}
                        value={workMode}
                        onChange={setWorkMode}
                        columns={3}
                      />
                    </div>
                  </div>

                  <div>
                    <FieldLabel>Required Skills</FieldLabel>
                    <MultiChipSelect
                      options={COMMON_TECH_SKILLS}
                      selected={skills as (typeof COMMON_TECH_SKILLS)[number][]}
                      onChange={setSkills}
                    />
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <FieldLabel>Approved Deliverables</FieldLabel>
                      <input
                        type="text"
                        className={inputBaseClass}
                        value={deliverables}
                        onChange={(e) => setDeliverables(e.target.value)}
                      />
                    </div>
                    <div>
                      <FieldLabel>Known Constraints</FieldLabel>
                      <input
                        type="text"
                        className={inputBaseClass}
                        value={constraints}
                        onChange={(e) => setConstraints(e.target.value)}
                      />
                    </div>
                  </div>
                </div>
              )}

              <div className="flex flex-wrap gap-2 border-t border-black/8 pt-3 dark:border-white/8">
                <Button
                  type="button"
                  variant="secondary"
                  disabled={saving}
                  onClick={() => void handlePublishAction('Draft')}
                >
                  Save Draft
                </Button>
                <Button
                  type="button"
                  variant="mint"
                  disabled={saving}
                  onClick={() => void handlePublishAction('Publication Pending')}
                >
                  Mark Pending Review
                </Button>
                <Button
                  type="button"
                  variant="accent"
                  disabled={saving}
                  onClick={() => void handlePublishAction('Published')}
                >
                  <Globe className="h-4 w-4" />
                  Approve & Publish Gig
                </Button>
                {linkedGig?.publication_status === 'Published' && (
                  <Button
                    type="button"
                    variant="danger"
                    disabled={saving}
                    onClick={() => void handlePublishAction('Archived')}
                  >
                    Unpublish / Archive
                  </Button>
                )}
              </div>

              {linkedGig && (
                <div className="flex items-center gap-1.5 text-xs text-zinc-500">
                  <CheckCircle2 className="h-3.5 w-3.5 text-[#CCF033]" />
                  Linked Gig ID: {linkedGig.id} ({linkedGig.publication_status})
                </div>
              )}
            </>
          )}
        </Card>
      </div>
    </div>
  );
}
