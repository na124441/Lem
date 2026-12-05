import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Globe, MapPin, Phone, Plus, User } from 'lucide-react';
import { useLem } from '@/context/LemContext';
import { formatCurrencyINR, formatDateShort } from '@/lib/utils';
import { Badge, Button, Card } from '@/components/ui/Primitives';

export function BusinessDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const {
    businesses,
    contacts,
    surveys,
    problems,
    financials,
    opportunities,
    followups,
  } = useLem();

  const business = businesses.find((b) => b.id === id);

  if (!business) {
    return (
      <Card className="py-12 text-center">
        <p className="text-sm text-zinc-500">Business record not found.</p>
        <Button
          className="mt-4"
          variant="secondary"
          onClick={() => navigate('/businesses')}
        >
          Back to Directory
        </Button>
      </Card>
    );
  }

  const bizContacts = contacts.filter((c) => c.business_id === business.id);
  const bizSurveys = surveys.filter((s) => s.business_id === business.id);
  const bizProblems = problems.filter((p) => p.business_id === business.id);
  const bizFollowups = followups.filter((f) => f.business_id === business.id);

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-2.5">
          <Button variant="ghost" size="sm" onClick={() => navigate('/businesses')}>
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-semibold tracking-tight text-zinc-950 dark:text-zinc-50">
                {business.business_name}
              </h1>
              <span className="font-mono text-xs text-zinc-400">
                {business.business_code}
              </span>
            </div>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              {business.industry} · {business.business_size} enterprise
            </p>
          </div>
        </div>

        <Button
          variant="accent"
          size="sm"
          onClick={() => navigate(`/survey/new?businessId=${business.id}`)}
        >
          <Plus className="h-4 w-4" />
          New Survey for Business
        </Button>
      </div>

      {/* Overview */}
      <Card className="grid gap-4 text-[13px] sm:grid-cols-2">
        <div className="flex items-start gap-2.5">
          <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-zinc-400" />
          <div>
            <div className="font-medium text-zinc-900 dark:text-zinc-100">
              {business.locality}
            </div>
            <div className="text-zinc-500 dark:text-zinc-400">{business.address}</div>
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center gap-2 tabular-nums">
            <Phone className="h-4 w-4 text-zinc-400" />
            <span>{business.contact_number}</span>
          </div>
          {business.website && (
            <div className="flex items-center gap-2">
              <Globe className="h-4 w-4 text-zinc-400" />
              <a
                href={business.website}
                target="_blank"
                rel="noreferrer"
                className="text-blue-600 hover:underline dark:text-blue-400"
              >
                {business.website}
              </a>
            </div>
          )}
        </div>
      </Card>

      {/* Contacts */}
      <section className="overflow-hidden rounded-lg border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900/80">
        <div className="border-b border-zinc-200 px-4 py-2.5 text-[13px] font-semibold dark:border-zinc-800">
          Contacts ({bizContacts.length})
        </div>
        {bizContacts.length === 0 ? (
          <p className="px-4 py-4 text-xs text-zinc-500">No contacts recorded.</p>
        ) : (
          <div className="divide-y divide-zinc-200 dark:divide-zinc-800">
            {bizContacts.map((c) => (
              <div key={c.id} className="flex items-center gap-3 px-4 py-3 text-[13px]">
                <User className="h-4 w-4 text-zinc-400" />
                <div>
                  <span className="font-medium text-zinc-900 dark:text-zinc-100">
                    {c.contact_name}
                  </span>
                  <span className="ml-2 text-xs text-zinc-500 dark:text-zinc-400">
                    {c.role}
                    {c.designation ? ` · ${c.designation}` : ''}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Problems */}
      <section className="overflow-hidden rounded-lg border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900/80">
        <div className="border-b border-zinc-200 px-4 py-2.5 text-[13px] font-semibold dark:border-zinc-800">
          Identified Problems ({bizProblems.length})
        </div>
        {bizProblems.length === 0 ? (
          <p className="px-4 py-4 text-xs text-zinc-500">No problems recorded yet.</p>
        ) : (
          <div className="divide-y divide-zinc-200 dark:divide-zinc-800">
            {bizProblems.map((p) => {
              const fin = financials.find((f) => f.problem_id === p.id);
              const opp = opportunities.find((o) => o.problem_id === p.id);
              return (
                <div key={p.id} className="space-y-2 px-4 py-3.5 text-[13px]">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs text-zinc-400">
                        {p.problem_code}
                      </span>
                      <span className="font-semibold text-zinc-900 dark:text-zinc-100">
                        {p.title}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      <Badge
                        variant={
                          p.priority === 'Critical'
                            ? 'rose'
                            : p.priority === 'High'
                              ? 'amber'
                              : p.priority === 'Medium'
                                ? 'blue'
                                : 'emerald'
                        }
                      >
                        {p.priority}
                      </Badge>
                      {opp?.technical_domain && (
                        <Badge variant="violet">{opp.technical_domain}</Badge>
                      )}
                      {opp?.is_promoted_gig && <Badge variant="emerald">Promoted Gig</Badge>}
                    </div>
                  </div>
                  <p className="text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
                    {p.description}
                  </p>
                  <div className="flex flex-wrap gap-4 text-xs text-zinc-500 dark:text-zinc-400">
                    <span>Frequency: {p.frequency}</span>
                    <span className="tabular-nums">
                      Budget:{' '}
                      {formatCurrencyINR(fin?.proposed_budget, fin?.proposed_budget_basis)}
                    </span>
                    <span>Feasibility: {opp?.feasibility_status ?? 'Not Evaluated'}</span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Assessments */}
      <section className="overflow-hidden rounded-lg border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900/80">
        <div className="border-b border-zinc-200 px-4 py-2.5 text-[13px] font-semibold dark:border-zinc-800">
          Survey Assessments ({bizSurveys.length})
        </div>
        <div className="divide-y divide-zinc-200 dark:divide-zinc-800">
          {bizSurveys.map((s) => {
            const flw = bizFollowups.find((f) => f.survey_id === s.id);
            return (
              <div key={s.id} className="space-y-1 px-4 py-3 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-medium text-zinc-900 dark:text-zinc-100">
                    {formatDateShort(s.survey_date)} · {s.survey_area || business.locality}
                  </span>
                  <Badge variant={s.status === 'Completed' ? 'success' : 'warning'}>
                    {s.status}
                  </Badge>
                </div>
                {s.notes && (
                  <p className="text-zinc-600 dark:text-zinc-400">{s.notes}</p>
                )}
                {flw && (
                  <div className="text-zinc-500 dark:text-zinc-400">
                    Follow-up: {flw.followup_status}
                    {flw.next_followup_date ? ` · Next: ${flw.next_followup_date}` : ''}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
