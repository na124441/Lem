import { useEffect, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Check, Save, X } from 'lucide-react';
import { useLem } from '@/context/LemContext';
import {
  createEmptySurveyDraft,
  getDraft,
  saveDraft,
  submitSurveyDraft,
} from '@/services/repository';
import { businessIdentificationSchema } from '@/validation/surveySchemas';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/Primitives';
import { StepBusinessId } from '@/components/survey/StepBusinessId';
import { StepOperations } from '@/components/survey/StepOperations';
import { StepTechnology } from '@/components/survey/StepTechnology';
import { StepProblems } from '@/components/survey/StepProblems';
import { StepFinancials } from '@/components/survey/StepFinancials';
import { StepFeasibility } from '@/components/survey/StepFeasibility';
import { StepCommercial } from '@/components/survey/StepCommercial';
import { StepReview } from '@/components/survey/StepReview';
import type { Business, SurveyDraft } from '@/types/lem';

const STEPS = [
  'Business ID',
  'Operations',
  'Technology',
  'Problems',
  'Financials',
  'Feasibility',
  'Commercial',
  'Review',
];

export function SurveyWizardPage() {
  const { draftId } = useParams();
  const [searchParams] = useSearchParams();
  const businessIdParam = searchParams.get('businessId');
  const navigate = useNavigate();
  const { businesses, refreshData } = useLem();

  const [draft, setDraft] = useState<SurveyDraft | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [savingLabel, setSavingLabel] = useState('Auto-save ready');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    async function load() {
      if (draftId) {
        const existing = await getDraft(draftId);
        if (existing && active) {
          setDraft(existing);
          return;
        }
      }
      const linkedBiz = businessIdParam
        ? businesses.find((b) => b.id === businessIdParam)
        : undefined;
      if (active) {
        const initial = createEmptySurveyDraft(linkedBiz, businesses.length);
        const pName = searchParams.get('prospectName');
        if (!linkedBiz && pName) {
          initial.businessName = pName;
          initial.address = searchParams.get('prospectAddress') ?? '';
          initial.locality = searchParams.get('prospectLocality') ?? initial.locality;
          initial.contactNumber = searchParams.get('prospectPhone') ?? '';
          initial.website = searchParams.get('prospectWebsite') ?? '';
        }
        setDraft(initial);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [draftId, businessIdParam, businesses, searchParams]);

  useEffect(() => {
    if (!draft) return;
    setSavingLabel('Saving...');
    const timer = window.setTimeout(() => {
      void saveDraft(draft).then(() => {
        setSavingLabel('Saved locally');
      });
    }, 400);
    return () => window.clearTimeout(timer);
  }, [draft]);

  if (!draft) {
    return (
      <div className="py-12 text-center text-sm text-zinc-500">
        Loading assessment...
      </div>
    );
  }

  const updateDraft = (patch: Partial<SurveyDraft>) => {
    setDraft((prev) => (prev ? { ...prev, ...patch } : prev));
  };

  const validateCurrentStep = (): boolean => {
    if (draft.currentStep === 0) {
      const parsed = businessIdentificationSchema.safeParse({
        businessCode: draft.businessCode,
        businessName: draft.businessName,
        industry: draft.industry,
        address: draft.address,
        locality: draft.locality,
        businessSize: draft.businessSize,
        website: draft.website,
        contactNumber: draft.contactNumber,
        contactPerson: draft.contactPerson,
        contactRole: draft.contactRole,
        designation: draft.designation,
        surveyDate: draft.surveyDate,
        surveyArea: draft.surveyArea,
        surveyStatus: draft.surveyStatus,
      });

      if (!parsed.success) {
        const nextErrs: Record<string, string> = {};
        for (const issue of parsed.error.issues) {
          const key = String(issue.path[0] ?? 'form');
          nextErrs[key] = issue.message;
        }
        setErrors(nextErrs);
        return false;
      }
    }
    setErrors({});
    return true;
  };

  const handleNext = () => {
    if (!validateCurrentStep()) return;
    updateDraft({ currentStep: Math.min(STEPS.length - 1, draft.currentStep + 1) });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handlePrev = () => {
    setErrors({});
    updateDraft({ currentStep: Math.max(0, draft.currentStep - 1) });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSaveDraftAndExit = async () => {
    await saveDraft(draft);
    await refreshData();
    navigate('/history');
  };

  const handleSubmit = async (statusOverride?: 'Completed' | 'Follow-up Required') => {
    const parsed = businessIdentificationSchema.safeParse({
      businessCode: draft.businessCode,
      businessName: draft.businessName,
      industry: draft.industry,
      address: draft.address,
      locality: draft.locality,
      businessSize: draft.businessSize,
      website: draft.website,
      contactNumber: draft.contactNumber,
      contactPerson: draft.contactPerson,
      contactRole: draft.contactRole,
      designation: draft.designation,
      surveyDate: draft.surveyDate,
      surveyArea: draft.surveyArea,
      surveyStatus: draft.surveyStatus,
    });

    if (!parsed.success) {
      const nextErrs: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        nextErrs[String(issue.path[0] ?? 'form')] = issue.message;
      }
      setErrors(nextErrs);
      updateDraft({ currentStep: 0 });
      return;
    }

    setSubmitting(true);
    try {
      const { businessId } = await submitSurveyDraft(
        draft,
        statusOverride ??
          (draft.surveyStatus === 'In Progress' ? 'Completed' : draft.surveyStatus)
      );
      await refreshData();
      navigate(`/businesses/${businessId}`);
    } finally {
      setSubmitting(false);
    }
  };

  const handleSelectExistingBusiness = (biz: Business) => {
    updateDraft({
      existingBusinessId: biz.id,
      businessCode: biz.business_code,
      businessName: biz.business_name,
      industry: biz.industry,
      address: biz.address,
      locality: biz.locality,
      businessSize: biz.business_size,
      website: biz.website ?? '',
      contactNumber: biz.contact_number,
    });
  };

  const progressPct = ((draft.currentStep + 1) / STEPS.length) * 100;

  return (
    <div className="mx-auto max-w-2xl pb-24">
      {/* Sticky Wizard Header */}
      <div className="sticky top-15 z-20 -mx-4 mb-5 border-b border-black/10 bg-white/95 backdrop-blur-md dark:border-white/10 dark:bg-[#0D0F0B]/95">
        <div className="px-4 py-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => navigate(-1)}
                className="rounded-full p-1.5 text-zinc-500 hover:bg-black/5 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-white/10 dark:hover:text-white"
                aria-label="Exit wizard"
              >
                <X className="h-4 w-4" />
              </button>
              <div>
                <div className="flex items-center gap-2 text-xs font-bold">
                  <span className="rounded-full bg-[#CBE6D4] px-2 py-0.5 text-[10px] text-[#111310] tabular-nums">
                    {draft.currentStep + 1}/{STEPS.length}
                  </span>
                  <span>{STEPS[draft.currentStep]}</span>
                </div>
                <div className="mt-0.5 text-[11px] text-zinc-400">{savingLabel}</div>
              </div>
            </div>

            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => void handleSaveDraftAndExit()}
            >
              <Save className="h-3.5 w-3.5" />
              Save draft
            </Button>
          </div>

          {/* Step Pills */}
          <div className="no-scrollbar mt-2.5 flex gap-1.5 overflow-x-auto">
            {STEPS.map((label, idx) => {
              const active = idx === draft.currentStep;
              const done = idx < draft.currentStep;
              return (
                <button
                  key={label}
                  type="button"
                  onClick={() => {
                    if (idx > 0 && draft.currentStep === 0 && !validateCurrentStep()) return;
                    updateDraft({ currentStep: idx });
                  }}
                  className={cn(
                    'shrink-0 rounded-full px-3 py-1 text-[11px] font-bold transition-colors',
                    active
                      ? 'bg-[#CCF033] text-[#111310]'
                      : done
                        ? 'bg-[#CBE6D4] text-[#111310]'
                        : 'bg-black/5 text-zinc-500 hover:text-zinc-900 dark:bg-white/8 dark:text-zinc-400 dark:hover:text-white'
                  )}
                >
                  {idx + 1}. {label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Lime-to-Mint Progress Track */}
        <div className="h-[3px] w-full bg-black/5 dark:bg-white/8">
          <div
            className="h-full bg-gradient-to-r from-[#CCF033] via-[#CBE6D4] to-[#22C55E] transition-all duration-200"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>

      {/* Step Panels */}
      {draft.currentStep === 0 && (
        <StepBusinessId
          draft={draft}
          businesses={businesses}
          errors={errors}
          onChange={updateDraft}
          onSelectExistingBusiness={handleSelectExistingBusiness}
        />
      )}

      {draft.currentStep === 1 && (
        <StepOperations
          value={draft.operations}
          onChange={(operations) => updateDraft({ operations })}
        />
      )}

      {draft.currentStep === 2 && (
        <StepTechnology
          value={draft.technology}
          onChange={(technology) => updateDraft({ technology })}
        />
      )}

      {draft.currentStep === 3 && (
        <StepProblems
          problems={draft.problems}
          onChange={(problems) => updateDraft({ problems })}
        />
      )}

      {draft.currentStep === 4 && (
        <StepFinancials
          problems={draft.problems}
          onChange={(problems) => updateDraft({ problems })}
        />
      )}

      {draft.currentStep === 5 && (
        <StepFeasibility
          problems={draft.problems}
          onChange={(problems) => updateDraft({ problems })}
        />
      )}

      {draft.currentStep === 6 && (
        <StepCommercial
          value={draft.commercial}
          generalNotes={draft.generalNotes}
          onChange={(commercial) => updateDraft({ commercial })}
          onNotesChange={(generalNotes) => updateDraft({ generalNotes })}
        />
      )}

      {draft.currentStep === 7 && <StepReview draft={draft} />}

      {/* Sticky Bottom Navigation Bar */}
      <div className="fixed bottom-0 left-0 right-0 z-30 border-t border-black/10 bg-white/95 px-4 py-3 backdrop-blur-md md:left-60 dark:border-white/10 dark:bg-[#111310]/95 pb-[calc(0.75rem+env(safe-area-inset-bottom))]">
        <div className="mx-auto flex max-w-2xl items-center justify-between gap-3">
          <Button
            type="button"
            variant="secondary"
            disabled={draft.currentStep === 0}
            onClick={handlePrev}
          >
            <ArrowLeft className="h-4 w-4" />
            Back
          </Button>

          {draft.currentStep < STEPS.length - 1 ? (
            <Button
              type="button"
              variant="accent"
              onClick={handleNext}
              className="flex-1 sm:flex-initial"
            >
              Save & continue
              <ArrowRight className="h-4 w-4" />
            </Button>
          ) : (
            <div className="flex flex-1 justify-end gap-2">
              <Button
                type="button"
                variant="secondary"
                disabled={submitting}
                onClick={() => void handleSubmit('Follow-up Required')}
              >
                Save (Follow-up)
              </Button>
              <Button
                type="button"
                variant="emerald"
                disabled={submitting}
                onClick={() => void handleSubmit('Completed')}
              >
                <Check className="h-4 w-4" />
                {submitting ? 'Saving...' : 'Complete & Save'}
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
