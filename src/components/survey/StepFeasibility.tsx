import { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import {
  Badge,
  Card,
  FieldLabel,
  MultiChipSelect,
  ToggleGroup,
  inputBaseClass,
  textareaBaseClass,
} from '@/components/ui/Primitives';
import {
  COMPLEXITY_LEVELS,
  FEASIBILITY_STATUSES,
  TECHNICAL_DOMAINS,
  type SurveyProblemDraft,
} from '@/types/lem';

const COMMON_SKILLS = [
  'React',
  'Next.js',
  'TypeScript',
  'Python',
  'PostgreSQL',
  'Supabase',
  'OCR / Vision',
  'WhatsApp API',
  'REST APIs',
  'Mobile App',
  'IoT / Hardware',
  'Automation / n8n',
] as const;

export function StepFeasibility({
  problems,
  onChange,
}: {
  problems: SurveyProblemDraft[];
  onChange: (next: SurveyProblemDraft[]) => void;
}) {
  const [expandedIdx, setExpandedIdx] = useState<Record<number, boolean>>({});

  const updateOpp = (
    idx: number,
    patch: Partial<SurveyProblemDraft['opportunity']>
  ) => {
    const next = [...problems];
    next[idx] = {
      ...next[idx],
      opportunity: { ...next[idx].opportunity, ...patch },
    };
    onChange(next);
  };

  return (
    <div className="space-y-4">
      <Card>
        <h2 className="text-base font-semibold">Section F — Solution Feasibility</h2>
        <p className="text-xs text-slate-400">
          Technical assessment only — does not auto-generate binding delivery promises or quotes.
        </p>
      </Card>

      {problems.length === 0 ? (
        <Card className="py-8 text-center text-sm text-slate-400">
          No problems added in Section D. You can skip this section.
        </Card>
      ) : (
        problems.map((p, idx) => {
          const isExpanded = Boolean(expandedIdx[idx]);
          return (
            <Card key={p.id} className="space-y-4">
              <div className="flex items-center gap-2 border-b border-slate-800/70 pb-3 [.light_&]:border-slate-200">
                <Badge variant="indigo">{p.problem_code}</Badge>
                <span className="text-sm font-semibold">
                  {p.title || `Problem #${idx + 1}`}
                </span>
              </div>

              <div>
                <FieldLabel>Proposed Solution</FieldLabel>
                <textarea
                  rows={2}
                  className={textareaBaseClass}
                  placeholder="High-level technical solution concept..."
                  value={p.opportunity.proposed_solution ?? ''}
                  onChange={(e) =>
                    updateOpp(idx, { proposed_solution: e.target.value || null })
                  }
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <FieldLabel>Technical Domain</FieldLabel>
                  <select
                    className={inputBaseClass}
                    value={p.opportunity.technical_domain ?? ''}
                    onChange={(e) =>
                      updateOpp(idx, {
                        technical_domain: (e.target.value || null) as
                          | (typeof TECHNICAL_DOMAINS)[number]
                          | null,
                      })
                    }
                  >
                    <option value="">Select technical domain...</option>
                    {TECHNICAL_DOMAINS.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <FieldLabel>Estimated Delivery Duration</FieldLabel>
                  <input
                    type="text"
                    className={inputBaseClass}
                    placeholder="e.g. 2-3 weeks (non-binding estimate)"
                    value={p.opportunity.estimated_duration ?? ''}
                    onChange={(e) =>
                      updateOpp(idx, { estimated_duration: e.target.value || null })
                    }
                  />
                </div>
              </div>

              <div>
                <FieldLabel>Required Skills</FieldLabel>
                <MultiChipSelect
                  options={COMMON_SKILLS}
                  selected={p.opportunity.required_skills as (typeof COMMON_SKILLS)[number][]}
                  onChange={(skills) => updateOpp(idx, { required_skills: skills })}
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <FieldLabel>Estimated Complexity</FieldLabel>
                  <ToggleGroup
                    options={COMPLEXITY_LEVELS}
                    value={p.opportunity.complexity ?? 'Medium'}
                    onChange={(val) => updateOpp(idx, { complexity: val })}
                    columns={3}
                  />
                </div>

                <div>
                  <FieldLabel>Feasibility Status</FieldLabel>
                  <ToggleGroup
                    options={FEASIBILITY_STATUSES}
                    value={p.opportunity.feasibility_status}
                    onChange={(val) => updateOpp(idx, { feasibility_status: val })}
                    columns={2}
                  />
                </div>
              </div>

              <button
                type="button"
                onClick={() =>
                  setExpandedIdx((prev) => ({ ...prev, [idx]: !prev[idx] }))
                }
                className="flex w-full items-center justify-between rounded-lg border border-slate-800 bg-slate-900/40 px-3 py-2 text-xs font-medium text-slate-300 [.light_&]:border-slate-200 [.light_&]:bg-slate-50 [.light_&]:text-slate-700"
              >
                <span>
                  Hardware, Dependencies, Data, Integration & QA Requirements
                </span>
                {isExpanded ? (
                  <ChevronUp className="h-4 w-4" />
                ) : (
                  <ChevronDown className="h-4 w-4" />
                )}
              </button>

              {isExpanded && (
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <FieldLabel>Hardware Requirements</FieldLabel>
                    <input
                      type="text"
                      className={inputBaseClass}
                      value={p.opportunity.hardware_requirements ?? ''}
                      onChange={(e) =>
                        updateOpp(idx, {
                          hardware_requirements: e.target.value || null,
                        })
                      }
                    />
                  </div>
                  <div>
                    <FieldLabel>External Dependencies</FieldLabel>
                    <input
                      type="text"
                      className={inputBaseClass}
                      value={p.opportunity.external_dependencies ?? ''}
                      onChange={(e) =>
                        updateOpp(idx, {
                          external_dependencies: e.target.value || null,
                        })
                      }
                    />
                  </div>
                  <div>
                    <FieldLabel>Data Availability</FieldLabel>
                    <input
                      type="text"
                      className={inputBaseClass}
                      value={p.opportunity.data_availability ?? ''}
                      onChange={(e) =>
                        updateOpp(idx, { data_availability: e.target.value || null })
                      }
                    />
                  </div>
                  <div>
                    <FieldLabel>Integration Requirements</FieldLabel>
                    <input
                      type="text"
                      className={inputBaseClass}
                      value={p.opportunity.integration_requirements ?? ''}
                      onChange={(e) =>
                        updateOpp(idx, {
                          integration_requirements: e.target.value || null,
                        })
                      }
                    />
                  </div>
                  <div>
                    <FieldLabel>Quality Requirements</FieldLabel>
                    <input
                      type="text"
                      className={inputBaseClass}
                      value={p.opportunity.quality_requirements ?? ''}
                      onChange={(e) =>
                        updateOpp(idx, { quality_requirements: e.target.value || null })
                      }
                    />
                  </div>
                  <div>
                    <FieldLabel>Testing Requirements</FieldLabel>
                    <input
                      type="text"
                      className={inputBaseClass}
                      value={p.opportunity.testing_requirements ?? ''}
                      onChange={(e) =>
                        updateOpp(idx, { testing_requirements: e.target.value || null })
                      }
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <FieldLabel>Documentation Requirements</FieldLabel>
                    <input
                      type="text"
                      className={inputBaseClass}
                      value={p.opportunity.documentation_requirements ?? ''}
                      onChange={(e) =>
                        updateOpp(idx, {
                          documentation_requirements: e.target.value || null,
                        })
                      }
                    />
                  </div>
                </div>
              )}
            </Card>
          );
        })
      )}
    </div>
  );
}
