import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Code2,
  Layers,
  Lock,
  MapPin,
  Search,
  Sparkles,
  Wrench,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import {
  fetchMyBookmarks,
  fetchPublishedGigs,
  toggleGigBookmark,
} from '@/services/marketplaceService';
import {
  ENGINEERING_DISCIPLINES,
  type MarketplaceGig,
} from '@/types/marketplace';
import { Badge, Button, Card, inputBaseClass } from '@/components/ui/Primitives';
import { GigCard } from '@/components/marketplace/GigCard';

const FAQ_GROUPS = [
  {
    id: 'engineers',
    title: 'For Engineers',
    items: [
      {
        q: 'Do engineers need to pay to browse or apply for gigs?',
        a: 'No. Discovering published gigs, building your portfolio profile, and submitting structured engineering proposals are completely free during the LEM MVP.',
      },
      {
        q: 'What types of problems are listed on LEM?',
        a: 'Every gig comes from real operational bottlenecks discovered on the ground—inventory automation, billing & OCR tools, student/customer portals, workflow integrations, and custom web or mobile apps.',
      },
      {
        q: 'How do I stand out when applying?',
        a: 'Complete your skills, GitHub/portfolio links, and write a clear technical approach explaining how you will solve the specific workflow problem.',
      },
    ],
  },
  {
    id: 'businesses',
    title: 'For Local Businesses',
    items: [
      {
        q: 'How do surveyed businesses claim their profile?',
        a: 'Register as a Business user and search for your business name in the Business Dashboard to request ownership verification. An administrator reviews and approves access.',
      },
      {
        q: 'Are our private survey notes or phone numbers visible publicly?',
        a: 'Never. Surveyed problems go through a sanitization and approval step before publication, stripping private phone numbers, internal notes, and confidential financials.',
      },
    ],
  },
  {
    id: 'projects',
    title: 'Privacy & Execution',
    items: [
      {
        q: 'How are projects managed after an engineer is selected?',
        a: 'Accepting a proposal automatically creates a shared Project Workspace with milestone tracking, deliverable submissions, and direct project messaging.',
      },
      {
        q: 'Which regions does LEM currently cover?',
        a: 'LEM is focused on Greater Noida (Knowledge Park 2 & surrounding sectors) and Noida, Uttar Pradesh, with multi-city architecture ready for expansion.',
      },
    ],
  },
];

export function HomePage() {
  const navigate = useNavigate();
  const { profile } = useAuth();

  const [featuredGigs, setFeaturedGigs] = useState<MarketplaceGig[]>([]);
  const [bookmarkedIds, setBookmarkedIds] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);

  const [keyword, setKeyword] = useState('');
  const [tech, setTech] = useState('');
  const [location, setLocation] = useState('');
  const [howTab, setHowTab] = useState<'engineer' | 'business'>('engineer');
  const [openFaq, setOpenFaq] = useState<string>('engineers-0');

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
    <div className="space-y-20 pb-16 sm:space-y-24">
      {/* 1. SPLIT HERO: Copy + Search Left, Mobile Device Mockup Right */}
      <section className="grid items-center gap-10 pt-4 lg:grid-cols-12">
        <div className="space-y-5 lg:col-span-6">
          <div className="inline-flex items-center gap-2 rounded-full bg-[#CBE6D4] px-3.5 py-1 text-xs font-bold text-[#111310] shadow-xs">
            <MapPin className="h-3.5 w-3.5" />
            Managed Engineering Ecosystem · PIE + SkillGate + ContractFlow
          </div>

          <h1 className="text-3xl font-bold tracking-tight sm:text-5xl sm:leading-[1.1]">
            Bring Your Real-World Problem. LEM Turns It Into a Delivered Engineering Solution.
          </h1>

          <p className="max-w-xl text-sm leading-relaxed text-zinc-600 sm:text-base dark:text-[#9ca396]">
            Say “I have an engineering problem, but I don&apos;t know how to solve it.” LEM
            validates your challenge, converts it into a structured engineering specification,
            qualifies solvers through SkillGate, and oversees ContractFlow &amp; quality
            assurance.
          </p>

          <div className="flex flex-wrap gap-3">
            <Button size="lg" variant="accent" onClick={() => navigate('/submit-problem')}>
              Submit a Problem
              <ArrowRight className="h-4 w-4" />
            </Button>
            <Button size="lg" variant="mint" onClick={() => navigate('/become-solver')}>
              Become a Solver
            </Button>
            <Button size="lg" variant="secondary" onClick={() => navigate('/gigs')}>
              Explore Gigs
            </Button>
          </div>

          {/* Real Search Form */}
          <form
            onSubmit={handleSearch}
            className="grid gap-2 rounded-[24px] border border-black/10 bg-white p-3.5 shadow-sm sm:grid-cols-3 dark:border-white/10 dark:bg-[#151713]"
          >
            <div className="relative sm:col-span-1">
              <Search className="pointer-events-none absolute left-3 top-3.5 h-4 w-4 text-zinc-400" />
              <input
                type="text"
                className={`${inputBaseClass} pl-9`}
                placeholder="Problem or skill"
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
              />
            </div>
            <input
              type="text"
              className={inputBaseClass}
              placeholder="Tech (Python, SQL)"
              value={tech}
              onChange={(e) => setTech(e.target.value)}
            />
            <div className="flex gap-2">
              <input
                type="text"
                className={inputBaseClass}
                placeholder="Location (KP2)"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
              />
              <Button type="submit" variant="accent" className="shrink-0 px-4">
                Go
              </Button>
            </div>
          </form>
        </div>

        {/* Right: Phone Frame Preview with Soft Glows */}
        <div className="relative flex justify-center lg:col-span-6">
          <div className="pointer-events-none absolute -top-8 right-10 h-56 w-56 rounded-full bg-[#CBE6D4]/25 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-8 left-10 h-56 w-56 rounded-full bg-[#CCF033]/20 blur-3xl" />

          <div className="relative w-full max-w-[340px] rounded-[42px] border-[5px] border-zinc-800 bg-[#0D0F0B] p-3 text-[#f5f6f2] shadow-[0_24px_60px_rgba(0,0,0,0.45)] ring-1 ring-white/10">
            <div className="cad-grid-bg rounded-[32px] border border-white/10 bg-[#121410] p-4">
              {/* Status Bar + Dynamic Island */}
              <div className="mb-4 flex items-center justify-between px-1 text-[10px] font-bold text-zinc-400">
                <span>9:41</span>
                <div className="flex h-4 w-20 items-center justify-end rounded-full bg-[#090A08] px-2 ring-1 ring-white/10">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#4ADE80]" />
                </div>
                <span className="text-[#CBE6D4]">5G</span>
              </div>

              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#CCF033]">LEM · KP2 Feed</span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#CBE6D4] px-2.5 py-0.5 text-[10px] font-bold text-[#111310]">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#16A34A]" />
                    Live DB
                  </span>
                </div>

                <div className="rounded-2xl bg-white p-3.5 text-[#111310] shadow-md">
                  <div className="flex items-center justify-between text-[10px] font-bold">
                    <span className="rounded-full bg-[#CCF033] px-2 py-0.5">
                      Field Assessed
                    </span>
                    <span className="text-zinc-500">KP2, Greater Noida</span>
                  </div>
                  <div className="mt-2.5 text-sm font-bold leading-snug">
                    {featuredGigs[0]?.published_title ??
                      'Automate Inventory & Stock Tracking'}
                  </div>
                  <p className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-zinc-600">
                    {featuredGigs[0]?.published_description ??
                      'Approved BTNA problems appear here once sanitized and published.'}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div className="rounded-2xl bg-[#CBE6D4] p-3 text-[#111310]">
                    <div className="text-[10px] font-bold opacity-75">Categories</div>
                    <div className="mt-1 text-base font-bold">10 Domains</div>
                  </div>
                  <div className="rounded-2xl border border-white/10 bg-[#1B1E19] p-3">
                    <div className="text-[10px] font-bold text-zinc-400">Open Gigs</div>
                    <div className="mt-1 text-base font-bold text-[#CCF033] tabular-nums">
                      {featuredGigs.length} Live
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    navigate(
                      featuredGigs[0] ? `/gigs/${featuredGigs[0].id}` : '/gigs'
                    )
                  }
                  className="flex w-full items-center justify-between rounded-full border border-white/12 bg-[#1A1D18] px-3.5 py-2.5 text-[11px] font-bold transition-colors hover:border-[#CCF033]/50"
                >
                  <span className="text-[#CBE6D4]">Sanitized &amp; Verified</span>
                  <span className="rounded-full bg-[#CCF033] px-3 py-0.5 text-[#111310]">
                    Apply →
                  </span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. ALTERNATING ROW 1: Copy Left, Live Featured Gigs Card Right */}
      <section className="grid items-center gap-8 lg:grid-cols-12">
        <div className="space-y-3 lg:col-span-5">
          <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
            Real problems. Never fabricated.
          </h2>
          <p className="text-sm leading-relaxed text-zinc-600 dark:text-[#9ca396]">
            Every gig on LEM comes directly from local enterprises surveyed through our
            Business Technical Needs Assessment (BTNA). Review real workflows and submit
            proposals with confidence.
          </p>
          <Button size="sm" variant="mint" onClick={() => navigate('/gigs')}>
            Explore all gigs →
          </Button>
        </div>

        <div className="lg:col-span-7">
          {loading ? (
            <Card className="py-10 text-center text-sm text-zinc-500">
              Loading featured gigs...
            </Card>
          ) : featuredGigs.length === 0 ? (
            <Card className="py-10 text-center space-y-3">
              <p className="text-sm font-bold">
                No gigs have been published to the public marketplace yet.
              </p>
              <p className="mx-auto max-w-md text-xs text-zinc-500 dark:text-[#9ca396]">
                Surveyed business problems stay private in the BTNA Studio until sanitized
                and approved for publication.
              </p>
              <div className="flex justify-center gap-2 pt-1">
                <Button
                  size="sm"
                  variant="accent"
                  onClick={() => navigate('/submit-problem')}
                >
                  Submit a Business Problem
                </Button>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => navigate('/become-solver')}
                >
                  Qualify via SkillGate
                </Button>
              </div>
            </Card>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              {featuredGigs.slice(0, 4).map((gig) => (
                <GigCard
                  key={gig.id}
                  gig={gig}
                  isBookmarked={bookmarkedIds.has(gig.id)}
                  onToggleBookmark={
                    profile?.role === 'engineer' ? handleBookmark : undefined
                  }
                />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* 3. ALTERNATING ROW 2: Engineering Categories Visual Left, Copy Right */}
      <section className="grid items-center gap-8 lg:grid-cols-12">
        <div className="order-2 lg:order-1 lg:col-span-7">
          <Card className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
            {ENGINEERING_DISCIPLINES.map((cat, idx) => (
              <button
                key={cat}
                type="button"
                onClick={() => navigate(`/gigs?domain=${encodeURIComponent(cat)}`)}
                className={`flex items-center gap-2 rounded-2xl border p-3 text-left text-xs font-bold transition-transform hover:scale-[1.01] ${
                  idx % 3 === 0
                    ? 'border-[#CCF033]/35 bg-[#CCF033]/12'
                    : idx % 3 === 1
                      ? 'border-[#CBE6D4]/35 bg-[#CBE6D4]/12'
                      : 'border-black/10 bg-black/[0.03] dark:border-white/10 dark:bg-white/[0.04]'
                }`}
              >
                <Wrench className="h-3.5 w-3.5 shrink-0 text-[#CCF033] [.light_&]:text-blue-600" />
                <span className="truncate">{cat}</span>
              </button>
            ))}
          </Card>
        </div>

        <div className="order-1 space-y-3 lg:order-2 lg:col-span-5">
          <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
            10 Engineering Disciplines. Category-Specific SkillGate Verification.
          </h2>
          <p className="text-sm leading-relaxed text-zinc-600 dark:text-[#9ca396]">
            From Software Engineering, AI/ML, and Data Engineering to Embedded Systems,
            Electronics, Mechanical Engineering, Robotics, DevOps, Cybersecurity, and UI/UX—a
            qualification in Python never automatically certifies hardware or embedded work.
          </p>
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="mint" onClick={() => navigate('/categories')}>
              Explore Categories
            </Button>
            <Button size="sm" variant="secondary" onClick={() => navigate('/skillgate')}>
              How SkillGate Works
            </Button>
          </div>
        </div>
      </section>

      {/* 4. ALTERNATING ROW 3: Copy Left, Interactive "How LEM Works" Device Card Right */}
      <section className="grid items-center gap-8 lg:grid-cols-12">
        <div className="space-y-3 lg:col-span-5">
          <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
            Structured proposals. Clear execution.
          </h2>
          <p className="text-sm leading-relaxed text-zinc-600 dark:text-[#9ca396]">
            No noisy bidding wars. Engineers submit structured technical proposals, and
            businesses shortlist, accept, and collaborate in dedicated milestone workspaces.
          </p>
        </div>

        <div className="lg:col-span-7 flex justify-center">
          <Card className="w-full max-w-lg space-y-4">
            <div className="grid grid-cols-2 gap-1 rounded-full border border-black/10 bg-black/5 p-1 dark:border-white/10 dark:bg-[#0D0F0B]">
              <button
                type="button"
                onClick={() => setHowTab('engineer')}
                className={`rounded-full py-2 text-xs font-bold transition-colors ${
                  howTab === 'engineer'
                    ? 'bg-[#CCF033] text-[#111310]'
                    : 'text-zinc-500 dark:text-zinc-400'
                }`}
              >
                For Engineers
              </button>
              <button
                type="button"
                onClick={() => setHowTab('business')}
                className={`rounded-full py-2 text-xs font-bold transition-colors ${
                  howTab === 'business'
                    ? 'bg-[#CBE6D4] text-[#111310]'
                    : 'text-zinc-500 dark:text-zinc-400'
                }`}
              >
                For Businesses
              </button>
            </div>

            {howTab === 'engineer' ? (
              <ol className="space-y-2.5 text-xs">
                {[
                  'Discover real problems collected from local enterprises.',
                  'Review operational workflows, tech stack, and constraints.',
                  'Submit a structured proposal with approach and timeline.',
                  'Get selected by the business owner.',
                  'Build, submit milestones, and deliver practical solutions.',
                  'Earn and grow a verified engineering portfolio.',
                ].map((step, i) => (
                  <li key={step} className="flex items-start gap-2.5">
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#CCF033] text-[10px] font-bold text-[#111310]">
                      {i + 1}
                    </span>
                    <span className="pt-0.5 text-zinc-700 dark:text-zinc-200">{step}</span>
                  </li>
                ))}
              </ol>
            ) : (
              <ol className="space-y-2.5 text-xs">
                {[
                  'Identify an operational or technical bottleneck.',
                  'Publish a sanitized, structured requirement.',
                  'Review proposals & portfolios from local engineers.',
                  'Select a suitable engineer to launch a project workspace.',
                  'Collaborate via milestones and receive the working solution.',
                ].map((step, i) => (
                  <li key={step} className="flex items-start gap-2.5">
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#CBE6D4] text-[10px] font-bold text-[#111310]">
                      {i + 1}
                    </span>
                    <span className="pt-0.5 text-zinc-700 dark:text-zinc-200">{step}</span>
                  </li>
                ))}
              </ol>
            )}
          </Card>
        </div>
      </section>

      {/* 5. ALTERNATING ROW 4: Sanitized Pipeline Visual Left, Privacy Copy Right */}
      <section className="grid items-center gap-8 lg:grid-cols-12">
        <div className="order-2 lg:order-1 lg:col-span-6">
          <Card tone="mint" className="space-y-3 text-[#111310]">
            <div className="flex items-center justify-between text-xs font-bold">
              <span>Privacy & Approval Pipeline</span>
              <Badge variant="lime">RLS Protected</Badge>
            </div>
            <div className="space-y-2 text-xs font-semibold">
              <div className="rounded-2xl bg-white/80 p-3">
                1. BTNA Field Survey → Internal Studio only (phone & notes private)
              </div>
              <div className="rounded-2xl bg-white/80 p-3">
                2. Sanitization Review → Confidential details stripped
              </div>
              <div className="rounded-2xl bg-white p-3">
                3. Approved Marketplace Gig → Discoverable by engineers
              </div>
            </div>
          </Card>
        </div>

        <div className="order-1 space-y-3 lg:order-2 lg:col-span-6">
          <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
            Bring real enterprise context. Keep private data safe.
          </h2>
          <p className="text-sm leading-relaxed text-zinc-600 dark:text-[#9ca396]">
            A surveyed problem never becomes public automatically. Our 3-layer architecture
            keeps business contact numbers, interview transcripts, and internal financials
            isolated from public listings.
          </p>
          <ul className="space-y-2 text-xs font-semibold">
            <li className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-[#CCF033]" />
              PostgreSQL Row Level Security across all tables
            </li>
            <li className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-[#CBE6D4]" />
              Ownership verification before claiming surveyed business records
            </li>
            <li className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-[#FACC15]" />
              Authorized project-only messaging and deliverable tracking
            </li>
          </ul>
        </div>
      </section>

      {/* 6. 2x2 FEATURE GRID: "What matters when you actually use it" */}
      <section className="mx-auto max-w-4xl space-y-8">
        <h2 className="text-center text-2xl font-bold tracking-tight sm:text-3xl">
          What matters when you actually build
        </h2>

        <div className="grid gap-6 sm:grid-cols-2">
          {[
            {
              icon: Sparkles,
              title: 'Genuine Field Problems',
              desc: 'Every gig starts with a physical or structured BTNA assessment rather than vague, fabricated listings.',
              color: 'bg-[#CCF033] text-[#111310]',
            },
            {
              icon: Code2,
              title: 'Engineering-First Specs',
              desc: 'Clear current workflows, existing tools, required skills, and expected deliverables.',
              color: 'bg-[#CBE6D4] text-[#111310]',
            },
            {
              icon: Layers,
              title: 'Milestone Project Workspaces',
              desc: 'Once accepted, manage deliverables, milestone statuses, and communication in one place.',
              color: 'bg-[#FACC15] text-[#111310]',
            },
            {
              icon: Lock,
              title: 'Verified Business Boundaries',
              desc: 'Business verification confirms platform ownership without implying legal or government certification.',
              color: 'bg-white text-[#111310]',
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.title} className="flex items-start gap-3.5">
                <span
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${item.color}`}
                >
                  <Icon className="h-4 w-4" />
                </span>
                <div>
                  <h3 className="text-sm font-bold">{item.title}</h3>
                  <p className="mt-1 text-xs leading-relaxed text-zinc-500 dark:text-[#9ca396]">
                    {item.desc}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 7. CENTERED FOUNDER NOTE BAND */}
      <section className="-mx-4 bg-[#CBE6D4]/15 px-4 py-14 sm:-mx-6 sm:px-6 dark:bg-[#CBE6D4]/8">
        <div className="mx-auto max-w-2xl space-y-6 text-center">
          <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
            Why we built LEM
          </h2>
          <Card tone="white" className="space-y-3 text-left text-sm leading-relaxed text-zinc-700 sm:p-8">
            <p>
              Walking through Knowledge Park 2 and Noida, it became clear that local
              pharmacies, print hubs, clinics, hostels, and SMEs struggle every day with
              manual Excel sheets, scattered WhatsApp queues, and missing workflows.
            </p>
            <p>
              Meanwhile, talented local engineers and technical students are eager to solve
              real-world engineering problems—not toy assignments.
            </p>
            <p className="font-bold text-[#111310]">
              LEM bridges that gap: structured field discovery on one side, practical local
              engineering execution on the other.
            </p>
          </Card>
        </div>
      </section>

      {/* 8. SPLIT FAQ ACCORDION */}
      <section className="grid gap-8 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-4">
          <Badge variant="mint">FAQ</Badge>
          <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
            Your questions, answered.
          </h2>
          <p className="text-xs leading-relaxed text-zinc-500 dark:text-[#9ca396]">
            Everything you need to know about exploring gigs, onboarding as a business,
            and protecting survey privacy.
          </p>
          <div className="space-y-1.5 pt-2">
            {FAQ_GROUPS.map((g) => (
              <a
                key={g.id}
                href={`#faq-${g.id}`}
                className="flex items-center justify-between rounded-2xl border border-black/10 px-3.5 py-2.5 text-xs font-bold hover:border-[#CCF033] dark:border-white/10"
              >
                <span>{g.title}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </a>
            ))}
          </div>
        </div>

        <div className="space-y-5 lg:col-span-8">
          {FAQ_GROUPS.map((group) => (
            <Card key={group.id} className="space-y-2">
              <div id={`faq-${group.id}`} className="pb-1 text-xs font-bold text-[#CCF033] [.light_&]:text-blue-700">
                {group.title}
              </div>
              <div className="divide-y divide-black/8 dark:divide-white/8">
                {group.items.map((item, idx) => {
                  const key = `${group.id}-${idx}`;
                  const open = openFaq === key;
                  return (
                    <div key={key} className="py-2.5 first:pt-0 last:pb-0">
                      <button
                        type="button"
                        onClick={() => setOpenFaq(open ? '' : key)}
                        className="flex w-full items-center justify-between gap-3 text-left text-sm font-bold"
                      >
                        <span>{item.q}</span>
                        {open ? (
                          <ChevronUp className="h-4 w-4 shrink-0 text-zinc-400" />
                        ) : (
                          <ChevronDown className="h-4 w-4 shrink-0 text-zinc-400" />
                        )}
                      </button>
                      {open && (
                        <p className="mt-2 text-xs leading-relaxed text-zinc-600 dark:text-[#9ca396]">
                          {item.a}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </Card>
          ))}
        </div>
      </section>

      {/* 9. BOTTOM CENTERED CTA */}
      <section className="py-6 text-center space-y-4">
        <img src="/favicon.svg" alt="LEM" className="mx-auto h-12 w-12 rounded-2xl shadow-md" />
        <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
          Start solving with LEM today →
        </h2>
        <p className="mx-auto max-w-md text-xs text-zinc-500 dark:text-[#9ca396]">
          Explore published local business challenges or register as an engineer or
          business in Greater Noida and Noida.
        </p>
        <div className="flex flex-wrap justify-center gap-3 pt-1">
          <Button size="lg" variant="accent" onClick={() => navigate('/gigs')}>
            Explore Engineering Gigs
          </Button>
          <Button size="lg" variant="mint" onClick={() => navigate('/join')}>
            Join Marketplace
          </Button>
        </div>
      </section>
    </div>
  );
}
