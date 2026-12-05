import React, { useState } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  Building2,
  ChevronLeft,
  ChevronRight,
  ClipboardPlus,
  Cloud,
  CloudOff,
  History,
  LayoutDashboard,
  Lightbulb,
  RefreshCw,
  Settings,
  WifiOff,
} from 'lucide-react';
import { useLem } from '@/context/LemContext';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/Primitives';

const NAV_ITEMS = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/businesses', label: 'Businesses', icon: Building2 },
  { to: '/survey/new', label: 'New Survey', icon: ClipboardPlus },
  { to: '/problems', label: 'Problems', icon: AlertTriangle },
  { to: '/opportunities', label: 'Opportunities', icon: Lightbulb },
  { to: '/history', label: 'Survey History', icon: History },
  { to: '/settings', label: 'Settings', icon: Settings },
];

const MOBILE_NAV_ITEMS = [
  { to: '/', label: 'Home', icon: LayoutDashboard },
  { to: '/businesses', label: 'Businesses', icon: Building2 },
  { to: '/survey/new', label: 'Survey', icon: ClipboardPlus },
  { to: '/problems', label: 'Problems', icon: AlertTriangle },
  { to: '/settings', label: 'More', icon: Settings },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const [collapsed, setCollapsed] = useState(false);
  const { syncState, pendingSyncCount, isOnline, triggerSync, drafts } = useLem();
  const navigate = useNavigate();
  const location = useLocation();

  const isSurveyWizard = location.pathname.startsWith('/survey');

  const syncBadge = () => {
    if (!isOnline || syncState === 'offline') {
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-1 text-xs font-medium text-amber-300">
          <WifiOff className="h-3.5 w-3.5" />
          Offline{pendingSyncCount > 0 ? ` (${pendingSyncCount})` : ''}
        </span>
      );
    }
    if (syncState === 'syncing') {
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-500/30 bg-indigo-500/10 px-2.5 py-1 text-xs font-medium text-indigo-300">
          <RefreshCw className="h-3.5 w-3.5 animate-spin" />
          Syncing...
        </span>
      );
    }
    if (syncState === 'pending') {
      return (
        <button
          type="button"
          onClick={() => void triggerSync()}
          className="inline-flex items-center gap-1.5 rounded-full border border-indigo-500/30 bg-indigo-500/10 px-2.5 py-1 text-xs font-medium text-indigo-300 hover:bg-indigo-500/20"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          {pendingSyncCount} Pending
        </button>
      );
    }
    if (syncState === 'error') {
      return (
        <button
          type="button"
          onClick={() => void triggerSync()}
          className="inline-flex items-center gap-1.5 rounded-full border border-rose-500/30 bg-rose-500/10 px-2.5 py-1 text-xs font-medium text-rose-300"
        >
          <CloudOff className="h-3.5 w-3.5" />
          Retry Sync
        </button>
      );
    }
    if (syncState === 'local-only') {
      return (
        <span
          title="IndexedDB local persistence active. Configure Supabase in Settings to enable cloud sync."
          className="inline-flex items-center gap-1.5 rounded-full border border-slate-700 bg-slate-800/70 px-2.5 py-1 text-xs font-medium text-slate-300 [.light_&]:border-slate-300 [.light_&]:bg-slate-100 [.light_&]:text-slate-700"
        >
          <Cloud className="h-3.5 w-3.5 text-slate-400" />
          Local DB
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-xs font-medium text-emerald-300">
        <Cloud className="h-3.5 w-3.5" />
        Synced
      </span>
    );
  };

  return (
    <div className="flex min-h-screen w-full overflow-x-hidden">
      {/* Desktop Collapsible Sidebar */}
      <aside
        className={cn(
          'hidden md:flex md:flex-col md:border-r md:border-slate-800/80 md:bg-slate-950/90 transition-all duration-200 [.light_&]:border-slate-200 [.light_&]:bg-white',
          collapsed ? 'md:w-[72px]' : 'md:w-64'
        )}
      >
        <div className="flex h-16 items-center justify-between border-b border-slate-800/80 px-4 [.light_&]:border-slate-200">
          {!collapsed && (
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-sm font-bold text-white">
                L
              </div>
              <div className="leading-tight">
                <div className="text-sm font-semibold tracking-tight">LEM</div>
                <div className="text-[11px] text-slate-400">KP2 Field BTNA</div>
              </div>
            </div>
          )}
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-slate-100 [.light_&]:hover:bg-slate-100 [.light_&]:hover:text-slate-900"
          >
            {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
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
                    'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors',
                    isActive
                      ? 'bg-indigo-600/15 text-indigo-400 border border-indigo-500/25 [.light_&]:bg-indigo-50 [.light_&]:text-indigo-700'
                      : 'text-slate-400 hover:bg-slate-900 hover:text-slate-100 [.light_&]:text-slate-600 [.light_&]:hover:bg-slate-100 [.light_&]:hover:text-slate-900'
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
          <div className="m-3 rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-xs">
            <div className="font-medium text-amber-300">
              {drafts.length} Draft{drafts.length > 1 ? 's' : ''} Saved
            </div>
            <button
              type="button"
              onClick={() => navigate(`/survey/draft/${drafts[0].id}`)}
              className="mt-1 text-indigo-400 underline hover:text-indigo-300"
            >
              Resume latest draft
            </button>
          </div>
        )}
      </aside>

      {/* Main Content Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Navigation Bar */}
        <header className="sticky top-0 z-30 flex h-14 md:h-16 items-center justify-between gap-3 border-b border-slate-800/80 bg-slate-950/90 px-4 backdrop-blur-md [.light_&]:border-slate-200 [.light_&]:bg-white/95">
          <div className="flex items-center gap-2.5 md:hidden">
            <div className="flex h-7 w-7 items-center justify-center rounded-md bg-indigo-600 text-xs font-bold text-white">
              L
            </div>
            <span className="text-sm font-semibold tracking-tight">LEM Field</span>
          </div>

          <div className="hidden md:flex items-center gap-2 text-xs text-slate-400">
            <span className="font-medium text-slate-300 [.light_&]:text-slate-700">
              Knowledge Park 2 (KP2), Greater Noida
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            {syncBadge()}
            {!isSurveyWizard && (
              <Button
                size="sm"
                onClick={() => navigate('/survey/new')}
                className="hidden sm:inline-flex"
              >
                <ClipboardPlus className="h-4 w-4" />
                + Start New BTNA
              </Button>
            )}
          </div>
        </header>

        {/* Main Workspace */}
        <main className="flex-1 px-4 py-5 pb-24 md:px-6 md:py-6 md:pb-8 max-w-7xl w-full mx-auto">
          {children}
        </main>

        {/* Mobile Bottom Navigation */}
        {!isSurveyWizard && (
          <nav className="fixed bottom-0 left-0 right-0 z-40 grid grid-cols-5 border-t border-slate-800 bg-slate-950/95 backdrop-blur-md md:hidden [.light_&]:border-slate-200 [.light_&]:bg-white/95 pb-[env(safe-area-inset-bottom)]">
            {MOBILE_NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === '/'}
                  className={({ isActive }) =>
                    cn(
                      'flex flex-col items-center justify-center gap-1 py-2.5 text-[11px] font-medium transition-colors',
                      isActive
                        ? 'text-indigo-400 [.light_&]:text-indigo-600'
                        : 'text-slate-400 [.light_&]:text-slate-600'
                    )
                  }
                >
                  <Icon className="h-5 w-5" />
                  <span>{item.label}</span>
                </NavLink>
              );
            })}
          </nav>
        )}
      </div>
    </div>
  );
}
