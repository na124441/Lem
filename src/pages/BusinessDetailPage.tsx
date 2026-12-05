import { useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ClipboardPlus,
  Globe,
  MapPin,
  Phone,
  User,
} from 'lucide-react';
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
      <Card className="py-10 text-center">
        <p className="text-sm text-slate-400">Business not found.</p>
        <Button className="mt-4" variant="secondary" onClick={() => navigate('/businesses')}>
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
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="sm" onClick={() => navigate('/businesses')}>
            <ArrowLeft className="h-4 w-4" />
            Back
          </Button>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-bold">{business.business_name}</h1>
              <Badge variant="indigo">{business.business_code}</Badge>
            </div>
            <p className="text-xs text-slate-400">
              {business.industry} • {business.business_size} Enterprise
            </p>
          </div>
        </div>

        <Button onClick={() => navigate(`/survey/new?businessId=${business.id}`)}>
          <ClipboardPlus className="h-4 w-4" />
          New Survey for Business
        </Button>
      </div>

      {/* Business Overview */}
      <Card className="grid gap-3 text-sm sm:grid-cols-2">
        <div className="flex items-start gap-2">
          <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
          <div>
            <div className="font-medium">{business.locality}</div>
            <div className="text-xs text-slate-400">{business.address}</div>
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center gap-2">
            <Phone className="h-4 w-4 text-slate-400" />
            <span>{business.contact_number}</span>
          </div>
          {business.website && (
            <div className="flex items-center gap-2">
              <Globe className="h-4 w-4 text-slate-400" />
              <a
                href={business.website}
                target="_blank"
                rel="noreferrer"
                className="text-indigo-400 hover:underline"
              >
                {business.website}
              </a>
            </div>
          )}
        </div>
      </Card>

      {/* Contacts */}
      <Card className="space-y-2.5">
        <h2 className="text-sm font-semibold">Contacts ({bizContacts.length})</h2>
        {bizContacts.length === 0 ? (
          <p className="text-xs text-slate-400">No contacts recorded.</p>
        ) : (
          <div className="grid gap-2 sm:grid-cols-2">
            {bizContacts.map((c) => (
              <div
                key={c.id}
                className="flex items-center gap-2.5 rounded-lg border border-slate-800/70 bg-slate-900/40 p-2.5 text-xs [.light_&]:border-slate-200 [.light_&]:bg-slate-50"
              >
                <User className="h-4 w-4 text-indigo-400" />
                <div>
                  <div className="font-medium">{c.contact_name}</div>
                  <div className="text-slate-400">
                    {c.role}
                    {c.designation ? ` • ${c.designation}` : ''}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* Problems & Opportunities */}
      <Card className="space-y-3">
        <h2 className="text-sm font-semibold">
          Identified Problems ({bizProblems.length})
        </h2>
        {bizProblems.length === 0 ? (
          <p className="text-xs text-slate-400">No problems recorded yet.</p>
        ) : (
          <div className="space-y-3">
            {bizProblems.map((p) => {
              const fin = financials.find((f) => f.problem_id === p.id);
              const opp = opportunities.find((o) => o.problem_id === p.id);
              return (
                <div
                  key={p.id}
                  className="rounded-lg border border-slate-800/80 bg-slate-900/40 p-3.5 text-sm [.light_&]:border-slate-200 [.light_&]:bg-slate-50"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="font-semibold">
                      {p.problem_code}: {p.title}
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      <Badge
                        variant={
                          p.priority === 'Critical' || p.priority === 'High'
                            ? 'danger'
                            : 'neutral'
                        }
                      >
                        {p.priority}
                      </Badge>
                      {opp?.technical_domain && (
                        <Badge variant="indigo">{opp.technical_domain}</Badge>
                      )}
                      {opp?.is_promoted_gig && <Badge variant="success">Promoted Gig</Badge>}
                    </div>
                  </div>
                  <p className="mt-1.5 text-xs text-slate-300 [.light_&]:text-slate-700">
                    {p.description}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-4 text-xs text-slate-400">
                    <span>Frequency: {p.frequency}</span>
                    <span>
                      Proposed Budget:{' '}
                      {formatCurrencyINR(fin?.proposed_budget, fin?.proposed_budget_basis)}
                    </span>
                    <span>Feasibility: {opp?.feasibility_status ?? 'Not Evaluated'}</span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Card>

      {/* Previous Assessments */}
      <Card className="space-y-3">
        <h2 className="text-sm font-semibold">
          Survey Assessments ({bizSurveys.length})
        </h2>
        {bizSurveys.map((s) => {
          const flw = bizFollowups.find((f) => f.survey_id === s.id);
          return (
            <div
              key={s.id}
              className="rounded-lg border border-slate-800/70 bg-slate-900/40 p-3 text-xs [.light_&]:border-slate-200 [.light_&]:bg-slate-50"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-medium">
                  Survey on {formatDateShort(s.survey_date)} ({s.survey_area || business.locality})
                </span>
                <Badge variant={s.status === 'Completed' ? 'success' : 'warning'}>
                  {s.status}
                </Badge>
              </div>
              {s.notes && <p className="mt-1.5 text-slate-400">{s.notes}</p>}
              {flw && (
                <div className="mt-1.5 text-slate-400">
                  Follow-up: {flw.followup_status}
                  {flw.next_followup_date ? ` (Next: ${flw.next_followup_date})` : ''}
                </div>
              )}
            </div>
          );
        })}
      </Card>
    </div>
  );
}
