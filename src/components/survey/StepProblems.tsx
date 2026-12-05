import { useState } from 'react';
import { ChevronDown, ChevronUp, Plus, Trash2 } from 'lucide-react';
import {
  Button,
  Card,
  FieldLabel,
  MultiChipSelect,
  ToggleGroup,
  inputBaseClass,
  textareaBaseClass,
} from '@/components/ui/Primitives';
import { createEmptyProblemDraft } from '@/services/repository';
import {
  PROBLEM_FREQUENCIES,
  PROBLEM_PRIORITIES,
  TECHNOLOGY_TAGS,
  type SurveyProblemDraft,
} from '@/types/lem';

const DISCOVERY_PROMPTS = [
  'Biggest operational problem',
  'Processes performed manually',
  'Tasks that frequently result in mistakes',
  'Processes they wish to automate',
  'Business data management issues',
  'Website, software or IT problems',
  'Technical problems repeatedly postponed',
  'Process they would improve immediately',
];

export function StepProblems({
  problems,
  onChange,
}: {
  problems: SurveyProblemDraft[];
  onChange: (next: SurveyProblemDraft[]) => void;
}) {
  const [showPrompts, setShowPrompts] = useState(false);

  const addProblem = () => {
    onChange([...problems, createEmptyProblemDraft(problems.length)]);
  };

  const updateProblem = (index: number, patch: Partial<SurveyProblemDraft>) => {
    const next = [...problems];
    next[index] = { ...next[index], ...patch };
    onChange(next);
  };

  const removeProblem = (index: number) => {
    onChange(problems.filter((_, i) => i !== index));
  };

  return (
    <div className="space-y-4">
      <Card>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-zinc-950 dark:text-zinc-50">
              Section D — Problem Discovery
            </h2>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              Record each operational bottleneck as its own structured item.
            </p>
          </div>
          <Button type="button" size="sm" variant="accent" onClick={addProblem}>
            <Plus className="h-3.5 w-3.5" />
            Add Another Problem
          </Button>
        </div>

        <button
          type="button"
          onClick={() => setShowPrompts((s) => !s)}
          className="mt-3 flex w-full items-center justify-between rounded-md border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs font-medium text-zinc-700 hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-300"
        >
          <span>Interview discovery prompts (8 questions)</span>
          {showPrompts ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
        </button>

        {showPrompts && (
          <ol className="mt-2 grid gap-1.5 rounded-md border border-zinc-200 bg-zinc-50/70 p-3 text-xs text-zinc-600 sm:grid-cols-2 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-400">
            {DISCOVERY_PROMPTS.map((prompt, idx) => (
              <li key={prompt} className="flex items-start gap-1.5">
                <span className="font-mono text-zinc-400">{idx + 1}.</span>
                <span>{prompt}</span>
              </li>
            ))}
          </ol>
        )}
      </Card>

      {problems.length === 0 ? (
        <Card className="py-10 text-center">
          <p className="text-sm text-zinc-500">
            No operational problems recorded yet for this visit.
          </p>
          <Button type="button" variant="accent" className="mt-3" onClick={addProblem}>
            <Plus className="h-4 w-4" />
            Add First Problem
          </Button>
        </Card>
      ) : (
        problems.map((problem, idx) => (
          <Card key={problem.id} className="space-y-4">
            <div className="flex items-center justify-between gap-2 border-b border-zinc-100 pb-3 dark:border-zinc-800">
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs text-zinc-400">
                  {problem.problem_code}
                </span>
                <span className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                  Problem #{idx + 1}
                  {problem.title ? ` — ${problem.title}` : ''}
                </span>
              </div>
              <button
                type="button"
                onClick={() => removeProblem(idx)}
                className="rounded-md p-1.5 text-zinc-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/50"
                aria-label="Remove problem"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <FieldLabel required>Problem Title</FieldLabel>
                <input
                  type="text"
                  className={inputBaseClass}
                  placeholder="e.g. Manual WhatsApp Print Queue & Pricing"
                  value={problem.title}
                  onChange={(e) => updateProblem(idx, { title: e.target.value })}
                />
              </div>

              <div className="sm:col-span-2">
                <FieldLabel required>Problem Description</FieldLabel>
                <textarea
                  rows={2}
                  className={textareaBaseClass}
                  placeholder="What happens, why it hurts operations, and where delays or errors occur..."
                  value={problem.description}
                  onChange={(e) => updateProblem(idx, { description: e.target.value })}
                />
              </div>

              <div className="sm:col-span-2">
                <FieldLabel>Current Workflow</FieldLabel>
                <input
                  type="text"
                  className={inputBaseClass}
                  placeholder="Step A -> Step B -> Step C"
                  value={problem.current_workflow}
                  onChange={(e) => updateProblem(idx, { current_workflow: e.target.value })}
                />
              </div>

              <div className="sm:col-span-2">
                <FieldLabel>Existing Tools Involved</FieldLabel>
                <MultiChipSelect
                  options={TECHNOLOGY_TAGS}
                  selected={problem.existing_tools as (typeof TECHNOLOGY_TAGS)[number][]}
                  onChange={(tools) => updateProblem(idx, { existing_tools: tools })}
                />
              </div>

              <div className="sm:col-span-2">
                <FieldLabel>Frequency</FieldLabel>
                <ToggleGroup
                  options={PROBLEM_FREQUENCIES}
                  value={problem.frequency}
                  onChange={(val) => updateProblem(idx, { frequency: val })}
                  columns={4}
                />
              </div>

              <div className="sm:col-span-2">
                <FieldLabel>Problem Priority</FieldLabel>
                <ToggleGroup
                  options={PROBLEM_PRIORITIES}
                  value={problem.priority}
                  onChange={(val) => updateProblem(idx, { priority: val })}
                  columns={4}
                />
              </div>

              <div>
                <FieldLabel>Employees Affected</FieldLabel>
                <input
                  type="number"
                  inputMode="numeric"
                  min={0}
                  className={inputBaseClass}
                  placeholder="e.g. 3"
                  value={problem.employees_affected ?? ''}
                  onChange={(e) =>
                    updateProblem(idx, {
                      employees_affected:
                        e.target.value === '' ? null : Number(e.target.value),
                    })
                  }
                />
              </div>

              <div>
                <FieldLabel>Time Consumed</FieldLabel>
                <input
                  type="text"
                  className={inputBaseClass}
                  placeholder="e.g. 2.5 hours/day"
                  value={problem.time_consumed}
                  onChange={(e) => updateProblem(idx, { time_consumed: e.target.value })}
                />
              </div>

              <div>
                <FieldLabel>Error Frequency</FieldLabel>
                <input
                  type="text"
                  className={inputBaseClass}
                  placeholder="e.g. 5-8 mistakes/week"
                  value={problem.error_frequency}
                  onChange={(e) => updateProblem(idx, { error_frequency: e.target.value })}
                />
              </div>

              <div>
                <FieldLabel>Business Impact</FieldLabel>
                <input
                  type="text"
                  className={inputBaseClass}
                  placeholder="e.g. Lost orders, customer wait time"
                  value={problem.impact}
                  onChange={(e) => updateProblem(idx, { impact: e.target.value })}
                />
              </div>

              <div>
                <FieldLabel>Desired Outcome</FieldLabel>
                <input
                  type="text"
                  className={inputBaseClass}
                  placeholder="Ideal resolution"
                  value={problem.desired_outcome}
                  onChange={(e) => updateProblem(idx, { desired_outcome: e.target.value })}
                />
              </div>

              <div>
                <FieldLabel>Existing Workaround</FieldLabel>
                <input
                  type="text"
                  className={inputBaseClass}
                  placeholder="Current manual workaround"
                  value={problem.existing_workaround}
                  onChange={(e) =>
                    updateProblem(idx, { existing_workaround: e.target.value })
                  }
                />
              </div>

              <div className="sm:col-span-2">
                <FieldLabel>Surveyor Notes</FieldLabel>
                <textarea
                  rows={2}
                  className={textareaBaseClass}
                  placeholder="Field observations, urgency cues..."
                  value={problem.surveyor_notes}
                  onChange={(e) => updateProblem(idx, { surveyor_notes: e.target.value })}
                />
              </div>
            </div>
          </Card>
        ))
      )}

      {problems.length > 0 && (
        <Button type="button" variant="secondary" className="w-full" onClick={addProblem}>
          <Plus className="h-4 w-4" />
          Add Another Problem
        </Button>
      )}
    </div>
  );
}
