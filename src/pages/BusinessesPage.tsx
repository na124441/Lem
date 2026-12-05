import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Building2,
  ClipboardPlus,
  Download,
  Phone,
  Search,
} from 'lucide-react';
import { useLem } from '@/context/LemContext';
import { exportBusinessesToExcel } from '@/services/exportService';
import { formatDateShort } from '@/lib/utils';
import { Badge, Button, Card, inputBaseClass } from '@/components/ui/Primitives';
import { INDUSTRIES, KP2_LOCALITIES, SURVEY_STATUSES } from '@/types/lem';

export function BusinessesPage() {
  const navigate = useNavigate();
  const { businesses, surveys, problems } = useLem();

  const [query, setQuery] = useState('');
  const [industryFilter, setIndustryFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [localityFilter, setLocalityFilter] = useState('');

  const enriched = useMemo(() => {
    return businesses.map((b) => {
      const bSurveys = [...surveys.filter((s) => s.business_id === b.id)].sort(
        (a, c) => new Date(c.survey_date).getTime() - new Date(a.survey_date).getTime()
      );
      const latest = bSurveys[0];
      const bProblems = problems.filter((p) => p.business_id === b.id);
      return {
        business: b,
        latestStatus: latest?.status ?? 'In Progress',
        lastSurveyDate: latest?.survey_date ?? b.created_at,
        problemCount: bProblems.length,
        surveyCount: bSurveys.length,
      };
    });
  }, [businesses, surveys, problems]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return enriched.filter((row) => {
      if (
        q &&
        !row.business.business_name.toLowerCase().includes(q) &&
        !row.business.business_code.toLowerCase().includes(q) &&
        !row.business.contact_number.includes(q)
      ) {
        return false;
      }
      if (industryFilter && row.business.industry !== industryFilter) return false;
      if (statusFilter && row.latestStatus !== statusFilter) return false;
      if (localityFilter && row.business.locality !== localityFilter) return false;
      return true;
    });
  }, [enriched, query, industryFilter, statusFilter, localityFilter]);

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight">Business Directory</h1>
          <p className="text-xs text-slate-400">
            {filtered.length} of {businesses.length} enterprises
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => exportBusinessesToExcel(businesses, surveys, problems, 'csv')}
          >
            <Download className="h-4 w-4" />
            CSV
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => exportBusinessesToExcel(businesses, surveys, problems, 'xlsx')}
          >
            <Download className="h-4 w-4" />
            Excel
          </Button>
          <Button size="sm" onClick={() => navigate('/survey/new')}>
            <ClipboardPlus className="h-4 w-4" />
            New Business
          </Button>
        </div>
      </div>

      {/* Search & Filters */}
      <Card className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-3.5 h-4 w-4 text-slate-400" />
          <input
            type="search"
            className={`${inputBaseClass} pl-9`}
            placeholder="Search name, ID, phone..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>

        <select
          className={inputBaseClass}
          value={industryFilter}
          onChange={(e) => setIndustryFilter(e.target.value)}
        >
          <option value="">All Industries</option>
          {INDUSTRIES.map((i) => (
            <option key={i} value={i}>
              {i}
            </option>
          ))}
        </select>

        <select
          className={inputBaseClass}
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="">All Survey Statuses</option>
          {SURVEY_STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>

        <select
          className={inputBaseClass}
          value={localityFilter}
          onChange={(e) => setLocalityFilter(e.target.value)}
        >
          <option value="">All Localities</option>
          {KP2_LOCALITIES.map((l) => (
            <option key={l} value={l}>
              {l}
            </option>
          ))}
        </select>
      </Card>

      {/* Directory List */}
      {filtered.length === 0 ? (
        <Card className="py-10 text-center text-sm text-slate-400">
          No businesses match your current search or filters.
        </Card>
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {filtered.map(({ business, latestStatus, lastSurveyDate, problemCount }) => (
            <Card
              key={business.id}
              onClick={() => navigate(`/businesses/${business.id}`)}
              className="flex flex-col justify-between gap-3"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <Building2 className="h-4 w-4 shrink-0 text-indigo-400" />
                    <h3 className="truncate text-sm font-semibold">
                      {business.business_name}
                    </h3>
                  </div>
                  <div className="mt-1 text-xs text-slate-400">
                    {business.industry} • {business.locality}
                  </div>
                </div>
                <Badge
                  variant={
                    latestStatus === 'Completed'
                      ? 'success'
                      : latestStatus === 'Follow-up Required'
                        ? 'warning'
                        : 'neutral'
                  }
                >
                  {latestStatus}
                </Badge>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-800/70 pt-2.5 text-xs text-slate-400 [.light_&]:border-slate-200">
                <span className="inline-flex items-center gap-1">
                  <Phone className="h-3.5 w-3.5" />
                  {business.contact_number}
                </span>
                <span>
                  <strong className="text-slate-200 [.light_&]:text-slate-800">
                    {problemCount}
                  </strong>{' '}
                  problem{problemCount === 1 ? '' : 's'} • {formatDateShort(lastSurveyDate)}
                </span>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
