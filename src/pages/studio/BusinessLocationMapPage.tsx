import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {
  ArrowLeft,
  CheckCircle2,
  ClipboardPlus,
  Crosshair,
  ExternalLink,
  Info,
  MapPin,
  Navigation,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  X,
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

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function distanceKmBetween(
  from: [number, number],
  lat: number | null,
  lng: number | null
): number {
  if (lat === null || lng === null) return 999;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat - from[0]);
  const dLng = toRad(lng - from[1]);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(from[0])) *
      Math.cos(toRad(lat)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function BusinessLocationMapPage() {
  const navigate = useNavigate();
  const { authLoading, authUser, profile } = useAuth();
  const isAdmin = Boolean(authUser && profile?.role === 'survey_admin');

  const [businesses, setBusinesses] = useState<MapBusiness[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [suitabilityFilter, setSuitabilityFilter] = useState('');
  const [tierFilter, setTierFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [sortBy, setSortBy] = useState<'founder' | 'priority' | 'nearest'>('founder');
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [infoOpen, setInfoOpen] = useState(false);
  const [mobileTab, setMobileTab] = useState<'map' | 'list'>('map');
  const [selected, setSelected] = useState<MapBusiness | null>(null);
  const [userLocation, setUserLocation] = useState<[number, number] | null>(null);
  const [routeMeta, setRouteMeta] = useState<{
    distanceKm: number;
    durationMin: number;
  } | null>(null);

  const origin: [number, number] = userLocation ?? KP2_CENTER;

  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);
  const routeLayerRef = useRef<L.LayerGroup | null>(null);
  const itemRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  useEffect(() => {
    let active = true;
    async function load() {
      if (authLoading) return;
      if (!isAdmin) {
        if (active) {
          setBusinesses([]);
          setSelected(null);
          setLoading(false);
        }
        return;
      }

      const supabase = getSupabaseClient();
      if (!supabase) {
        if (active) {
          setErrorMsg('Supabase is not configured. Private prospect map requires admin authentication.');
          setLoading(false);
        }
        return;
      }

      const { data, error } = await supabase
        .from('prospect_businesses')
        .select(
          'business_id,business_name,category,subcategory,tier,locality,address,latitude,longitude,website,public_business_contact,operational_profile,lem_suitability,prospect_priority_score,founder_field_score,paid_project_probability,evidence_quality'
        );
      if (!active) return;
      if (error) {
        setErrorMsg(error.message);
        setLoading(false);
        return;
      }
      const rows = ((data as MapBusiness[]) ?? []).filter(
        (b) => b.latitude !== null && b.longitude !== null
      );
      setBusinesses(rows);
      if (rows.length > 0) setSelected(rows[0]);
      setLoading(false);
    }
    void load();
    return () => {
      active = false;
    };
  }, [authLoading, isAdmin]);

  const categories = useMemo(() => {
    return Array.from(new Set(businesses.map((b) => b.category))).sort();
  }, [businesses]);

  const colorMap = useMemo(() => {
    const map = new Map<string, string>();
    businesses.forEach((b, idx) => {
      map.set(b.business_id, AVATAR_COLORS[idx % AVATAR_COLORS.length]);
    });
    return map;
  }, [businesses]);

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
        if (suitabilityFilter && b.lem_suitability !== suitabilityFilter) return false;
        if (tierFilter && b.tier !== tierFilter) return false;
        if (categoryFilter && b.category !== categoryFilter) return false;
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'nearest') {
          return (
            distanceKmBetween(origin, a.latitude, a.longitude) -
            distanceKmBetween(origin, b.latitude, b.longitude)
          );
        }
        if (sortBy === 'priority') {
          return (b.prospect_priority_score ?? 0) - (a.prospect_priority_score ?? 0);
        }
        return (b.founder_field_score ?? 0) - (a.founder_field_score ?? 0);
      });
  }, [businesses, query, suitabilityFilter, tierFilter, categoryFilter, sortBy, origin]);

  const activeFilterCount =
    (suitabilityFilter ? 1 : 0) + (tierFilter ? 1 : 0) + (categoryFilter ? 1 : 0);

  // Initialize Leaflet Dark Matter Map
  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;

    const map = L.map(mapContainerRef.current, {
      center: KP2_CENTER,
      zoom: 13,
      zoomControl: false,
      preferCanvas: true,
    });

    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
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
  }, []);

  // Render KP2 hub anchor + filtered business pins
  useEffect(() => {
    const layer = markersLayerRef.current;
    if (!layer) return;
    layer.clearLayers();

    // Origin Hub Marker (User GPS or KP2 Hub)
    const hubLabel = userLocation ? 'YOU' : 'KP2 HUB';
    const hubIcon = L.divIcon({
      className: 'lem-hub-pin',
      html: `
        <div style="display:flex;flex-direction:column;align-items:center;transform:translate(-50%,-50%);">
          <div style="width:18px;height:18px;border-radius:9999px;background:#4ADE80;border:3px solid #141416;box-shadow:0 0 16px rgba(74,222,128,0.85);"></div>
          <div style="margin-top:3px;padding:1px 6px;border-radius:9999px;background:#141416;color:#4ADE80;font-size:9px;font-weight:800;border:1px solid rgba(74,222,128,0.4);white-space:nowrap;">${hubLabel}</div>
        </div>
      `,
      iconSize: [52, 36],
      iconAnchor: [26, 18],
    });
    L.marker(origin, { icon: hubIcon, interactive: false }).addTo(layer);

    filtered.forEach((b) => {
      if (b.latitude === null || b.longitude === null) return;
      const isSelected = selected?.business_id === b.business_id;
      const color = colorMap.get(b.business_id) ?? '#FFFFFF';
      const score = Math.round(b.founder_field_score ?? 0);
      const initials = escapeHtml(getInitials(b.business_name));

      const icon = L.divIcon({
        className: 'lem-custom-pin',
        html: `
          <div style="display:flex;flex-direction:column;align-items:center;transform:translate(-50%,-50%);cursor:pointer;">
            <div style="width:${isSelected ? 42 : 34}px;height:${isSelected ? 42 : 34}px;border-radius:9999px;background:${color};color:#111;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:${isSelected ? 12 : 10}px;border:${isSelected ? '3px solid #4ADE80' : '2px solid #18181B'};${isSelected ? 'box-shadow:0 0 18px rgba(74,222,128,0.45);' : ''}">
              ${initials}
            </div>
            <div style="margin-top:4px;display:inline-flex;align-items:center;gap:3px;padding:1px 7px;border-radius:9999px;background:${isSelected ? '#FFFFFF' : '#18181B'};color:${isSelected ? '#111113' : '#E4E4E7'};font-size:10px;font-weight:700;border:1px solid ${isSelected ? '#FFFFFF' : 'rgba(255,255,255,0.14)'};white-space:nowrap;">
              ${score}
            </div>
          </div>
        `,
        iconSize: [48, 58],
        iconAnchor: [24, 28],
      });

      const marker = L.marker([b.latitude, b.longitude], {
        icon,
        zIndexOffset: isSelected ? 900 : 100,
      });
      marker.bindTooltip(
        `<div style="font-weight:700;">${escapeHtml(b.business_name)}</div><div style="font-size:10px;color:#4ADE80;">${escapeHtml(b.locality)} · Score ${score}</div>`,
        {
          className: 'lem-map-tooltip',
          direction: 'top',
          offset: [0, -24],
        }
      );
      marker.on('click', () => {
        setSelected(b);
        itemRefs.current[b.business_id]?.scrollIntoView({
          behavior: 'smooth',
          block: 'nearest',
        });
      });
      marker.addTo(layer);
    });
  }, [filtered, selected, colorMap]);

  // Recalculate Leaflet size when switching mobile tabs
  useEffect(() => {
    if (mobileTab === 'map') {
      const timer = setTimeout(() => {
        mapRef.current?.invalidateSize();
      }, 60);
      return () => clearTimeout(timer);
    }
  }, [mobileTab]);

  // Draw street-following OSRM route & pan map on selection
  useEffect(() => {
    const map = mapRef.current;
    const routeLayer = routeLayerRef.current;
    if (!map || !routeLayer) return;
    routeLayer.clearLayers();
    setRouteMeta(null);

    if (!selected || selected.latitude === null || selected.longitude === null) {
      return;
    }

    const target: [number, number] = [selected.latitude, selected.longitude];
    map.flyTo(target, 14, { duration: 0.6 });

    const controller = new AbortController();
    const url = `https://router.project-osrm.org/route/v1/driving/${origin[1]},${origin[0]};${target[1]},${target[0]}?overview=full&geometries=geojson`;

    fetch(url, { signal: controller.signal })
      .then((res) => res.json())
      .then((data) => {
        if (controller.signal.aborted) return;
        const route = data?.routes?.[0];
        const coords: [number, number][] = route?.geometry?.coordinates
          ? route.geometry.coordinates.map(([lng, lat]: [number, number]) => [lat, lng])
          : [origin, target];

        routeLayer.clearLayers();
        L.polyline(coords, {
          color: '#4ADE80',
          weight: 10,
          opacity: 0.22,
        }).addTo(routeLayer);
        L.polyline(coords, {
          color: '#4ADE80',
          weight: 3.5,
          opacity: 0.96,
        }).addTo(routeLayer);

        if (typeof route?.distance === 'number' && typeof route?.duration === 'number') {
          setRouteMeta({
            distanceKm: route.distance / 1000,
            durationMin: Math.max(1, Math.round(route.duration / 60)),
          });
        }
      })
      .catch(() => {
        if (controller.signal.aborted) return;
        routeLayer.clearLayers();
        L.polyline([origin, target], {
          color: '#4ADE80',
          weight: 10,
          opacity: 0.22,
        }).addTo(routeLayer);
        L.polyline([origin, target], {
          color: '#4ADE80',
          weight: 3,
          opacity: 0.96,
        }).addTo(routeLayer);
      });

    return () => controller.abort();
  }, [selected, origin]);

  const selectedAvatarColor = selected
    ? colorMap.get(selected.business_id) ?? '#FFFFFF'
    : '#FFFFFF';
  const selectedDistKm = selected
    ? (routeMeta?.distanceKm ?? distanceKmBetween(origin, selected.latitude, selected.longitude)).toFixed(1)
    : null;

  const requestMyLocation = () => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords: [number, number] = [pos.coords.latitude, pos.coords.longitude];
        setUserLocation(coords);
        mapRef.current?.flyTo(coords, 14, { duration: 0.6 });
      },
      () => {
        mapRef.current?.flyTo(KP2_CENTER, 13, { duration: 0.6 });
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  if (authLoading) {
    return (
      <div className="flex h-screen items-center justify-center bg-[#09090B] text-xs text-zinc-400">
        Verifying administrative session...
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="flex h-screen items-center justify-center bg-[#09090B] p-6 text-zinc-100">
        <div className="max-w-md space-y-3 rounded-[22px] border border-white/10 bg-[#151713] p-6 text-center">
          <ShieldCheck className="mx-auto h-8 w-8 text-[#FACC15]" />
          <h1 className="text-lg font-bold">Private Prospect Map — Admin Only</h1>
          <p className="text-xs text-zinc-400">
            Field prospect coordinates and BTNA intelligence are restricted to authorized LEM administrators.
          </p>
          {errorMsg && <p className="text-xs text-rose-400">{errorMsg}</p>}
          <div className="pt-2">
            <button
              type="button"
              onClick={() => navigate('/gigs')}
              className="rounded-full bg-[#CCF033] px-4 py-2 text-xs font-bold text-[#111310]"
            >
              Go to Public Marketplace
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="h-[100dvh] w-full bg-[#09090B] text-zinc-100 md:h-screen md:p-3">
      <div className="flex h-full w-full flex-col overflow-hidden bg-[#121214] md:flex-row md:rounded-[28px] md:border md:border-white/10 md:shadow-2xl">
        {/* Mobile-only Top Header with Map / List Toggle */}
        <div className="flex items-center justify-between border-b border-white/10 bg-[#141416] px-3 py-2.5 md:hidden">
          <button
            type="button"
            onClick={() => navigate(isAdmin ? '/studio/intelligence' : '/gigs')}
            className="rounded-full p-1.5 text-zinc-400 hover:bg-white/10 hover:text-white"
            aria-label="Back"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>

          <div className="inline-flex rounded-full border border-white/10 bg-[#1B1B1E] p-0.5 text-[11px] font-bold">
            <button
              type="button"
              onClick={() => setMobileTab('map')}
              className={`rounded-full px-3.5 py-1 transition-colors ${
                mobileTab === 'map'
                  ? 'bg-[#4ADE80] text-[#111]'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              Map
            </button>
            <button
              type="button"
              onClick={() => setMobileTab('list')}
              className={`rounded-full px-3.5 py-1 transition-colors ${
                mobileTab === 'list'
                  ? 'bg-[#4ADE80] text-[#111]'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              List ({filtered.length})
            </button>
          </div>

          <div className="flex h-7 w-7 items-center justify-center rounded-xl bg-white p-1">
            <img src="/favicon.svg" alt="LEM" className="h-full w-full rounded" />
          </div>
        </div>

        {/* Left Sidebar (outletbuddy style) */}
        <aside
          className={`${
            mobileTab === 'list' ? 'flex flex-1' : 'hidden'
          } w-full flex-col border-b border-white/10 bg-[#141416] md:flex md:h-full md:w-[370px] md:flex-none md:border-r md:border-b-0`}
        >
          {/* Desktop Top Bar */}
          <div className="relative hidden items-center justify-between px-4 py-3.5 md:flex">
            <button
              type="button"
              onClick={() => navigate(isAdmin ? '/studio/intelligence' : '/gigs')}
              className="rounded-full p-1.5 text-zinc-400 transition-colors hover:bg-white/10 hover:text-white"
              aria-label="Back"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>

            <div className="flex items-center gap-2">
              <div className="flex h-7 w-7 items-center justify-center rounded-xl bg-white p-1 shadow-sm">
                <img src="/favicon.svg" alt="LEM" className="h-full w-full rounded" />
              </div>
              <span className="text-sm font-bold tracking-tight text-white">lem.map</span>
            </div>

            <button
              type="button"
              onClick={() => setInfoOpen((v) => !v)}
              title="Dataset & coordinates info"
              className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-[11px] font-bold text-zinc-300 transition-colors hover:bg-white/10 hover:text-white"
            >
              <Info className="h-3 w-3 text-[#4ADE80]" />
              {filtered.length}
            </button>

            {infoOpen && (
              <div className="absolute right-4 top-13 z-50 w-64 rounded-2xl border border-white/12 bg-[#1C1C20] p-3.5 text-[11px] text-zinc-300 shadow-2xl">
                <div className="font-bold text-white">Live KP2 &amp; Noida Geocodes</div>
                <p className="mt-1 leading-relaxed text-zinc-400">
                  Displaying {filtered.length} of {businesses.length} geocoded enterprises.
                  Green route lines measure direct distance from the KP2 Base Hub.
                </p>
              </div>
            )}
          </div>

          {/* Search */}
          <div className="px-4 pb-3">
            <div className="relative">
              <input
                type="search"
                placeholder="Search..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-[#1B1B1E] py-2.5 pl-3.5 pr-9 text-xs text-white placeholder:text-zinc-500 focus:border-[#4ADE80]/70 focus:outline-none"
              />
              <Search className="pointer-events-none absolute right-3 top-2.5 h-4 w-4 text-zinc-500" />
            </div>
          </div>

          {/* Show me / Sort by / Filters Row */}
          <div className="px-4 pb-3">
            <div className="flex items-end gap-1.5">
              <label className="min-w-0 flex-1">
                <span className="mb-1 block text-[10px] font-medium text-zinc-400">
                  Show me:
                </span>
                <select
                  value={suitabilityFilter}
                  onChange={(e) => setSuitabilityFilter(e.target.value)}
                  className="w-full rounded-xl border border-white/10 bg-[#1B1B1E] px-2.5 py-1.5 text-[11px] font-semibold text-zinc-200 focus:border-[#4ADE80]/60 focus:outline-none"
                >
                  <option value="">All Prospects</option>
                  <option value="High">High Fit Only</option>
                  <option value="Medium">Medium Fit</option>
                </select>
              </label>

              <label className="min-w-0 flex-1">
                <span className="mb-1 block text-[10px] font-medium text-zinc-400">
                  Sort by:
                </span>
                <select
                  value={sortBy}
                  onChange={(e) =>
                    setSortBy(e.target.value as 'founder' | 'priority' | 'nearest')
                  }
                  className="w-full rounded-xl border border-white/10 bg-[#1B1B1E] px-2.5 py-1.5 text-[11px] font-semibold text-zinc-200 focus:border-[#4ADE80]/60 focus:outline-none"
                >
                  <option value="founder">Field Score</option>
                  <option value="nearest">Nearest KP2</option>
                  <option value="priority">Priority Score</option>
                </select>
              </label>

              <button
                type="button"
                onClick={() => setFiltersOpen((v) => !v)}
                className={`inline-flex shrink-0 items-center gap-1 rounded-xl border px-2.5 py-1.5 text-[11px] font-semibold transition-colors ${
                  filtersOpen || activeFilterCount > 0
                    ? 'border-[#4ADE80]/60 bg-[#19231C] text-[#4ADE80]'
                    : 'border-white/10 bg-[#1B1B1E] text-zinc-200 hover:border-white/20'
                }`}
              >
                <SlidersHorizontal className="h-3 w-3" />
                Filters
                {activeFilterCount > 0 && (
                  <span className="ml-0.5 rounded-full bg-[#4ADE80] px-1.5 text-[9px] font-extrabold text-[#111]">
                    {activeFilterCount}
                  </span>
                )}
              </button>
            </div>

            {filtersOpen && (
              <div className="mt-2.5 space-y-2 rounded-xl border border-white/10 bg-[#18181B] p-2.5">
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={tierFilter}
                    onChange={(e) => setTierFilter(e.target.value)}
                    className="rounded-lg border border-white/10 bg-[#121214] px-2 py-1.5 text-[11px] text-zinc-200 focus:outline-none"
                  >
                    <option value="">All Tiers</option>
                    <option value="Tier 1: Knowledge Park">Tier 1: KP</option>
                    <option value="Tier 2: Greater Noida">Tier 2: Gr. Noida</option>
                    <option value="Tier 3: Noida">Tier 3: Noida</option>
                  </select>

                  <select
                    value={categoryFilter}
                    onChange={(e) => setCategoryFilter(e.target.value)}
                    className="rounded-lg border border-white/10 bg-[#121214] px-2 py-1.5 text-[11px] text-zinc-200 focus:outline-none"
                  >
                    <option value="">All Categories</option>
                    {categories.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                {activeFilterCount > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setSuitabilityFilter('');
                      setTierFilter('');
                      setCategoryFilter('');
                    }}
                    className="text-[10px] font-bold text-[#4ADE80] hover:underline"
                  >
                    Reset all filters
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Scrollable Prospect List */}
          <div className="dark-scroll flex-1 space-y-2 overflow-y-auto px-3 pb-4">
            {loading ? (
              <div className="space-y-2 pt-1">
                {Array.from({ length: 6 }).map((_, i) => (
                  <div
                    key={i}
                    className="h-16 animate-pulse rounded-2xl border border-white/5 bg-[#18181B]"
                  />
                ))}
              </div>
            ) : filtered.length === 0 ? (
              <div className="rounded-2xl border border-white/10 bg-[#18181B] p-5 text-center">
                <MapPin className="mx-auto mb-2 h-6 w-6 text-zinc-500" />
                <div className="text-xs font-bold text-white">No matching prospects</div>
                <p className="mt-1 text-[11px] text-zinc-400">
                  {businesses.length === 0
                    ? 'Import your research JSON dataset in Prospect Intelligence to populate map pins.'
                    : 'Try clearing your search or filter selections.'}
                </p>
                {businesses.length === 0 && (
                  <button
                    type="button"
                    onClick={() => navigate('/studio/intelligence')}
                    className="mt-3 rounded-full bg-[#4ADE80] px-4 py-1.5 text-[11px] font-bold text-[#111]"
                  >
                    Open Prospect Intelligence
                  </button>
                )}
              </div>
            ) : (
              filtered.map((b) => {
                const active = selected?.business_id === b.business_id;
                const bg = colorMap.get(b.business_id) ?? '#FFFFFF';
                const dist = distanceKmBetween(origin, b.latitude, b.longitude).toFixed(1);
                return (
                  <button
                    key={b.business_id}
                    ref={(el) => {
                      itemRefs.current[b.business_id] = el;
                    }}
                    type="button"
                    onClick={() => {
                      setSelected(b);
                      setMobileTab('map');
                    }}
                    className={`flex w-full items-center justify-between gap-3 rounded-2xl border p-3 text-left transition-all ${
                      active
                        ? 'border-[#4ADE80] bg-[#19231C] shadow-[0_0_0_1px_rgba(74,222,128,0.2)]'
                        : 'border-white/8 bg-[#18181B] hover:border-white/20 hover:bg-[#1D1D21]'
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span
                        style={{ backgroundColor: bg }}
                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-xs font-extrabold text-[#111] shadow-inner"
                      >
                        {getInitials(b.business_name)}
                      </span>
                      <div className="min-w-0">
                        <div className="truncate text-xs font-bold text-white">
                          {b.business_name}
                        </div>
                        <div className="mt-0.5 flex items-center gap-1.5 truncate text-[11px]">
                          <span className="text-zinc-400">{dist} km</span>
                          <span className="text-zinc-600">&bull;</span>
                          <span className="truncate font-medium text-[#4ADE80]">
                            {b.locality} &middot; {b.lem_suitability ?? 'Fit'}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex shrink-0 flex-col items-center gap-1.5">
                      <ShieldCheck
                        className={`h-3.5 w-3.5 ${
                          active ? 'text-[#4ADE80]' : 'text-zinc-500'
                        }`}
                      />
                      <CheckCircle2
                        className={`h-3.5 w-3.5 ${
                          active ? 'text-[#4ADE80]' : 'text-zinc-600'
                        }`}
                      />
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </aside>

        {/* Right Live Map */}
        <main
          className={`${
            mobileTab === 'map' ? 'relative flex-1' : 'hidden'
          } bg-[#111113] md:relative md:block md:flex-1`}
        >
          <div ref={mapContainerRef} className="h-full w-full" />

          {/* Floating Top HUD */}
          <div className="pointer-events-none absolute left-4 right-4 top-4 z-[900] flex items-center justify-between gap-2">
            <div className="pointer-events-auto inline-flex items-center gap-2 rounded-full border border-white/12 bg-[#18181B]/90 px-3.5 py-1.5 text-[11px] font-semibold text-zinc-200 shadow-lg backdrop-blur-md">
              <span className="h-2 w-2 rounded-full bg-[#4ADE80]" />
              <span>{filtered.length} Live Pins</span>
              <span className="text-zinc-600">|</span>
              <span className="text-zinc-400">KP2 &amp; Noida</span>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={requestMyLocation}
                className="pointer-events-auto inline-flex items-center gap-1.5 rounded-full border border-white/12 bg-[#18181B]/90 px-3 py-1.5 text-[11px] font-bold text-zinc-200 shadow-lg backdrop-blur-md transition-colors hover:border-[#4ADE80]/60 hover:text-white"
              >
                <Navigation className="h-3.5 w-3.5 text-[#4ADE80]" />
                {userLocation ? 'My GPS' : 'Use My Location'}
              </button>
              <button
                type="button"
                onClick={() => {
                  mapRef.current?.flyTo(KP2_CENTER, 13, { duration: 0.6 });
                }}
                className="pointer-events-auto inline-flex items-center gap-1.5 rounded-full border border-white/12 bg-[#18181B]/90 px-3 py-1.5 text-[11px] font-bold text-zinc-200 shadow-lg backdrop-blur-md transition-colors hover:border-[#4ADE80]/60 hover:text-white"
              >
                <Crosshair className="h-3.5 w-3.5 text-[#4ADE80]" />
                KP2
              </button>
            </div>
          </div>

          {/* Floating Dark Detail Card */}
          {selected && (
            <div className="absolute bottom-4 left-4 right-4 z-[1000] mx-auto max-w-[420px] rounded-2xl border border-white/12 bg-[#18181B]/95 p-4 text-white shadow-2xl backdrop-blur-md md:bottom-6 md:left-6 md:right-auto">
              <div className="flex items-start gap-3">
                <span
                  style={{ backgroundColor: selectedAvatarColor }}
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-xs font-extrabold text-[#111] shadow"
                >
                  {getInitials(selected.business_name)}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <h2 className="truncate text-sm font-bold text-white">
                      {selected.business_name}
                    </h2>
                    <button
                      type="button"
                      onClick={() => setSelected(null)}
                      aria-label="Close detail card"
                      className="rounded-full p-1 text-zinc-400 hover:bg-white/10 hover:text-white"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <div className="mt-0.5 flex items-center gap-1.5 text-[11px]">
                    <span className="text-zinc-400">
                      {selectedDistKm} km{routeMeta ? ` · ${routeMeta.durationMin} min` : ''}
                    </span>
                    <span className="text-zinc-600">&bull;</span>
                    <span className="truncate font-medium text-[#4ADE80]">
                      {selected.locality} &middot; {selected.lem_suitability ?? 'Qualified'}
                    </span>
                  </div>
                </div>
              </div>

              {/* 3 Compact Pills matching outletbuddy metric bar */}
              <div className="mt-3 grid grid-cols-3 gap-2 text-[11px]">
                <div className="rounded-xl border border-white/10 bg-white/5 px-2.5 py-1.5 text-center">
                  <div className="text-[10px] text-zinc-400">Field Score</div>
                  <div className="font-bold text-white tabular-nums">
                    {Math.round(selected.founder_field_score ?? 0)}
                  </div>
                </div>
                <div className="rounded-xl border border-white/10 bg-white/5 px-2.5 py-1.5 text-center">
                  <div className="text-[10px] text-zinc-400">Paid Prob</div>
                  <div className="font-bold text-[#4ADE80] tabular-nums">
                    {Math.round((selected.paid_project_probability ?? 0) * 100)}%
                  </div>
                </div>
                <div className="rounded-xl border border-white/10 bg-white/5 px-2.5 py-1.5 text-center">
                  <div className="text-[10px] text-zinc-400">Evidence</div>
                  <div className="truncate font-bold text-white">
                    {selected.evidence_quality ?? 'Verified'}
                  </div>
                </div>
              </div>

              <div className="mt-3 flex items-center gap-1.5 text-xs font-bold text-white">
                <Sparkles className="h-3.5 w-3.5 shrink-0 text-[#4ADE80]" />
                <span className="truncate">
                  {selected.category}
                  {selected.subcategory ? ` · ${selected.subcategory}` : ''}
                </span>
              </div>

              <ul className="mt-1.5 space-y-1 text-[11px] leading-relaxed text-zinc-400">
                <li className="line-clamp-2">
                  &bull; {selected.operational_profile}
                </li>
                <li className="truncate text-zinc-500">
                  &bull; {selected.address}
                </li>
              </ul>

              <div className="mt-3.5 flex gap-2">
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
                  className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-white/10 py-2.5 text-xs font-bold text-white transition-colors hover:bg-[#4ADE80] hover:text-[#111]"
                >
                  <ClipboardPlus className="h-3.5 w-3.5" />
                  Start BTNA Survey
                </button>
                <a
                  href={`https://www.google.com/maps/search/?api=1&query=${selected.latitude},${selected.longitude}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center justify-center gap-1 rounded-xl border border-white/12 px-3 py-2.5 text-xs font-bold text-zinc-300 transition-colors hover:bg-white/10 hover:text-white"
                >
                  Maps <ExternalLink className="h-3 w-3" />
                </a>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
