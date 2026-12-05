import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Download, Plus, Search } from 'lucide-react';
import { useLem } from '@/context/LemContext';
import { exportBusinessesToExcel } from '@/services/exportService';
import { formatDateShort } from '@/lib/utils';
import {
  Badge,
  type BadgeVariant,
  Button,
  Card,
  inputBaseClass,
} from '@/components/ui/Primitives';
import { INDUSTRIES, KP2_LOCALITIES, SURVEY_STATUSES } from '@/types/lem';

function getIndustryVariant(industry: string): BadgeVariant {
  if (industry.includes('Healthcare')) return 'mint';
  if (industry.includes('Printing')) return 'lime';
  if (industry.includes('Hospitality')) return 'warning';
  if (industry.includes('IT') || industry.includes('Coaching')) return 'blue';
  return 'teal';
}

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
          <p className="text-xs text-zinc-500 dark:text-[#9ca396]">
            Showing {filtered.length} of {businesses.length} enterprises
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => exportBusinessesToExcel(businesses, surveys, problems, 'csv')}
          >
            <Download className="h-3.5 w-3.5" />
            CSV
          </Button>
          <Button
            variant="mint"
            size="sm"
            onClick={() => exportBusinessesToExcel(businesses, surveys, problems, 'xlsx')}
          >
            <Download className="h-3.5 w-3.5" />
            Excel
          </Button>
          <Button size="sm" variant="accent" onClick={() => navigate('/survey/new')}>
            <Plus className="h-3.5 w-3.5 stroke-[2.5]" />
            Add Business
          </Button>
        </div>
      </div>

      {/* Filters */}
      <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-zinc-400" />
          <input
            type="search"
            className={`${inputBaseClass} pl-10`}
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
          <option value="">All industries</option>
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
          <option value="">All statuses</option>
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
          <option value="">All localities</option>
          {KP2_LOCALITIES.map((l) => (
            <option key={l} value={l}>
              {l}
            </option>
          ))}
        </select>
      </div>

      {filtered.length === 0 ? (
        <Card className="py-12 text-center text-sm text-zinc-500">
          No businesses match your current search or filters.
        </Card>
      ) : (
        <Card className="p-0 overflow-hidden">
          {/* Desktop Table */}
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full border-collapse text-left text-[13px]">
              <thead>
                <tr className="border-b border-black/10 bg-black/[0.03] text-[11px] font-bold uppercase tracking-wider text-zinc-500 dark:border-white/10 dark:bg-white/[0.03] dark:text-[#9ca396]">
                  <th className="px-5 py-3">Business</th>
                  <th className="px-5 py-3">Industry</th>
                  <th className="px-5 py-3">Locality</th>
                  <th className="px-5 py-3">Contact</th>
                  <th className="px-5 py-3 text-right">Problems</th>
                  <th className="px-5 py-3">Last Survey</th>
                  <th className="px-5 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/6 dark:divide-white/8">
                {filtered.map(({ business, latestStatus, lastSurveyDate, problemCount }) => (
                  <tr
                    key={business.id}
                    onClick={() => navigate(`/businesses/${business.id}`)}
                    className="cursor-pointer transition-colors hover:bg-[#CCF033]/10"
                  >
                    <td className="px-5 py-3.5">
                      <div className="font-bold">{business.business_name}</div>
                      <div className="text-[11px] font-semibold text-[#CBE6D4]">
                        {business.business_code}
                      </div>
                    </td>
                    <td className="px-5 py-3.5">
                      <Badge variant={getIndustryVariant(business.industry)}>
                        {business.industry}
                      </Badge>
                    </td>
                    <td className="px-5 py-3.5 text-zinc-500 dark:text-[#9ca396]">
                      {business.locality}
                    </td>
                    <td className="px-5 py-3.5 tabular-nums text-zinc-500 dark:text-[#9ca396]">
                      {business.contact_number}
                    </td>
                    <td className="px-5 py-3.5 text-right tabular-nums font-bold">
                      {problemCount}
                    </td>
                    <td className="px-5 py-3.5 tabular-nums text-zinc-500 dark:text-[#9ca396]">
                      {formatDateShort(lastSurveyDate)}
                    </td>
                    <td className="px-5 py-3.5">
                      <Badge
                        variant={
                          latestStatus === 'Completed'
                            ? 'mint'
                            : latestStatus === 'Follow-up Required'
                              ? 'warning'
                              : 'neutral'
                        }
                      >
                        {latestStatus}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile List */}
          <div className="divide-y divide-black/6 md:hidden dark:divide-white/8">
            {filtered.map(({ business, latestStatus, lastSurveyDate, problemCount }) => (
              <div
                key={business.id}
                onClick={() => navigate(`/businesses/${business.id}`)}
                className="cursor-pointer px-4 py-3.5 active:bg-white/5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="truncate text-sm font-bold">
                      {business.business_name}
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-1.5">
                      <Badge variant={getIndustryVariant(business.industry)}>
                        {business.industry}
                      </Badge>
                      <span className="text-xs text-zinc-500 dark:text-[#9ca396]">
                        {business.locality}
                      </span>
                    </div>
                  </div>
                  <Badge
                    variant={
                      latestStatus === 'Completed'
                        ? 'mint'
                        : latestStatus === 'Follow-up Required'
                          ? 'warning'
                          : 'neutral'
                    }
                  >
                    {latestStatus}
                  </Badge>
                </div>
                <div className="mt-2 flex items-center justify-between text-xs text-zinc-500 dark:text-[#9ca396]">
                  <span className="tabular-nums">{business.contact_number}</span>
                  <span className="tabular-nums">
                    {problemCount} problem{problemCount === 1 ? '' : 's'} ·{' '}
                    {formatDateShort(lastSurveyDate)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}
