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
  inputBaseClass,
} from '@/components/ui/Primitives';
import { INDUSTRIES, KP2_LOCALITIES, SURVEY_STATUSES } from '@/types/lem';

function getIndustryVariant(industry: string): BadgeVariant {
  if (industry.includes('Healthcare')) return 'emerald';
  if (industry.includes('Printing')) return 'violet';
  if (industry.includes('Hospitality')) return 'amber';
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
          <h1 className="text-xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
            Business Directory
          </h1>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            Showing {filtered.length} of {businesses.length} enterprises
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => exportBusinessesToExcel(businesses, surveys, problems, 'csv')}
          >
            <Download className="h-3.5 w-3.5 text-teal-600" />
            CSV
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => exportBusinessesToExcel(businesses, surveys, problems, 'xlsx')}
          >
            <Download className="h-3.5 w-3.5 text-emerald-600" />
            Excel
          </Button>
          <Button size="sm" variant="accent" onClick={() => navigate('/survey/new')}>
            <Plus className="h-3.5 w-3.5" />
            Add Business
          </Button>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-zinc-400" />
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
        <div className="rounded-xl border border-stone-200 bg-white py-12 text-center text-sm text-zinc-500 dark:border-zinc-800 dark:bg-zinc-900/90">
          No businesses match your current search or filters.
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-stone-200/90 bg-white shadow-[0_1px_3px_rgba(24,24,27,0.04)] dark:border-zinc-800 dark:bg-zinc-900/90">
          {/* Desktop Table */}
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full border-collapse text-left text-[13px]">
              <thead>
                <tr className="border-b border-stone-200 bg-stone-50/90 text-[11px] font-bold uppercase tracking-wider text-zinc-500 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400">
                  <th className="px-4 py-3">Business</th>
                  <th className="px-4 py-3">Industry</th>
                  <th className="px-4 py-3">Locality</th>
                  <th className="px-4 py-3">Contact</th>
                  <th className="px-4 py-3 text-right">Problems</th>
                  <th className="px-4 py-3">Last Survey</th>
                  <th className="px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100 dark:divide-zinc-800">
                {filtered.map(({ business, latestStatus, lastSurveyDate, problemCount }) => (
                  <tr
                    key={business.id}
                    onClick={() => navigate(`/businesses/${business.id}`)}
                    className="cursor-pointer transition-colors hover:bg-blue-50/40 dark:hover:bg-zinc-800/40"
                  >
                    <td className="px-4 py-3">
                      <div className="font-semibold text-zinc-900 dark:text-zinc-100">
                        {business.business_name}
                      </div>
                      <div className="text-[11px] font-medium text-blue-600 dark:text-blue-400">
                        {business.business_code}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant={getIndustryVariant(business.industry)} dot={false}>
                        {business.industry}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-zinc-600 dark:text-zinc-300">
                      {business.locality}
                    </td>
                    <td className="px-4 py-3 tabular-nums text-zinc-600 dark:text-zinc-300">
                      {business.contact_number}
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums font-bold text-zinc-900 dark:text-zinc-100">
                      {problemCount}
                    </td>
                    <td className="px-4 py-3 tabular-nums text-zinc-500 dark:text-zinc-400">
                      {formatDateShort(lastSurveyDate)}
                    </td>
                    <td className="px-4 py-3">
                      <Badge
                        variant={
                          latestStatus === 'Completed'
                            ? 'emerald'
                            : latestStatus === 'Follow-up Required'
                              ? 'amber'
                              : 'blue'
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
          <div className="divide-y divide-stone-100 md:hidden dark:divide-zinc-800">
            {filtered.map(({ business, latestStatus, lastSurveyDate, problemCount }) => (
              <div
                key={business.id}
                onClick={() => navigate(`/businesses/${business.id}`)}
                className="cursor-pointer px-4 py-3.5 active:bg-stone-50 dark:active:bg-zinc-800/40"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="truncate text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                      {business.business_name}
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-1.5">
                      <Badge variant={getIndustryVariant(business.industry)} dot={false}>
                        {business.industry}
                      </Badge>
                      <span className="text-xs text-zinc-500">{business.locality}</span>
                    </div>
                  </div>
                  <Badge
                    variant={
                      latestStatus === 'Completed'
                        ? 'emerald'
                        : latestStatus === 'Follow-up Required'
                          ? 'amber'
                          : 'blue'
                    }
                  >
                    {latestStatus}
                  </Badge>
                </div>
                <div className="mt-2 flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400">
                  <span className="tabular-nums">{business.contact_number}</span>
                  <span className="tabular-nums">
                    {problemCount} problem{problemCount === 1 ? '' : 's'} ·{' '}
                    {formatDateShort(lastSurveyDate)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
