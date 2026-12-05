import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  MapPin,
  Search,
  ShieldCheck,
  Wrench,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import {
  fetchMyBookmarks,
  fetchPublishedGigs,
  toggleGigBookmark,
} from '@/services/marketplaceService';
import {
  MARKETPLACE_CATEGORIES,
  type MarketplaceGig,
} from '@/types/marketplace';
import { Button, Card, inputBaseClass } from '@/components/ui/Primitives';
import { GigCard } from '@/components/marketplace/GigCard';

export function HomePage() {
  const navigate = useNavigate();
  const { profile } = useAuth();

  const [featuredGigs, setFeaturedGigs] = useState<MarketplaceGig[]>([]);
  const [bookmarkedIds, setBookmarkedIds] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);

  const [keyword, setKeyword] = useState('');
  const [tech, setTech] = useState('');
  const [location, setLocation] = useState('');

  useEffect(() => {
    let active = true;
    async function load() {
      const gigs = await fetchPublishedGigs();
      if (active) {
        setFeaturedGigs(gigs.slice(0, 6));
        setLoading(false);
      }
      if (profile?.role === 'engineer') {
        const marks = await fetchMyBookmarks(profile.id);
        if (active) setBookmarkedIds(new Set(marks.map((m) => m.id)));
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [profile]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (keyword.trim()) params.set('q', keyword.trim());
    if (tech.trim()) params.set('skill', tech.trim());
    if (location.trim()) params.set('location', location.trim());
    navigate(`/gigs?${params.toString()}`);
  };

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
    <div className="space-y-12 pb-8">
      {/* Hero */}
      <section className="grid gap-6 lg:grid-cols-12 lg:items-center">
        <div className="space-y-5 lg:col-span-7">
          <div className="inline-flex items-center gap-2 rounded-full border border-black/10 bg-[#CBE6D4] px-3.5 py-1 text-xs font-bold text-[#111310]">
            <MapPin className="h-3.5 w-3.5" />
            Greater Noida & Noida · Field-Assessed Opportunities
          </div>

          <h1 className="text-3xl font-bold tracking-tight sm:text-5xl sm:leading-[1.12]">
            Real Business Problems. Solved by Local Engineers.
          </h1>

          <p className="max-w-2xl text-sm leading-relaxed text-zinc-600 sm:text-base dark:text-[#9ca396]">
            Discover genuine technical challenges from local businesses. Build practical
            solutions, gain experience, and earn through engineering work.
          </p>

          <div className="flex flex-wrap gap-3">
            <Button size="lg" variant="accent" onClick={() => navigate('/gigs')}>
              Explore Engineering Gigs
              <ArrowRight className="h-4 w-4" />
            </Button>
            <Button
              size="lg"
              variant="secondary"
              onClick={() => navigate('/join?role=business')}
            >
              Post a Business Problem
            </Button>
          </div>
        </div>

        {/* Hero Search Box */}
        <Card tone="white" className="lg:col-span-5 space-y-4">
          <div>
            <h2 className="text-base font-bold text-[#111310]">
              Find Validated Local Gigs
            </h2>
            <p className="text-xs text-zinc-600">
              Every listing originates from a structured Business Technical Needs Assessment
              (BTNA).
            </p>
          </div>

          <form onSubmit={handleSearch} className="space-y-3">
            <div>
              <label className="mb-1 block text-xs font-bold text-zinc-700">
                Problem or Skill
              </label>
              <div className="relative">
                <Search className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-zinc-400" />
                <input
                  type="text"
                  className={`${inputBaseClass} !bg-zinc-50 !text-[#111310] !border-black/10 pl-10`}
                  placeholder="e.g. Inventory, OCR, Automation"
                  value={keyword}
                  onChange={(e) => setKeyword(e.target.value)}
                />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-bold text-zinc-700">
                  Technology
                </label>
                <input
                  type="text"
                  className={`${inputBaseClass} !bg-zinc-50 !text-[#111310] !border-black/10`}
                  placeholder="Python, React, SQL..."
                  value={tech}
                  onChange={(e) => setTech(e.target.value)}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-zinc-700">
                  Location
                </label>
                <input
                  type="text"
                  className={`${inputBaseClass} !bg-zinc-50 !text-[#111310] !border-black/10`}
                  placeholder="KP2, Greater Noida..."
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                />
              </div>
            </div>

            <Button type="submit" variant="primary" className="w-full">
              Search Marketplace
            </Button>
          </form>
        </Card>
      </section>

      {/* Featured Engineering Gigs */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="text-xl font-bold">Featured Engineering Gigs</h2>
            <p className="text-xs text-zinc-500 dark:text-[#9ca396]">
              Sanitized, approved business problems currently open for proposals.
            </p>
          </div>
          <Button size="sm" variant="mint" onClick={() => navigate('/gigs')}>
            View all gigs →
          </Button>
        </div>

        {loading ? (
          <Card className="py-12 text-center text-sm text-zinc-500">
            Loading published gigs...
          </Card>
        ) : featuredGigs.length === 0 ? (
          <Card className="py-12 text-center space-y-3">
            <p className="text-sm font-semibold">
              No gigs have been published to the public marketplace yet.
            </p>
            <p className="mx-auto max-w-md text-xs text-zinc-500 dark:text-[#9ca396]">
              Surveyed business problems are reviewed in the BTNA Studio before publication to
              protect business privacy. Check back soon or publish validated records from the
              Studio.
            </p>
            <div className="flex justify-center gap-2 pt-1">
              <Button size="sm" variant="accent" onClick={() => navigate('/join?role=engineer')}>
                Create Engineer Profile
              </Button>
              <Button size="sm" variant="secondary" onClick={() => navigate('/studio/publish')}>
                Open Publish Queue
              </Button>
            </div>
          </Card>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {featuredGigs.map((gig) => (
              <GigCard
                key={gig.id}
                gig={gig}
                isBookmarked={bookmarkedIds.has(gig.id)}
                onToggleBookmark={profile?.role === 'engineer' ? handleBookmark : undefined}
              />
            ))}
          </div>
        )}
      </section>

      {/* Engineering Categories */}
      <section className="space-y-4">
        <h2 className="text-xl font-bold">Engineering Categories</h2>
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-5">
          {MARKETPLACE_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => navigate(`/gigs?domain=${encodeURIComponent(cat)}`)}
              className="flex items-center gap-2 rounded-2xl border border-black/10 bg-white px-4 py-3 text-left text-xs font-bold transition-colors hover:border-[#CCF033] hover:bg-[#CCF033]/15 dark:border-white/10 dark:bg-[#151713]"
            >
              <Wrench className="h-3.5 w-3.5 shrink-0 text-[#CCF033] [.light_&]:text-blue-600" />
              <span className="truncate">{cat}</span>
            </button>
          ))}
        </div>
      </section>

      {/* How LEM Works */}
      <section className="grid gap-4 md:grid-cols-2">
        <Card tone="mint" className="space-y-3">
          <h3 className="text-lg font-bold text-[#111310]">For Engineers</h3>
          <ol className="space-y-2 text-xs font-semibold text-[#111310]/85">
            <li>1. Discover real problems identified during local visits.</li>
            <li>2. Review technical workflows and constraints.</li>
            <li>3. Submit a structured proposal & timeline.</li>
            <li>4. Get selected by the business owner.</li>
            <li>5. Build, submit milestones, and deliver.</li>
            <li>6. Earn and grow your verified engineering portfolio.</li>
          </ol>
        </Card>

        <Card className="space-y-3">
          <h3 className="text-lg font-bold">For Local Businesses</h3>
          <ol className="space-y-2 text-xs text-zinc-600 dark:text-[#9ca396]">
            <li>1. Identify a technical or operational bottleneck.</li>
            <li>2. Publish a sanitized, structured requirement.</li>
            <li>3. Review proposals from local engineering talent.</li>
            <li>4. Select an engineer and track milestones.</li>
            <li>5. Collaborate securely and receive the working solution.</li>
          </ol>
        </Card>
      </section>

      {/* Trust & Verification */}
      <Card className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#CCF033] text-[#111310]">
            <ShieldCheck className="h-5 w-5" />
          </span>
          <div>
            <h3 className="text-sm font-bold">Privacy-First BTNA Verification</h3>
            <p className="mt-0.5 max-w-2xl text-xs text-zinc-500 dark:text-[#9ca396]">
              Surveyed problems never go public automatically. Every listing is sanitized to
              strip private financial details and phone numbers, and verified business status
              indicates platform ownership confirmation (not legal certification).
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 text-xs font-bold text-[#CBE6D4] [.light_&]:text-emerald-700 shrink-0">
          <CheckCircle2 className="h-4 w-4" />
          Zero listing fees
        </div>
      </Card>
    </div>
  );
}
