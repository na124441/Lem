import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {
  ArrowLeft,
  CheckCircle2,
  ClipboardPlus,
  ExternalLink,
  Info,
  Lock,
  Search,
} from 'lucide-react';
import { getSupabaseClient } from '@/db/supabaseClient';
import { useAuth } from '@/context/AuthContext';

interface MapBusiness {
  business_id: string;
  business_name: string;
  category: string;
  subcategory: string | null;
  tier: string;
  locality: string;
  address: string;
  latitude: number | null;
  longitude: number | null;
  website: string | null;
  public_business_contact: string | null;
  operational_profile: string;
  lem_suitability: string | null;
  prospect_priority_score: number;
  founder_field_score: number;
  paid_project_probability: number;
  evidence_quality: string | null;
}

const KP2_CENTER: [number, number] = [28.4685, 77.4935];

const AVATAR_COLORS = [
  '#FFFFFF',
  '#F9A8D4',
  '#EF4444',
  '#FACC15',
  '#CBE6D4',
  '#CCF033',
];

function getInitials(name: string): string {
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? '')
    .join('');
}

export function BusinessLocationMapPage() {
  const navigate = useNavigate();
  const { authLoading, authUser, profile } = useAuth();
  const isAdmin = Boolean(authUser && profile?.role === 'survey_admin');

  const [businesses, setBusinesses] = useState<MapBusiness[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [tierFilter, setTierFilter] = useState('');
  const [sortBy, setSortBy] = useState<'founder' | 'priority'>('founder');
  const [selected, setSelected] = useState<MapBusiness | null>(null);

  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);
  const routeLayerRef = useRef<L.LayerGroup | null>(null);

  useEffect(() => {
    if (authLoading || !isAdmin) {
      if (!authLoading) setLoading(false);
      return;
    }
    const supabase = getSupabaseClient();
    if (!supabase) {
      setLoading(false);
      return;
    }

    supabase
      .from('prospect_businesses')
      .select(
        'business_id,business_name,category,subcategory,tier,locality,address,latitude,longitude,website,public_business_contact,operational_profile,lem_suitability,prospect_priority_score,founder_field_score,paid_project_probability,evidence_quality'
      )
      .then(({ data }) => {
        const rows = ((data as MapBusiness[]) ?? []).filter(
          (b) => b.latitude !== null && b.longitude !== null
        );
        setBusinesses(rows);
        if (rows.length > 0) setSelected(rows[0]);
        setLoading(false);
      });
  }, [authLoading, isAdmin]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return businesses
      .filter((b) => {
        if (
          q &&
          !b.business_name.toLowerCase().includes(q) &&
          !b.locality.toLowerCase().includes(q) &&
          !b.category.toLowerCase().includes(q)
        ) {
          return false;
        }
        if (tierFilter && b.tier !== tierFilter) return false;
        return true;
      })
      .sort((a, b) =>
        sortBy === 'priority'
          ? (b.prospect_priority_score ?? 0) - (a.prospect_priority_score ?? 0)
          : (b.founder_field_score ?? 0) - (a.founder_field_score ?? 0)
      );
  }, [businesses, query, tierFilter, sortBy]);

  // Initialize Leaflet Dark Matter Map
  useEffect(() => {
    if (!isAdmin || !mapContainerRef.current || mapRef.current) return;

    const map = L.map(mapContainerRef.current, {
      center: KP2_CENTER,
      zoom: 13,
      zoomControl: false,
    });

    L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
      attribution: '&copy; OpenStreetMap &copy; CARTO',
      subdomains: 'abcd',
      maxZoom: 19,
    }).addTo(map);

    L.control.zoom({ position: 'bottomright' }).addTo(map);

    markersLayerRef.current = L.layerGroup().addTo(map);
    routeLayerRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, [isAdmin]);

  // Render markers
  useEffect(() => {
    const layer = markersLayerRef.current;
    if (!layer) return;
    layer.clearLayers();

    filtered.forEach((b, idx) => {
      if (b.latitude === null || b.longitude === null) return;
      const isSelected = selected?.business_id === b.business_id;
      const color = AVATAR_COLORS[idx % AVATAR_COLORS.length];
      const score = Math.round(b.founder_field_score ?? 0);
      const initials = getInitials(b.business_name);

      const icon = L.divIcon({
        className: 'lem-custom-pin',
        html: `
          <div style="display:flex;flex-direction:column;align-items:center;transform:translate(-50%,-50%);cursor:pointer;">
            <div style="width:${isSelected ? 40 : 32}px;height:${isSelected ? 40 : 32}px;border-radius:9999px;background:${color};color:#111;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:${isSelected ? 12 : 10}px;border:${isSelected ? '3px solid #4ADE80' : '2px solid #18181B'};box-shadow:0 4px 12px rgba(0,0,0,0.5);">
              ${initials}
            </div>
            <div style="margin-top:3px;padding:1px 6px;border-radius:9999px;background:${isSelected ? '#FFFFFF' : '#18181B'};color:${isSelected ? '#111' : '#E4E4E7'};font-size:10px;font-weight:700;border:1px solid rgba(255,255,255,0.15);white-space:nowrap;">
              ${score}
            </div>
          </div>
        `,
        iconSize: [44, 52],
        iconAnchor: [22, 26],
      });

      const marker = L.marker([b.latitude, b.longitude], { icon });
      marker.on('click', () => {
        setSelected(b);
      });
      marker.addTo(layer);
    });
  }, [filtered, selected]);

  // Draw glowing mint connector line & pan map on selection
  useEffect(() => {
    const map = mapRef.current;
    const routeLayer = routeLayerRef.current;
    if (!map || !routeLayer) return;
    routeLayer.clearLayers();

    if (selected && selected.latitude !== null && selected.longitude !== null) {
      const target: [number, number] = [selected.latitude, selected.longitude];
      map.flyTo(target, 14, { duration: 0.6 });

      // Outer glow + inner mint line
      L.polyline([KP2_CENTER, target], {
        color: '#4ADE80',
        weight: 8,
        opacity: 0.25,
      }).addTo(routeLayer);
      L.polyline([KP2_CENTER, target], {
        color: '#4ADE80',
        weight: 3,
        opacity: 0.95,
      }).addTo(routeLayer);
    }
  }, [selected]);

  if (authLoading) {
    return (
      <div className="flex h-screen items-center justify-center bg-[#121214] text-sm text-zinc-400">
        Verifying admin session...
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="flex h-screen items-center justify-center bg-[#121214] p-4">
        <div className="max-w-md rounded-2xl border border-white/10 bg-[#18181B] p-6 text-center text-white">
          <Lock className="mx-auto mb-3 h-8 w-8 text-[#EF4444]" />
          <h1 className="text-lg font-bold">Admin Map Access Restricted</h1>
          <p className="mt-1 text-xs text-zinc-400">
            Sign in with your `survey_admin` account to view the live Noida & KP prospect
            map.
          </p>
          <button
            type="button"
            onClick={() => navigate('/login')}
            className="mt-4 rounded-full bg-[#CCF033] px-5 py-2 text-xs font-bold text-[#111310]"
          >
            Admin Login
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen w-full flex-col overflow-hidden bg-[#121214] text-zinc-100 md:flex-row">
      {/* Left Sidebar (outletbuddy style) */}
      <aside className="flex h-[46vh] w-full flex-col border-b border-white/10 bg-[#141416] md:h-full md:w-[360px] md:border-r md:border-b-0">
        {/* Top Bar */}
        <div className="flex items-center justify-between px-4 py-3.5">
          <button
            type="button"
            onClick={() => navigate('/studio/intelligence')}
            className="rounded-full p-1.5 text-zinc-400 hover:bg-white/10 hover:text-white"
            aria-label="Back to Intelligence"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <div className="flex items-center gap-2">
            <img src="/favicon.svg" alt="LEM" className="h-6 w-6 rounded-md" />
            <span className="text-sm font-bold tracking-tight">lem.map</span>
          </div>
          <span
            title={`${filtered.length} geocoded prospects`}
            className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2 py-0.5 text-[11px] font-bold text-zinc-300"
          >
            <Info className="h-3 w-3" />
            {filtered.length}
          </span>
        </div>

        {/* Search */}
        <div className="px-4 pb-3">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-zinc-500" />
            <input
              type="search"
              placeholder="Search..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-[#1C1C1F] py-2.5 pl-10 pr-3 text-xs text-white placeholder:text-zinc-500 focus:border-[#4ADE80] focus:outline-none"
            />
          </div>
        </div>

        {/* Filter & Sort Row */}
        <div className="grid grid-cols-2 gap-2 px-4 pb-3 text-[11px]">
          <select
            value={tierFilter}
            onChange={(e) => setTierFilter(e.target.value)}
            className="rounded-xl border border-white/10 bg-[#1C1C1F] px-2.5 py-2 text-zinc-200 focus:outline-none"
          >
            <option value="">All Tiers</option>
            <option value="Tier 1: Knowledge Park">Tier 1: KP</option>
            <option value="Tier 2: Greater Noida">Tier 2: Gr. Noida</option>
            <option value="Tier 3: Noida">Tier 3: Noida</option>
          </select>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'founder' | 'priority')}
            className="rounded-xl border border-white/10 bg-[#1C1C1F] px-2.5 py-2 text-zinc-200 focus:outline-none"
          >
            <option value="founder">Sort: Field Score</option>
            <option value="priority">Sort: Priority</option>
          </select>
        </div>

        {/* Scrollable Prospect List */}
        <div className="flex-1 space-y-2 overflow-y-auto px-3 pb-4">
          {loading ? (
            <div className="py-8 text-center text-xs text-zinc-500">
              Loading map pins...
            </div>
          ) : (
            filtered.map((b, idx) => {
              const active = selected?.business_id === b.business_id;
              const bg = AVATAR_COLORS[idx % AVATAR_COLORS.length];
              return (
                <button
                  key={b.business_id}
                  type="button"
                  onClick={() => setSelected(b)}
                  className={`flex w-full items-center justify-between gap-3 rounded-2xl border p-3 text-left transition-all ${
                    active
                      ? 'border-[#4ADE80] bg-[#19231C]'
                      : 'border-white/8 bg-[#18181B] hover:border-white/20'
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span
                      style={{ backgroundColor: bg }}
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-extrabold text-[#111]"
                    >
                      {getInitials(b.business_name)}
                    </span>
                    <div className="min-w-0">
                      <div className="truncate text-xs font-bold text-white">
                        {b.business_name}
                      </div>
                      <div className="mt-0.5 truncate text-[11px] font-medium text-[#4ADE80]">
                        {b.locality} · {b.lem_suitability}
                      </div>
                    </div>
                  </div>
                  <CheckCircle2
                    className={`h-4 w-4 shrink-0 ${
                      active ? 'text-[#4ADE80]' : 'text-zinc-600'
                    }`}
                  />
                </button>
              );
            })
          )}
        </div>
      </aside>

      {/* Right Live Map */}
      <main className="relative flex-1">
        <div ref={mapContainerRef} className="h-full w-full" />

        {/* Floating Dark Detail Card */}
        {selected && (
          <div className="absolute bottom-4 left-4 right-4 z-[1000] mx-auto max-w-md rounded-2xl border border-white/12 bg-[#18181B]/95 p-4 text-white shadow-2xl backdrop-blur-md md:bottom-6 md:left-6 md:right-auto">
            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white text-xs font-extrabold text-[#111]">
                {getInitials(selected.business_name)}
              </span>
              <div className="min-w-0 flex-1">
                <h2 className="truncate text-sm font-bold">{selected.business_name}</h2>
                <div className="text-[11px] font-medium text-[#4ADE80]">
                  {selected.locality} · {selected.category}
                </div>
              </div>
            </div>

            <div className="mt-3 grid grid-cols-3 gap-2 text-[11px]">
              <div className="rounded-xl border border-white/10 bg-white/5 px-2.5 py-1.5 text-center">
                <div className="text-zinc-400">Field Score</div>
                <div className="font-bold text-white tabular-nums">
                  {selected.founder_field_score}
                </div>
              </div>
              <div className="rounded-xl border border-white/10 bg-white/5 px-2.5 py-1.5 text-center">
                <div className="text-zinc-400">Paid Prob</div>
                <div className="font-bold text-[#4ADE80] tabular-nums">
                  {Math.round((selected.paid_project_probability ?? 0) * 100)}%
                </div>
              </div>
              <div className="rounded-xl border border-white/10 bg-white/5 px-2.5 py-1.5 text-center">
                <div className="text-zinc-400">Evidence</div>
                <div className="font-bold text-white">{selected.evidence_quality}</div>
              </div>
            </div>

            <p className="mt-2.5 line-clamp-2 text-xs leading-relaxed text-zinc-400">
              {selected.operational_profile}
            </p>

            <div className="mt-3 flex gap-2">
              <button
                type="button"
                onClick={() => {
                  const params = new URLSearchParams({
                    prospectName: selected.business_name,
                    prospectAddress: selected.address,
                    prospectLocality: selected.locality,
                    prospectPhone: selected.public_business_contact ?? '',
                    prospectWebsite: selected.website ?? '',
                  });
                  navigate(`/studio/survey/new?${params.toString()}`);
                }}
                className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-white/10 py-2 text-xs font-bold text-white hover:bg-[#4ADE80] hover:text-[#111]"
              >
                <ClipboardPlus className="h-3.5 w-3.5" />
                Start BTNA
              </button>
              <a
                href={`https://www.google.com/maps/search/?api=1&query=${selected.latitude},${selected.longitude}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center justify-center gap-1 rounded-xl border border-white/12 px-3 py-2 text-xs font-bold text-zinc-300 hover:bg-white/10"
              >
                Maps <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
