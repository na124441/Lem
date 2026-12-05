import {
  Card,
  FieldLabel,
  ToggleGroup,
  inputBaseClass,
} from '@/components/ui/Primitives';
import {
  ENGAGEMENT_MODELS,
  VALUE_BASES,
  type SurveyProblemDraft,
  type ValueBasis,
} from '@/types/lem';

function BasisNumberField({
  label,
  value,
  basis,
  onValueChange,
  onBasisChange,
}: {
  label: string;
  value: number | null;
  basis: ValueBasis;
  onValueChange: (val: number | null) => void;
  onBasisChange: (b: ValueBasis) => void;
}) {
  return (
    <div className="space-y-1.5">
      <FieldLabel hint="INR (₹)">{label}</FieldLabel>
      <div className="grid gap-2 sm:grid-cols-2">
        <input
          type="number"
          inputMode="numeric"
          min={0}
          disabled={basis === 'unknown'}
          className={inputBaseClass}
          placeholder={basis === 'unknown' ? 'Unknown / Not disclosed' : 'Amount in ₹'}
          value={basis === 'unknown' ? '' : (value ?? '')}
          onChange={(e) =>
            onValueChange(e.target.value === '' ? null : Number(e.target.value))
          }
        />
        <select
          className={inputBaseClass}
          value={basis}
          onChange={(e) => {
            const nextBasis = e.target.value as ValueBasis;
            onBasisChange(nextBasis);
            if (nextBasis === 'unknown') {
              onValueChange(null);
            }
          }}
        >
          {VALUE_BASES.map((b) => (
            <option key={b} value={b}>
              {b === 'actual'
                ? 'Actual (Reported)'
                : b === 'estimate'
                  ? 'Surveyor Estimate'
                  : 'Unknown / Undisclosed'}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}

export function StepFinancials({
  problems,
  onChange,
}: {
  problems: SurveyProblemDraft[];
  onChange: (next: SurveyProblemDraft[]) => void;
}) {
  const updateFin = (
    idx: number,
    patch: Partial<SurveyProblemDraft['financial']>
  ) => {
    const next = [...problems];
    next[idx] = {
      ...next[idx],
      financial: { ...next[idx].financial, ...patch },
    };
    onChange(next);
  };

  return (
    <div className="space-y-4">
      <Card>
        <h2 className="text-base font-semibold text-zinc-950 dark:text-zinc-50">
          Section E — Financial Impact
        </h2>
        <p className="text-xs text-zinc-500 dark:text-zinc-400">
          Quantify time, labor, losses, and budget per problem. Unknown values stay explicitly
          unknown (never treated as ₹0).
        </p>
      </Card>

      {problems.length === 0 ? (
        <Card className="py-10 text-center text-sm text-zinc-500">
          No problems added in Section D. You can skip this step or go back to add a problem.
        </Card>
      ) : (
        problems.map((p, idx) => (
          <Card key={p.id} className="space-y-4">
            <div className="flex items-center gap-2 border-b border-zinc-100 pb-3 dark:border-zinc-800">
              <span className="font-mono text-xs text-zinc-400">{p.problem_code}</span>
              <span className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                {p.title || `Problem #${idx + 1}`}
              </span>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <FieldLabel hint="Mins">Time / Occurrence</FieldLabel>
                <input
                  type="number"
                  inputMode="numeric"
                  min={0}
                  className={inputBaseClass}
                  placeholder="e.g. 120"
                  value={p.financial.time_per_occurrence_mins ?? ''}
                  onChange={(e) =>
                    updateFin(idx, {
                      time_per_occurrence_mins:
                        e.target.value === '' ? null : Number(e.target.value),
                    })
                  }
                />
              </div>

              <div>
                <FieldLabel>Occurrences</FieldLabel>
                <input
                  type="number"
                  inputMode="numeric"
                  min={0}
                  className={inputBaseClass}
                  placeholder="e.g. 1"
                  value={p.financial.occurrences_count ?? ''}
                  onChange={(e) =>
                    updateFin(idx, {
                      occurrences_count:
                        e.target.value === '' ? null : Number(e.target.value),
                    })
                  }
                />
              </div>

              <div>
                <FieldLabel>Unit</FieldLabel>
                <select
                  className={inputBaseClass}
                  value={p.financial.occurrences_unit ?? 'day'}
                  onChange={(e) =>
                    updateFin(idx, {
                      occurrences_unit: e.target.value as 'day' | 'week' | 'month',
                    })
                  }
                >
                  <option value="day">Per Day</option>
                  <option value="week">Per Week</option>
                  <option value="month">Per Month</option>
                </select>
              </div>

              <div>
                <FieldLabel hint="Monthly ₹">Est. Labor Cost</FieldLabel>
                <input
                  type="number"
                  inputMode="numeric"
                  min={0}
                  className={inputBaseClass}
                  placeholder="Unknown if blank"
                  value={p.financial.estimated_labor_cost ?? ''}
                  onChange={(e) =>
                    updateFin(idx, {
                      estimated_labor_cost:
                        e.target.value === '' ? null : Number(e.target.value),
                    })
                  }
                />
              </div>
            </div>

            <div className="grid gap-4 border-t border-zinc-100 pt-4 sm:grid-cols-2 dark:border-zinc-800">
              <BasisNumberField
                label="Reported Financial Loss (by Business)"
                value={p.financial.reported_loss}
                basis={p.financial.reported_loss_basis}
                onValueChange={(val) => updateFin(idx, { reported_loss: val })}
                onBasisChange={(b) => updateFin(idx, { reported_loss_basis: b })}
              />

              <BasisNumberField
                label="Estimated Monthly Loss (Surveyor)"
                value={p.financial.estimated_loss}
                basis={p.financial.estimated_loss_basis}
                onValueChange={(val) => updateFin(idx, { estimated_loss: val })}
                onBasisChange={(b) => updateFin(idx, { estimated_loss_basis: b })}
              />

              <BasisNumberField
                label="Previous Spending on Attempts"
                value={p.financial.previous_spending}
                basis={p.financial.previous_spending_basis}
                onValueChange={(val) => updateFin(idx, { previous_spending: val })}
                onBasisChange={(b) => updateFin(idx, { previous_spending_basis: b })}
              />

              <BasisNumberField
                label="Proposed Solution Budget"
                value={p.financial.proposed_budget}
                basis={p.financial.proposed_budget_basis}
                onValueChange={(val) => updateFin(idx, { proposed_budget: val })}
                onBasisChange={(b) => updateFin(idx, { proposed_budget_basis: b })}
              />
            </div>

            <div className="border-t border-zinc-100 pt-4 dark:border-zinc-800">
              <FieldLabel>Previous Attempts to Solve It</FieldLabel>
              <input
                type="text"
                className={inputBaseClass}
                placeholder="e.g. Hired temporary staff, tried free app..."
                value={p.financial.previous_attempts ?? ''}
                onChange={(e) =>
                  updateFin(idx, { previous_attempts: e.target.value || null })
                }
              />
            </div>

            <div>
              <FieldLabel>Preferred Engagement Model</FieldLabel>
              <ToggleGroup
                options={ENGAGEMENT_MODELS}
                value={p.financial.preferred_engagement ?? 'Unknown'}
                onChange={(val) => updateFin(idx, { preferred_engagement: val })}
                columns={3}
              />
            </div>
          </Card>
        ))
      )}
    </div>
  );
}
