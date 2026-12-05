import { useEffect, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Save,
  X,
} from 'lucide-react';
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

  // Initialize or resume draft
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
        setDraft(createEmptySurveyDraft(linkedBiz, businesses.length));
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [draftId, businessIdParam, businesses]);

  // Debounced auto-save to IndexedDB
  useEffect(() => {
    if (!draft) return;
    setSavingLabel('Saving draft...');
    const timer = window.setTimeout(() => {
      void saveDraft(draft).then(() => {
        setSavingLabel('Draft auto-saved');
      });
    }, 400);
    return () => window.clearTimeout(timer);
  }, [draft]);

  if (!draft) {
    return <div className="p-6 text-sm text-slate-400">Loading survey wizard...</div>;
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
    // Ensure Step 0 required fields are valid even if user jumped via tabs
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
        statusOverride ?? (draft.surveyStatus === 'In Progress' ? 'Completed' : draft.surveyStatus)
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

  return (
    <div className="mx-auto max-w-3xl pb-24">
      {/* Sticky Progress Header */}
      <div className="sticky top-14 md:top-16 z-20 -mx-4 mb-4 border-b border-slate-800/80 bg-slate-950/95 px-4 py-3 backdrop-blur-md [.light_&]:border-slate-200 [.light_&]:bg-white/95">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => navigate(-1)}
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-slate-100"
              aria-label="Exit wizard"
            >
              <X className="h-4 w-4" />
            </button>
            <div>
              <div className="text-xs font-semibold text-indigo-400">
                Step {draft.currentStep + 1} of {STEPS.length} • {STEPS[draft.currentStep]}
              </div>
              <div className="text-[11px] text-slate-400">{savingLabel}</div>
            </div>
          </div>

          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => void handleSaveDraftAndExit()}
          >
            <Save className="h-3.5 w-3.5" />
            Save Draft
          </Button>
        </div>

        {/* Step Pills */}
        <div className="no-scrollbar mt-2.5 flex gap-1.5 overflow-x-auto pb-0.5">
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
                  'shrink-0 rounded-full px-2.5 py-1 text-[11px] font-medium transition-colors',
                  active
                    ? 'bg-indigo-600 text-white'
                    : done
                      ? 'bg-indigo-500/20 text-indigo-300 [.light_&]:bg-indigo-100 [.light_&]:text-indigo-700'
                      : 'bg-slate-900 text-slate-400 [.light_&]:bg-slate-100 [.light_&]:text-slate-600'
                )}
              >
                {idx + 1}. {label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Step Content */}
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

      {/* Sticky Bottom Action Bar */}
      <div className="fixed bottom-0 left-0 right-0 z-30 border-t border-slate-800 bg-slate-950/95 px-4 py-3 backdrop-blur-md md:left-64 [.light_&]:border-slate-200 [.light_&]:bg-white/95 pb-[calc(0.75rem+env(safe-area-inset-bottom))]">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-3">
          <Button
            type="button"
            variant="secondary"
            disabled={draft.currentStep === 0}
            onClick={handlePrev}
          >
            <ArrowLeft className="h-4 w-4" />
            Previous
          </Button>

          {draft.currentStep < STEPS.length - 1 ? (
            <Button type="button" onClick={handleNext} className="flex-1 sm:flex-initial">
              Save & Continue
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
