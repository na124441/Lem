import {
  Card,
  FieldLabel,
  MultiChipSelect,
  ToggleGroup,
  inputBaseClass,
} from '@/components/ui/Primitives';
import {
  TECHNOLOGY_TAGS,
  YES_NO_UNKNOWN,
  type TechnologyData,
  type YesNoUnknown,
} from '@/types/lem';

interface TechQuestion {
  key: keyof TechnologyData;
  toolsKey: keyof TechnologyData;
  label: string;
  placeholder: string;
}

const TECH_QUESTIONS: TechQuestion[] = [
  {
    key: 'usesBusinessSoftware',
    toolsKey: 'usesBusinessSoftwareTools',
    label: 'Do they use business software?',
    placeholder: 'Which software? (e.g. Tally Prime, Marg ERP, Zoho)',
  },
  {
    key: 'maintainsExcel',
    toolsKey: 'maintainsExcelTools',
    label: 'Do they maintain Excel / spreadsheet records?',
    placeholder: 'What is tracked in Excel / Sheets?',
  },
  {
    key: 'hasWebsite',
    toolsKey: 'hasWebsiteTools',
    label: 'Do they have a website?',
    placeholder: 'Website type or platform (e.g. WordPress, Shopify)',
  },
  {
    key: 'usesCloud',
    toolsKey: 'usesCloudTools',
    label: 'Do they use cloud services?',
    placeholder: 'Which cloud tools? (e.g. Google Drive, AWS, Dropbox)',
  },
  {
    key: 'hasAutomatedWorkflows',
    toolsKey: 'hasAutomatedWorkflowsTools',
    label: 'Do they have automated workflows?',
    placeholder: 'Which workflows are automated?',
  },
  {
    key: 'hasInternalIT',
    toolsKey: 'hasInternalITTools',
    label: 'Do they have an internal IT team?',
    placeholder: 'Team size / role',
  },
  {
    key: 'outsourcedTech',
    toolsKey: 'outsourcedTechTools',
    label: 'Have they outsourced technical work?',
    placeholder: 'What was outsourced and to whom?',
  },
];

export function StepTechnology({
  value,
  onChange,
}: {
  value: TechnologyData;
  onChange: (next: TechnologyData) => void;
}) {
  return (
    <div className="space-y-4">
      <Card className="space-y-4">
        <div>
          <h2 className="text-base font-semibold">Section C — Technology Infrastructure</h2>
          <p className="text-xs text-slate-400">
            Quick Yes / No / Unknown assessment. Selecting Yes reveals a tool detail field.
          </p>
        </div>

        <div className="space-y-4">
          {TECH_QUESTIONS.map((q) => {
            const answer = value[q.key] as YesNoUnknown;
            const toolsVal = (value[q.toolsKey] as string | undefined) ?? '';
            return (
              <div
                key={q.key}
                className="rounded-lg border border-slate-800/70 bg-slate-900/30 p-3 [.light_&]:border-slate-200 [.light_&]:bg-slate-50"
              >
                <FieldLabel>{q.label}</FieldLabel>
                <ToggleGroup
                  options={YES_NO_UNKNOWN}
                  value={answer}
                  onChange={(val) => onChange({ ...value, [q.key]: val })}
                  columns={3}
                />
                {answer === 'Yes' && (
                  <div className="mt-2.5">
                    <input
                      type="text"
                      className={inputBaseClass}
                      placeholder={q.placeholder}
                      value={toolsVal}
                      onChange={(e) => onChange({ ...value, [q.toolsKey]: e.target.value })}
                    />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </Card>

      <Card>
        <FieldLabel hint="Select all in use">Supported Technology Tags</FieldLabel>
        <MultiChipSelect
          options={TECHNOLOGY_TAGS}
          selected={value.selectedTags}
          onChange={(tags) => onChange({ ...value, selectedTags: tags })}
        />
      </Card>
    </div>
  );
}
