import { useState } from 'react';
import { Plus } from 'lucide-react';
import {
  Button,
  Card,
  FieldLabel,
  MultiChipSelect,
  inputBaseClass,
  textareaBaseClass,
} from '@/components/ui/Primitives';
import type { OperationsData } from '@/types/lem';

const COMMON_DAILY_OPS = [
  'Counter Billing',
  'Inventory / Stock Check',
  'Order Intake (Phone/WhatsApp)',
  'Supplier Restocking',
  'Customer Support',
  'Scheduling / Bookings',
  'Accounting & GST',
  'Delivery / Dispatch',
] as const;

const COMMON_MANUAL_TASKS = [
  'Manual Data Entry',
  'Paper Register Logging',
  'WhatsApp Order Sorting',
  'Excel Reconciliation',
  'Manual Invoicing',
  'Payment Follow-ups',
  'Stock Counting',
] as const;

export function StepOperations({
  value,
  onChange,
}: {
  value: OperationsData;
  onChange: (next: OperationsData) => void;
}) {
  const [customOp, setCustomOp] = useState('');
  const [customManual, setCustomManual] = useState('');

  const addCustomOp = () => {
    const trimmed = customOp.trim();
    if (!trimmed) return;
    if (!value.dailyOperations.includes(trimmed)) {
      onChange({ ...value, dailyOperations: [...value.dailyOperations, trimmed] });
    }
    setCustomOp('');
  };

  const addCustomManual = () => {
    const trimmed = customManual.trim();
    if (!trimmed) return;
    if (!value.repetitiveManualActivities.includes(trimmed)) {
      onChange({
        ...value,
        repetitiveManualActivities: [...value.repetitiveManualActivities, trimmed],
      });
    }
    setCustomManual('');
  };

  return (
    <Card className="space-y-5">
      <div className="border-b border-zinc-100 pb-3 dark:border-zinc-800">
        <h2 className="text-base font-semibold text-zinc-950 dark:text-zinc-50">
          Section B — Business Operations
        </h2>
        <p className="text-xs text-zinc-500 dark:text-zinc-400">
          Daily workflows, staffing, and repetitive manual bottlenecks.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <FieldLabel>Primary Products or Services</FieldLabel>
          <input
            type="text"
            className={inputBaseClass}
            placeholder="What does this business sell or deliver?"
            value={value.primaryProducts}
            onChange={(e) => onChange({ ...value, primaryProducts: e.target.value })}
          />
        </div>

        <div>
          <FieldLabel hint="Headcount">Number of Employees</FieldLabel>
          <input
            type="number"
            inputMode="numeric"
            min={0}
            className={inputBaseClass}
            placeholder="e.g. 5"
            value={value.employeeCount ?? ''}
            onChange={(e) =>
              onChange({
                ...value,
                employeeCount: e.target.value === '' ? null : Number(e.target.value),
              })
            }
          />
        </div>

        <div>
          <FieldLabel>Most Time-Consuming Activity</FieldLabel>
          <input
            type="text"
            className={inputBaseClass}
            placeholder="e.g. Reconciling daily bills"
            value={value.mostTimeConsuming}
            onChange={(e) => onChange({ ...value, mostTimeConsuming: e.target.value })}
          />
        </div>
      </div>

      <div className="border-t border-zinc-100 pt-4 dark:border-zinc-800">
        <FieldLabel>Major Daily Business Operations</FieldLabel>
        <MultiChipSelect
          options={COMMON_DAILY_OPS}
          selected={value.dailyOperations as (typeof COMMON_DAILY_OPS)[number][]}
          onChange={(next) => {
            const customOnes = value.dailyOperations.filter(
              (x) => !(COMMON_DAILY_OPS as readonly string[]).includes(x)
            );
            onChange({ ...value, dailyOperations: [...next, ...customOnes] });
          }}
        />
        <div className="mt-2.5 flex gap-2">
          <input
            type="text"
            className={inputBaseClass}
            placeholder="Add custom operation..."
            value={customOp}
            onChange={(e) => setCustomOp(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addCustomOp())}
          />
          <Button type="button" variant="secondary" onClick={addCustomOp}>
            <Plus className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <div className="border-t border-zinc-100 pt-4 dark:border-zinc-800">
        <FieldLabel>Repetitive Manual Activities</FieldLabel>
        <MultiChipSelect
          options={COMMON_MANUAL_TASKS}
          selected={
            value.repetitiveManualActivities as (typeof COMMON_MANUAL_TASKS)[number][]
          }
          onChange={(next) => {
            const customOnes = value.repetitiveManualActivities.filter(
              (x) => !(COMMON_MANUAL_TASKS as readonly string[]).includes(x)
            );
            onChange({ ...value, repetitiveManualActivities: [...next, ...customOnes] });
          }}
        />
        <div className="mt-2.5 flex gap-2">
          <input
            type="text"
            className={inputBaseClass}
            placeholder="Add custom repetitive task..."
            value={customManual}
            onChange={(e) => setCustomManual(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addCustomManual())}
          />
          <Button type="button" variant="secondary" onClick={addCustomManual}>
            <Plus className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <div className="grid gap-4 border-t border-zinc-100 pt-4 sm:grid-cols-2 dark:border-zinc-800">
        <div>
          <FieldLabel>Supplier, Distributor & Client Relationships</FieldLabel>
          <textarea
            rows={2}
            className={textareaBaseClass}
            placeholder="Key vendors, distributors, B2B clients..."
            value={value.externalRelationships}
            onChange={(e) => onChange({ ...value, externalRelationships: e.target.value })}
          />
        </div>

        <div>
          <FieldLabel>Most Difficult Operations to Manage</FieldLabel>
          <textarea
            rows={2}
            className={textareaBaseClass}
            placeholder="What breaks down most often?"
            value={value.mostDifficultOperations}
            onChange={(e) =>
              onChange({ ...value, mostDifficultOperations: e.target.value })
            }
          />
        </div>
      </div>

      <div>
        <FieldLabel>Additional Operational Notes</FieldLabel>
        <textarea
          rows={2}
          className={textareaBaseClass}
          placeholder="Peak hours, seasonal spikes, or observations..."
          value={value.additionalNotes}
          onChange={(e) => onChange({ ...value, additionalNotes: e.target.value })}
        />
      </div>
    </Card>
  );
}
