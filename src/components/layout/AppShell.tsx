import React, { useState } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  Building2,
  ClipboardPlus,
  Globe,
  History,
  LayoutDashboard,
  Lightbulb,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Radar,
  RefreshCw,
  Send,
  Settings,
  Sun,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useLem } from '@/context/LemContext';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/Primitives';

const NAV_ITEMS = [
  { to: '/admin', label: 'LEM Admin Center', icon: LayoutDashboard },
  { to: '/studio', label: 'BTNA Studio', icon: LayoutDashboard },
  { to: '/studio/businesses', label: 'Businesses', icon: Building2 },
  { to: '/studio/survey/new', label: 'New Survey', icon: ClipboardPlus },
  { to: '/studio/problems', label: 'Problems', icon: AlertCircle },
  { to: '/studio/opportunities', label: 'Opportunities', icon: Lightbulb },
  { to: '/studio/publish', label: 'Publish Queue', icon: Send },
  { to: '/studio/intelligence', label: 'Prospect Intel', icon: Radar, adminOnly: true },
  { to: '/studio/map', label: 'Business Map', icon: Globe, adminOnly: true },
  { to: '/studio/history', label: 'Survey History', icon: History },
  { to: '/studio/settings', label: 'Settings', icon: Settings },
  { to: '/', label: 'Public Marketplace', icon: Globe },
];

const ROUTE_TITLES: Record<string, string> = {
  '/studio': 'BTNA Studio',
  '/studio/businesses': 'Businesses',
  '/studio/survey/new': 'New BTNA',
  '/studio/problems': 'Problems',
  '/studio/opportunities': 'Opportunities',
  '/studio/publish': 'Publish Queue',
  '/studio/intelligence': 'Private Prospect Intel',
  '/studio/history': 'History & Drafts',
  '/studio/settings': 'Settings',
};

export function AppShell({ children }: { children: React.ReactNode }) {
  const [collapsed, setCollapsed] = useState(false);
  const { profile } = useAuth();
  const { syncState, pendingSyncCount, isOnline, triggerSync, drafts, theme, toggleTheme } =
    useLem();
  const navigate = useNavigate();
  const location = useLocation();

  const isSurveyWizard = location.pathname.startsWith('/survey');
  const pageTitle =
    ROUTE_TITLES[location.pathname] ??
    (location.pathname.startsWith('/businesses/')
      ? 'Business Profile'
      : location.pathname.startsWith('/survey/draft/')
        ? 'Resume BTNA'
        : 'LEM Studio');

  const renderSyncIndicator = () => {
    if (!isOnline || syncState === 'offline') {
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FACC15] px-2.5 py-1 text-[11px] font-bold text-[#111310]">
          <span className="h-1.5 w-1.5 rounded-full bg-[#111310]" />
          Offline{pendingSyncCount > 0 ? ` (${pendingSyncCount})` : ''}
        </span>
      );
    }
    if (syncState === 'syncing') {
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#CBE6D4] px-2.5 py-1 text-[11px] font-bold text-[#111310]">
          <RefreshCw className="h-3 w-3 animate-spin" />
          Syncing
        </span>
      );
    }
    if (syncState === 'pending' || syncState === 'error') {
      return (
        <button
          type="button"
          onClick={() => void triggerSync()}
          className={cn(
            'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold',
            syncState === 'error'
              ? 'bg-[#EF4444] text-white'
              : 'bg-[#FACC15] text-[#111310]'
          )}
        >
          {syncState === 'error' ? 'Retry sync' : `${pendingSyncCount} pending`}
        </button>
      );
    }
    return (
      <span
        title={
          syncState === 'local-only'
            ? 'Saved locally in IndexedDB. Connect Supabase in Settings for cloud sync.'
            : 'Synced with Supabase'
        }
        className="inline-flex items-center gap-1.5 rounded-full border border-black/10 bg-white px-2.5 py-1 text-[11px] font-bold text-[#111310] dark:border-white/12 dark:bg-[#1B1E19] dark:text-[#CBE6D4]"
      >
        <span
          className={cn(
            'h-1.5 w-1.5 rounded-full',
            syncState === 'synced' ? 'bg-[#CCF033]' : 'bg-[#22C55E]'
          )}
        />
        {syncState === 'synced' ? 'Synced' : 'Local DB'}
      </span>
    );
  };

  return (
    <div className="cad-grid-bg flex min-h-screen w-full overflow-x-hidden">
      {/* Desktop Sidebar */}
      <aside
        className={cn(
          'hidden md:flex md:flex-col md:border-r md:border-black/10 md:bg-white transition-all duration-150 dark:border-white/10 dark:bg-[#111310]',
          collapsed ? 'md:w-[72px]' : 'md:w-60'
        )}
      >
        <div className="flex h-15 items-center justify-between border-b border-black/10 px-3.5 dark:border-white/10">
          {!collapsed && (
            <div className="flex items-center gap-2.5">
              <img src="/favicon.svg" alt="LEM" className="h-8 w-8 rounded-lg" />
              <div className="leading-none">
                <span className="text-sm font-bold tracking-tight">LEM</span>
                <span className="ml-1.5 rounded-full bg-[#CBE6D4] px-2 py-0.5 text-[10px] font-bold text-[#111310]">
                  KP2
                </span>
              </div>
            </div>
          )}
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="rounded-full p-2 text-zinc-500 hover:bg-black/5 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-white/10 dark:hover:text-white"
          >
            {collapsed ? (
              <PanelLeftOpen className="h-4 w-4" />
            ) : (
              <PanelLeftClose className="h-4 w-4" />
            )}
          </button>
        </div>

        <nav className="flex-1 space-y-1 p-2.5">
          {NAV_ITEMS.filter(
            (item) => !item.adminOnly || profile?.role === 'survey_admin'
          ).map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) =>
                  cn(
                    'flex h-10 items-center gap-2.5 rounded-full px-3 text-[13px] font-bold transition-colors',
                    isActive
                      ? 'bg-[#CBE6D4] text-[#111310]'
                      : 'text-zinc-600 hover:bg-black/5 hover:text-zinc-950 dark:text-zinc-400 dark:hover:bg-white/8 dark:hover:text-white'
                  )
                }
              >
                <Icon className="h-4 w-4 shrink-0" />
                {!collapsed && <span className="truncate">{item.label}</span>}
              </NavLink>
            );
          })}
        </nav>

        {!collapsed && drafts.length > 0 && (
          <div className="m-3 rounded-2xl border border-[#eab308]/30 bg-[#FACC15]/15 p-3 text-xs">
            <div className="font-bold text-amber-900 dark:text-[#FACC15]">
              {drafts.length} unfinished draft{drafts.length > 1 ? 's' : ''}
            </div>
            <button
              type="button"
              onClick={() => navigate(`/survey/draft/${drafts[0].id}`)}
              className="mt-1 text-[11px] font-bold underline text-amber-900 dark:text-white"
            >
              Resume latest →
            </button>
          </div>
        )}
      </aside>

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-15 items-center justify-between gap-3 border-b border-black/10 bg-white/85 px-4 backdrop-blur-md dark:border-white/10 dark:bg-[#0D0F0B]/90 md:px-6">
          <div className="flex items-center gap-2.5 min-w-0">
            <img src="/favicon.svg" alt="LEM" className="h-7 w-7 rounded-lg md:hidden" />
            <span className="truncate text-sm font-bold">{pageTitle}</span>
            <span className="hidden sm:inline-block rounded-full bg-[#CBE6D4]/20 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 dark:text-[#CBE6D4]">
              KP2 · Greater Noida
            </span>
          </div>

          <div className="flex items-center gap-2">
            {renderSyncIndicator()}
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-black/10 bg-white text-zinc-700 hover:bg-zinc-100 dark:border-white/12 dark:bg-[#1B1E19] dark:text-[#FACC15]"
            >
              {theme === 'dark' ? (
                <Sun className="h-3.5 w-3.5" />
              ) : (
                <Moon className="h-3.5 w-3.5" />
              )}
            </button>
            {!isSurveyWizard && (
              <Button
                size="sm"
                variant="accent"
                onClick={() => navigate('/survey/new')}
                className="hidden sm:inline-flex"
              >
                <Plus className="h-3.5 w-3.5 stroke-[2.5]" />
                Start BTNA
              </Button>
            )}
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-5 pb-28 md:px-6 md:py-6 md:pb-10">
          {children}
        </main>

        {/* ToyCad Floating Pill Bottom Dock (Mobile) */}
        {!isSurveyWizard && (
          <div className="fixed bottom-3 left-3 right-3 z-40 mx-auto max-w-md md:hidden pb-[env(safe-area-inset-bottom)]">
            <nav className="flex items-center justify-between rounded-full border border-white/12 bg-[#161814]/95 px-2.5 py-1.5 shadow-2xl backdrop-blur-md">
              <NavLink
                to="/studio"
                end
                aria-label="Studio Overview"
                className={({ isActive }) =>
                  cn(
                    'flex h-10 w-10 items-center justify-center rounded-full transition-colors',
                    isActive
                      ? 'bg-[#CBE6D4] text-[#111310]'
                      : 'bg-[#232620] text-zinc-400 hover:text-white'
                  )
                }
              >
                <LayoutDashboard className="h-4 w-4" />
              </NavLink>

              <NavLink
                to="/studio/businesses"
                aria-label="Businesses"
                className={({ isActive }) =>
                  cn(
                    'flex h-10 w-10 items-center justify-center rounded-full transition-colors',
                    isActive
                      ? 'bg-[#CBE6D4] text-[#111310]'
                      : 'bg-[#232620] text-zinc-400 hover:text-white'
                  )
                }
              >
                <Building2 className="h-4 w-4" />
              </NavLink>

              {/* Signature White Central Plus Button */}
              <button
                type="button"
                aria-label="Start New BTNA"
                onClick={() => navigate('/studio/survey/new')}
                className="flex h-11 w-11 items-center justify-center rounded-full bg-white text-[#111310] shadow-md transition-transform active:scale-95"
              >
                <Plus className="h-5 w-5 stroke-[2.5]" />
              </button>

              <NavLink
                to="/studio/publish"
                aria-label="Publish Queue"
                className={({ isActive }) =>
                  cn(
                    'flex h-10 w-10 items-center justify-center rounded-full transition-colors',
                    isActive
                      ? 'bg-[#CBE6D4] text-[#111310]'
                      : 'bg-[#232620] text-zinc-400 hover:text-white'
                  )
                }
              >
                <Send className="h-4 w-4" />
              </NavLink>

              <NavLink
                to="/studio/settings"
                aria-label="Settings"
                className={({ isActive }) =>
                  cn(
                    'flex h-10 w-10 items-center justify-center rounded-full transition-colors',
                    isActive
                      ? 'bg-[#CBE6D4] text-[#111310]'
                      : 'bg-[#232620] text-zinc-400 hover:text-white'
                  )
                }
              >
                <Settings className="h-4 w-4" />
              </NavLink>
            </nav>
          </div>
        )}
      </div>
    </div>
  );
}
