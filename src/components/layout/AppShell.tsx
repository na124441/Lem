import React, { useState } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  Building2,
  ClipboardPlus,
  History,
  LayoutDashboard,
  Lightbulb,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  RefreshCw,
  Settings,
  Sun,
} from 'lucide-react';
import { useLem } from '@/context/LemContext';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/Primitives';

const NAV_ITEMS = [
  {
    to: '/',
    label: 'Overview',
    icon: LayoutDashboard,
    iconColor: 'text-blue-600 dark:text-blue-400',
    activeBg: 'bg-blue-50 text-blue-900 dark:bg-blue-950/60 dark:text-blue-100',
  },
  {
    to: '/businesses',
    label: 'Businesses',
    icon: Building2,
    iconColor: 'text-teal-600 dark:text-teal-400',
    activeBg: 'bg-teal-50 text-teal-900 dark:bg-teal-950/60 dark:text-teal-100',
  },
  {
    to: '/survey/new',
    label: 'New Survey',
    icon: ClipboardPlus,
    iconColor: 'text-emerald-600 dark:text-emerald-400',
    activeBg: 'bg-emerald-50 text-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-100',
  },
  {
    to: '/problems',
    label: 'Problems',
    icon: AlertCircle,
    iconColor: 'text-rose-600 dark:text-rose-400',
    activeBg: 'bg-rose-50 text-rose-900 dark:bg-rose-950/60 dark:text-rose-100',
  },
  {
    to: '/opportunities',
    label: 'Opportunities',
    icon: Lightbulb,
    iconColor: 'text-violet-600 dark:text-violet-400',
    activeBg: 'bg-violet-50 text-violet-900 dark:bg-violet-950/60 dark:text-violet-100',
  },
  {
    to: '/history',
    label: 'Survey History',
    icon: History,
    iconColor: 'text-amber-600 dark:text-amber-400',
    activeBg: 'bg-amber-50 text-amber-900 dark:bg-amber-950/60 dark:text-amber-100',
  },
  {
    to: '/settings',
    label: 'Settings',
    icon: Settings,
    iconColor: 'text-zinc-600 dark:text-zinc-400',
    activeBg: 'bg-stone-100 text-zinc-900 dark:bg-zinc-800 dark:text-zinc-100',
  },
];

const MOBILE_NAV_ITEMS = [
  { to: '/', label: 'Overview', icon: LayoutDashboard, color: 'text-blue-600 dark:text-blue-400' },
  { to: '/businesses', label: 'Directory', icon: Building2, color: 'text-teal-600 dark:text-teal-400' },
  { to: '/survey/new', label: 'New', icon: ClipboardPlus, color: 'text-emerald-600 dark:text-emerald-400' },
  { to: '/problems', label: 'Problems', icon: AlertCircle, color: 'text-rose-600 dark:text-rose-400' },
  { to: '/settings', label: 'Settings', icon: Settings, color: 'text-violet-600 dark:text-violet-400' },
];

const ROUTE_TITLES: Record<string, string> = {
  '/': 'Overview',
  '/businesses': 'Businesses',
  '/survey/new': 'New BTNA Assessment',
  '/problems': 'Problems',
  '/opportunities': 'Engineering Opportunities',
  '/history': 'Survey History',
  '/settings': 'Settings',
};

export function AppShell({ children }: { children: React.ReactNode }) {
  const [collapsed, setCollapsed] = useState(false);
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
        ? 'Resume Assessment'
        : 'LEM Field');

  const renderSyncIndicator = () => {
    if (!isOnline || syncState === 'offline') {
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-[11px] font-semibold text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/40 dark:text-amber-300">
          <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
          Offline{pendingSyncCount > 0 ? ` (${pendingSyncCount})` : ''}
        </span>
      );
    }
    if (syncState === 'syncing') {
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full border border-blue-200 bg-blue-50 px-2.5 py-1 text-[11px] font-semibold text-blue-700 dark:border-blue-900/60 dark:bg-blue-950/40 dark:text-blue-300">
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
          className="inline-flex items-center gap-1.5 rounded-full border border-rose-200 bg-rose-50 px-2.5 py-1 text-[11px] font-semibold text-rose-700 hover:bg-rose-100 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300"
        >
          <span
            className={cn(
              'h-1.5 w-1.5 rounded-full',
              syncState === 'error' ? 'bg-rose-500' : 'bg-blue-600'
            )}
          />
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
        className={cn(
          'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold',
          syncState === 'synced'
            ? 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300'
            : 'border-teal-200 bg-teal-50 text-teal-700 dark:border-teal-900/60 dark:bg-teal-950/40 dark:text-teal-300'
        )}
      >
        <span
          className={cn(
            'h-1.5 w-1.5 rounded-full',
            syncState === 'synced' ? 'bg-emerald-500' : 'bg-teal-500'
          )}
        />
        {syncState === 'synced' ? 'Synced' : 'Local DB'}
      </span>
    );
  };

  return (
    <div className="flex min-h-screen w-full overflow-x-hidden">
      {/* Desktop Sidebar */}
      <aside
        className={cn(
          'hidden md:flex md:flex-col md:border-r md:border-stone-200 md:bg-white transition-all duration-150 dark:border-zinc-800 dark:bg-zinc-950',
          collapsed ? 'md:w-[68px]' : 'md:w-60'
        )}
      >
        <div className="flex h-14 items-center justify-between border-b border-stone-200 px-3.5 dark:border-zinc-800">
          {!collapsed && (
            <div className="flex items-center gap-2.5">
              <img src="/favicon.svg" alt="LEM" className="h-7 w-7 rounded-md" />
              <div className="leading-none">
                <span className="text-sm font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
                  LEM
                </span>
                <span className="ml-1.5 rounded-full bg-blue-50 px-2 py-0.5 text-[10px] font-bold text-blue-700 dark:bg-blue-950 dark:text-blue-300">
                  KP2
                </span>
              </div>
            </div>
          )}
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="rounded-lg p-1.5 text-zinc-500 hover:bg-stone-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-900 dark:hover:text-zinc-100"
          >
            {collapsed ? (
              <PanelLeftOpen className="h-4 w-4" />
            ) : (
              <PanelLeftClose className="h-4 w-4" />
            )}
          </button>
        </div>

        <nav className="flex-1 space-y-1 p-2.5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) =>
                  cn(
                    'flex h-9.5 items-center gap-2.5 rounded-lg px-2.5 text-[13px] font-semibold transition-colors',
                    isActive
                      ? item.activeBg
                      : 'text-zinc-600 hover:bg-stone-100/70 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-900 dark:hover:text-zinc-200'
                  )
                }
              >
                <Icon className={cn('h-4 w-4 shrink-0', item.iconColor)} />
                {!collapsed && <span className="truncate">{item.label}</span>}
              </NavLink>
            );
          })}
        </nav>

        {!collapsed && drafts.length > 0 && (
          <div className="m-2.5 rounded-xl border border-amber-200 bg-amber-50/70 p-3 text-xs dark:border-amber-900/50 dark:bg-amber-950/30">
            <div className="font-semibold text-amber-900 dark:text-amber-200">
              {drafts.length} unfinished draft{drafts.length > 1 ? 's' : ''}
            </div>
            <button
              type="button"
              onClick={() => navigate(`/survey/draft/${drafts[0].id}`)}
              className="mt-1 text-[11px] font-semibold text-amber-700 hover:underline dark:text-amber-300"
            >
              Resume latest →
            </button>
          </div>
        )}
      </aside>

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-3 border-b border-stone-200 bg-white/90 px-4 backdrop-blur-sm dark:border-zinc-800 dark:bg-zinc-950/90 md:px-6">
          <div className="flex items-center gap-2.5 min-w-0">
            <img src="/favicon.svg" alt="LEM" className="h-6 w-6 rounded-md md:hidden" />
            <span className="truncate text-sm font-bold text-zinc-900 dark:text-zinc-100">
              {pageTitle}
            </span>
            <span className="hidden sm:inline-block text-stone-300 dark:text-zinc-700">·</span>
            <span className="hidden sm:inline-block truncate text-xs font-medium text-teal-700 dark:text-teal-400">
              Knowledge Park 2, Greater Noida
            </span>
          </div>

          <div className="flex items-center gap-2">
            {renderSyncIndicator()}
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-stone-200 bg-white text-amber-600 hover:bg-stone-50 dark:border-zinc-800 dark:bg-zinc-900 dark:text-amber-400"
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
                <Plus className="h-3.5 w-3.5" />
                Start BTNA
              </Button>
            )}
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-5 pb-24 md:px-6 md:py-6 md:pb-10">
          {children}
        </main>

        {/* Mobile Bottom Bar */}
        {!isSurveyWizard && (
          <nav className="fixed bottom-0 left-0 right-0 z-40 grid grid-cols-5 border-t border-stone-200 bg-white/95 backdrop-blur-md md:hidden dark:border-zinc-800 dark:bg-zinc-950/95 pb-[env(safe-area-inset-bottom)]">
            {MOBILE_NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === '/'}
                  className={({ isActive }) =>
                    cn(
                      'relative flex flex-col items-center justify-center gap-0.5 py-2 text-[10px] font-semibold transition-colors',
                      isActive ? item.color : 'text-zinc-500 dark:text-zinc-400'
                    )
                  }
                >
                  {({ isActive }) => (
                    <>
                      {isActive && (
                        <span className="absolute top-0 left-3 right-3 h-0.5 rounded-full bg-current" />
                      )}
                      <Icon className="h-4 w-4" />
                      <span>{item.label}</span>
                    </>
                  )}
                </NavLink>
              );
            })}
          </nav>
        )}
      </div>
    </div>
  );
}
