import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Search } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import {
  fetchMyBookmarks,
  fetchPublishedGigs,
  toggleGigBookmark,
} from '@/services/marketplaceService';
import {
  MARKETPLACE_CATEGORIES,
  WORK_MODES,
  type GigSearchFilters,
  type MarketplaceGig,
} from '@/types/marketplace';
import { INDUSTRIES } from '@/types/lem';
import { Button, Card, inputBaseClass } from '@/components/ui/Primitives';
import { GigCard } from '@/components/marketplace/GigCard';

export function GigsPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { profile } = useAuth();

  const [keyword, setKeyword] = useState(searchParams.get('q') ?? '');
  const [domain, setDomain] = useState(searchParams.get('domain') ?? '');
  const [industry, setIndustry] = useState('');
  const [skill, setSkill] = useState(searchParams.get('skill') ?? '');
  const [location, setLocation] = useState(searchParams.get('location') ?? '');
  const [complexity, setComplexity] = useState('');
  const [workMode, setWorkMode] = useState('');
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [sortBy, setSortBy] = useState<GigSearchFilters['sortBy']>('newest');

  const [gigs, setGigs] = useState<MarketplaceGig[]>([]);
  const [loading, setLoading] = useState(true);
  const [bookmarkedIds, setBookmarkedIds] = useState<Set<string>>(new Set());

  const filters: GigSearchFilters = useMemo(
    () => ({
      keyword,
      domain,
      industry,
      skill,
      location,
      complexity,
      workMode,
      verifiedOnly,
      sortBy,
    }),
    [keyword, domain, industry, skill, location, complexity, workMode, verifiedOnly, sortBy]
  );

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetchPublishedGigs(filters).then((res) => {
      if (active) {
        setGigs(res);
        setLoading(false);
      }
    });
    return () => {
      active = false;
    };
  }, [filters]);

  useEffect(() => {
    if (profile?.role === 'engineer') {
      fetchMyBookmarks(profile.id).then((marks) =>
        setBookmarkedIds(new Set(marks.map((m) => m.id)))
      );
    }
  }, [profile]);

  const handleBookmark = async (gigId: string) => {
    if (!profile) {
      navigate('/login');
      return;
    }
    const added = await toggleGigBookmark(profile.id, gigId);
    setBookmarkedIds((prev) => {
      const next = new Set(prev);
      if (added) next.add(gigId);
      else next.delete(gigId);
      return next;
    });
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Explore Engineering Gigs</h1>
          <p className="text-xs text-zinc-500 dark:text-[#9ca396]">
            {gigs.length} published opportunity{gigs.length === 1 ? '' : 'ies'} across
            Greater Noida & Noida
          </p>
        </div>

        <select
          className={`${inputBaseClass} w-auto`}
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as GigSearchFilters['sortBy'])}
        >
          <option value="newest">Newest first</option>
          <option value="budget_desc">Highest budget</option>
        </select>
      </div>

      {/* Filters */}
      <Card className="space-y-3">
        <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-zinc-400" />
            <input
              type="search"
              className={`${inputBaseClass} pl-10`}
              placeholder="Keyword..."
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
            />
          </div>

          <input
            type="text"
            className={inputBaseClass}
            placeholder="Required skill (Python, React...)"
            value={skill}
            onChange={(e) => setSkill(e.target.value)}
          />

          <input
            type="text"
            className={inputBaseClass}
            placeholder="Location (KP2, Noida...)"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
          />

          <select
            className={inputBaseClass}
            value={domain}
            onChange={(e) => setDomain(e.target.value)}
          >
            <option value="">All technical domains</option>
            {MARKETPLACE_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <select
            className={inputBaseClass}
            value={industry}
            onChange={(e) => setIndustry(e.target.value)}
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
            value={complexity}
            onChange={(e) => setComplexity(e.target.value)}
          >
            <option value="">Any complexity</option>
            <option value="Low">Low</option>
            <option value="Medium">Medium</option>
            <option value="High">High</option>
          </select>

          <select
            className={inputBaseClass}
            value={workMode}
            onChange={(e) => setWorkMode(e.target.value)}
          >
            <option value="">All work modes</option>
            {WORK_MODES.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>

          <label className="flex min-h-[44px] cursor-pointer items-center gap-2 rounded-2xl border border-black/10 px-3.5 text-xs font-bold dark:border-white/12">
            <input
              type="checkbox"
              checked={verifiedOnly}
              onChange={(e) => setVerifiedOnly(e.target.checked)}
              className="h-4 w-4 rounded accent-[#CCF033]"
            />
            Verified businesses only
          </label>
        </div>
      </Card>

      {loading ? (
        <Card className="py-12 text-center text-sm text-zinc-500">
          Querying published gigs...
        </Card>
      ) : gigs.length === 0 ? (
        <Card className="py-14 text-center space-y-3">
          <p className="text-sm font-bold">No matching gigs published yet</p>
          <p className="mx-auto max-w-md text-xs text-zinc-500 dark:text-[#9ca396]">
            Try clearing filters, or check back after field-assessed BTNA problems are
            approved for marketplace publication.
          </p>
          <div className="flex justify-center gap-2 pt-1">
            <Button
              size="sm"
              variant="secondary"
              onClick={() => {
                setKeyword('');
                setDomain('');
                setIndustry('');
                setSkill('');
                setLocation('');
                setComplexity('');
                setWorkMode('');
                setVerifiedOnly(false);
              }}
            >
              Reset filters
            </Button>
          </div>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {gigs.map((g) => (
            <GigCard
              key={g.id}
              gig={g}
              isBookmarked={bookmarkedIds.has(g.id)}
              onToggleBookmark={profile?.role === 'engineer' ? handleBookmark : undefined}
            />
          ))}
        </div>
      )}
    </div>
  );
}
