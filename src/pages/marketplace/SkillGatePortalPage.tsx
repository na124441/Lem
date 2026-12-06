import React, { useCallback, useEffect, useState } from 'react';
import { Award, CheckCircle2, Clock, ExternalLink, ShieldAlert, ShieldCheck } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import {
  fetchMySkillGateAttempts,
  fetchSkillGateCatalog,
  startSkillGateAttempt,
  submitSkillGateAttempt,
} from '@/services/ecosystemService';
import { formatDateShort } from '@/lib/utils';
import type {
  SkillGateAssessment,
  SkillGateAttempt,
  SkillGateCategory,
  SkillGateQuestion,
} from '@/types/marketplace';
import {
  Badge,
  Button,
  Card,
  FieldLabel,
  inputBaseClass,
  textareaBaseClass,
} from '@/components/ui/Primitives';

export function SkillGatePortalPage() {
  const { profile, certifications, refreshProfile } = useAuth();

  const [categories, setCategories] = useState<SkillGateCategory[]>([]);
  const [assessments, setAssessments] = useState<SkillGateAssessment[]>([]);
  const [attempts, setAttempts] = useState<SkillGateAttempt[]>([]);
  const [missingMigration, setMissingMigration] = useState(false);
  const [loading, setLoading] = useState(true);
  const [selectedCatId, setSelectedCatId] = useState<string>('');

  // Active assessment runner state
  const [activeAssessment, setActiveAssessment] = useState<SkillGateAssessment | null>(null);
  const [activeAttempt, setActiveAttempt] = useState<SkillGateAttempt | null>(null);
  const [questions, setQuestions] = useState<SkillGateQuestion[]>([]);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [repoUrl, setRepoUrl] = useState('');
  const [practicalNotes, setPracticalNotes] = useState('');
  const [secondsLeft, setSecondsLeft] = useState<number>(0);
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!profile) return;
    const [catalog, myAttempts] = await Promise.all([
      fetchSkillGateCatalog(),
      fetchMySkillGateAttempts(profile.id),
    ]);
    setCategories(catalog.categories);
    setAssessments(catalog.assessments);
    setMissingMigration(catalog.missingMigration);
    setAttempts(myAttempts);
    if (catalog.categories.length > 0 && !selectedCatId) {
      setSelectedCatId(catalog.categories[0].id);
    }
    setLoading(false);
  }, [profile, selectedCatId]);

  useEffect(() => {
    void load();
  }, [load]);

  // Countdown timer for active attempt
  useEffect(() => {
    if (!activeAttempt) return;
    const updateClock = () => {
      const diff = Math.max(
        0,
        Math.floor((new Date(activeAttempt.expires_at).getTime() - Date.now()) / 1000)
      );
      setSecondsLeft(diff);
    };
    updateClock();
    const timer = window.setInterval(updateClock, 1000);
    return () => window.clearInterval(timer);
  }, [activeAttempt]);

  const handleStart = async (assess: SkillGateAssessment) => {
    setBusy(true);
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      const res = await startSkillGateAttempt(assess.id);
      setActiveAssessment(assess);
      setActiveAttempt(res.attempt);
      setQuestions(res.questions);
      setAnswers(res.attempt.answers ?? {});
      setRepoUrl(res.attempt.practical_repo_url ?? '');
      setPracticalNotes(res.attempt.practical_notes ?? '');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to start assessment.');
    } finally {
      setBusy(false);
    }
  };

  const handleSubmitAttempt = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeAttempt) return;
    setBusy(true);
    setErrorMsg(null);
    try {
      const result = await submitSkillGateAttempt({
        attemptId: activeAttempt.id,
        answers,
        practicalRepoUrl: repoUrl,
        practicalNotes,
      });
      setStatusMsg(
        `Assessment submitted! Knowledge score: ${result.knowledge_score}%. Your practical repository is now queued for LEM technical review.`
      );
      setActiveAttempt(null);
      setActiveAssessment(null);
      setQuestions([]);
      await Promise.all([load(), refreshProfile()]);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Submission failed.');
    } finally {
      setBusy(false);
    }
  };

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  return (
    <div className="space-y-6 pb-10">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-xl font-bold">LEM SkillGate — Qualification Portal</h1>
          <p className="text-xs text-zinc-500 dark:text-[#9ca396]">
            Earn category-specific qualifications (LEM Verified / Advanced / Expert).
            Passing one discipline never certifies unrelated disciplines.
          </p>
        </div>
        <Badge variant="mint">
          {certifications.filter((c) => c.status === 'Active').length} Active Certification(s)
        </Badge>
      </div>

      {missingMigration && (
        <Card className="border-[#FACC15]/40 bg-[#FACC15]/10 text-xs">
          <strong>SkillGate Catalog Pending Migration:</strong> Apply{' '}
          <code>005_lem_ecosystem_foundation.sql</code>,{' '}
          <code>006_lem_security_and_rls_hardening.sql</code>, and{' '}
          <code>007_skillgate_seed_catalog.sql</code> in Supabase to enable live timed
          assessments.
        </Card>
      )}

      {errorMsg && (
        <div className="flex items-center gap-2 rounded-2xl bg-[#EF4444]/15 px-4 py-3 text-xs font-bold text-[#EF4444]">
          <ShieldAlert className="h-4 w-4 shrink-0" />
          {errorMsg}
        </div>
      )}

      {statusMsg && (
        <div className="flex items-center gap-2 rounded-2xl bg-[#CBE6D4] px-4 py-3 text-xs font-bold text-[#111310]">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          {statusMsg}
        </div>
      )}

      {/* Active Timed Assessment Runner */}
      {activeAttempt && activeAssessment && (
        <Card tone="white" className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-black/10 pb-3 text-[#111310]">
            <div>
              <Badge variant="lime">{activeAssessment.level}</Badge>
              <h2 className="mt-1 text-lg font-bold">{activeAssessment.title}</h2>
            </div>
            <div className="flex items-center gap-2 rounded-full bg-[#111310] px-4 py-1.5 text-xs font-bold text-[#CCF033] tabular-nums">
              <Clock className="h-3.5 w-3.5" />
              {formatTimer(secondsLeft)} remaining
            </div>
          </div>

          <form onSubmit={handleSubmitAttempt} className="space-y-5 text-[#111310]">
            <div className="space-y-4">
              <div className="text-sm font-bold">
                Part 1 — Fundamentals, Debugging &amp; Scenarios ({questions.length} Questions)
              </div>
              {questions.map((q, idx) => (
                <div
                  key={q.id}
                  className="rounded-2xl border border-black/10 bg-black/[0.02] p-4 space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2 text-[11px] font-bold">
                    <span>
                      Q{idx + 1} · {q.section.replace('_', ' ')}
                    </span>
                    <Badge variant="neutral">{q.difficulty}</Badge>
                  </div>
                  <div className="text-sm font-semibold">{q.prompt}</div>
                  <div className="space-y-1.5">
                    {q.options.map((opt, optIdx) => {
                      const checked = answers[q.id] === optIdx;
                      return (
                        <label
                          key={opt}
                          className={`flex cursor-pointer items-start gap-2.5 rounded-xl border p-2.5 text-xs transition-colors ${
                            checked
                              ? 'border-[#111310] bg-[#CCF033]/35 font-bold'
                              : 'border-black/10 bg-white hover:bg-black/[0.02]'
                          }`}
                        >
                          <input
                            type="radio"
                            name={`q-${q.id}`}
                            checked={checked}
                            onChange={() =>
                              setAnswers((prev) => ({ ...prev, [q.id]: optIdx }))
                            }
                            className="mt-0.5 accent-[#111310]"
                          />
                          <span>{opt}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>

            <div className="space-y-3 rounded-2xl border border-black/12 bg-[#CBE6D4]/25 p-4">
              <div className="text-sm font-bold">
                Part 2 — Practical Engineering Challenge (35% + 15% Code Quality + 10% Docs)
              </div>
              <p className="text-xs leading-relaxed text-zinc-700">
                {activeAssessment.practical_prompt}
              </p>
              <ul className="list-disc pl-4 text-xs text-zinc-700 space-y-0.5">
                {activeAssessment.practical_test_criteria.map((c) => (
                  <li key={c}>{c}</li>
                ))}
              </ul>

              <div>
                <FieldLabel required>GitHub Repository / Artifact URL</FieldLabel>
                <input
                  type="url"
                  required
                  className={inputBaseClass}
                  placeholder="https://github.com/your-handle/solution-repo"
                  value={repoUrl}
                  onChange={(e) => setRepoUrl(e.target.value)}
                />
              </div>
              <div>
                <FieldLabel required>
                  Implementation &amp; Test Documentation Notes
                </FieldLabel>
                <textarea
                  required
                  rows={3}
                  className={textareaBaseClass}
                  placeholder="Describe architecture choices, test results, and setup steps..."
                  value={practicalNotes}
                  onChange={(e) => setPracticalNotes(e.target.value)}
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <Button type="submit" variant="accent" disabled={busy}>
                {busy ? 'Submitting...' : 'Submit Assessment for Evaluation'}
              </Button>
              <Button
                type="button"
                variant="secondary"
                onClick={() => {
                  setActiveAttempt(null);
                  setActiveAssessment(null);
                }}
              >
                Pause (Timer continues)
              </Button>
            </div>
          </form>
        </Card>
      )}

      {/* Earned Certifications */}
      <Card className="space-y-3">
        <div className="flex items-center gap-2 text-sm font-bold">
          <Award className="h-4 w-4 text-[#CCF033]" />
          My SkillGate Certifications ({certifications.length})
        </div>
        {certifications.length === 0 ? (
          <p className="text-xs text-zinc-500 dark:text-[#9ca396]">
            No certifications earned yet. Complete an assessment + practical evaluation below
            to unlock category-gated gigs.
          </p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {certifications.map((cert) => (
              <div
                key={cert.id}
                className="rounded-2xl border border-[#CCF033]/40 bg-[#CCF033]/10 p-3.5 text-xs space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <Badge variant="lime">{cert.level}</Badge>
                  <Badge variant={cert.status === 'Active' ? 'mint' : 'rose'}>
                    {cert.status}
                  </Badge>
                </div>
                <div className="text-sm font-bold">{cert.category_name}</div>
                <div className="text-[11px] text-zinc-500 dark:text-[#9ca396]">
                  ID: {cert.certificate_code} · Expires {formatDateShort(cert.expires_at)}
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* Category & Assessment Selector */}
      {!loading && categories.length > 0 && (
        <div className="grid gap-5 lg:grid-cols-12">
          <Card className="lg:col-span-4 space-y-2">
            <h2 className="text-sm font-bold">Engineering Categories</h2>
            <div className="space-y-1.5">
              {categories.map((cat) => {
                const active = cat.id === selectedCatId;
                const hasCert = certifications.some(
                  (c) => c.category_id === cat.id && c.status === 'Active'
                );
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setSelectedCatId(cat.id)}
                    className={`flex w-full items-center justify-between rounded-2xl border p-3 text-left text-xs font-bold transition-colors ${
                      active
                        ? 'border-[#CCF033] bg-[#CCF033]/15'
                        : 'border-black/10 hover:bg-black/5 dark:border-white/10 dark:hover:bg-white/5'
                    }`}
                  >
                    <span>{cat.name}</span>
                    {hasCert && (
                      <ShieldCheck className="h-4 w-4 shrink-0 text-[#CCF033]" />
                    )}
                  </button>
                );
              })}
            </div>
          </Card>

          <div className="lg:col-span-8 space-y-4">
            {categories
              .filter((c) => c.id === selectedCatId)
              .map((cat) => {
                const catAssessments = assessments.filter((a) => a.category_id === cat.id);
                return (
                  <Card key={cat.id} className="space-y-4">
                    <div>
                      <h2 className="text-lg font-bold">{cat.name}</h2>
                      <p className="mt-1 text-xs text-zinc-500 dark:text-[#9ca396]">
                        {cat.description}
                      </p>
                      <div className="mt-2 rounded-xl bg-black/[0.04] px-3 py-2 text-[11px] dark:bg-white/[0.04]">
                        <strong>Evaluation Focus:</strong> {cat.evaluation_focus}
                      </div>
                    </div>

                    {catAssessments.length === 0 ? (
                      <div className="rounded-2xl border border-dashed border-black/15 p-5 text-center text-xs text-zinc-500 dark:border-white/15">
                        Assessment bank for {cat.name} can be configured by LEM Admins in
                        Admin Control Center → SkillGate.
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {catAssessments.map((assess) => (
                          <div
                            key={assess.id}
                            className="rounded-2xl border border-black/10 p-4 space-y-3 dark:border-white/10"
                          >
                            <div className="flex flex-wrap items-start justify-between gap-2">
                              <div>
                                <Badge variant="mint">{assess.level}</Badge>
                                <div className="mt-1 text-sm font-bold">{assess.title}</div>
                              </div>
                              <div className="text-right text-[11px] text-zinc-500">
                                <div>{assess.duration_minutes} mins</div>
                                <div>Pass: {assess.pass_percentage}%</div>
                              </div>
                            </div>
                            <p className="text-xs text-zinc-600 dark:text-[#9ca396]">
                              {assess.description}
                            </p>
                            <div className="flex flex-wrap gap-1.5 text-[10px] font-bold">
                              <Badge variant="neutral">
                                Fundamentals {assess.weights.fundamentals}%
                              </Badge>
                              <Badge variant="neutral">
                                Problem-Solving {assess.weights.problem_solving}%
                              </Badge>
                              <Badge variant="neutral">
                                Practical {assess.weights.practical}%
                              </Badge>
                              <Badge variant="neutral">
                                Code Quality {assess.weights.code_quality}%
                              </Badge>
                              <Badge variant="neutral">
                                Docs {assess.weights.documentation}%
                              </Badge>
                            </div>
                            <Button
                              size="sm"
                              variant="accent"
                              disabled={busy}
                              onClick={() => void handleStart(assess)}
                            >
                              Start / Resume Timed Assessment
                            </Button>
                          </div>
                        ))}
                      </div>
                    )}
                  </Card>
                );
              })}

            {/* Attempt History */}
            <Card className="space-y-3">
              <h3 className="text-sm font-bold">Assessment History ({attempts.length})</h3>
              {attempts.length === 0 ? (
                <p className="text-xs text-zinc-500">No attempts recorded yet.</p>
              ) : (
                <div className="space-y-2">
                  {attempts.map((att) => {
                    const assess = assessments.find((a) => a.id === att.assessment_id);
                    return (
                      <div
                        key={att.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-black/10 p-3 text-xs dark:border-white/10"
                      >
                        <div>
                          <div className="font-bold">
                            {assess?.title ?? 'SkillGate Assessment'}
                          </div>
                          <div className="text-[11px] text-zinc-500">
                            Started {formatDateShort(att.started_at)}
                            {att.knowledge_score !== null &&
                              ` · Knowledge: ${att.knowledge_score}%`}
                            {att.total_score !== null && ` · Total: ${att.total_score}%`}
                          </div>
                          {att.practical_repo_url && (
                            <a
                              href={att.practical_repo_url}
                              target="_blank"
                              rel="noreferrer"
                              className="mt-0.5 inline-flex items-center gap-1 text-[11px] font-bold text-[#CCF033] [.light_&]:text-blue-600 hover:underline"
                            >
                              Submitted Repo <ExternalLink className="h-3 w-3" />
                            </a>
                          )}
                          {att.reviewer_notes && (
                            <div className="mt-1 text-[11px] text-zinc-400">
                              Reviewer Note: {att.reviewer_notes}
                            </div>
                          )}
                        </div>
                        <Badge
                          variant={
                            att.status === 'Passed'
                              ? 'lime'
                              : att.status === 'Failed' || att.status === 'Expired'
                                ? 'rose'
                                : 'warning'
                          }
                        >
                          {att.status}
                        </Badge>
                      </div>
                    );
                  })}
                </div>
              )}
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}
