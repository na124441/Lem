import React, { useState } from 'react';
import {
  Database,
  Download,
  LogIn,
  LogOut,
  Moon,
  RefreshCw,
  Sun,
  Trash2,
} from 'lucide-react';
import { useLem } from '@/context/LemContext';
import { getSupabaseClient } from '@/db/supabaseClient';
import {
  exportBusinessesToExcel,
  exportProblemsAndOpportunities,
} from '@/services/exportService';
import { Badge, Button, Card, FieldLabel, inputBaseClass } from '@/components/ui/Primitives';

export function SettingsPage() {
  const {
    theme,
    toggleTheme,
    supabaseConfigured,
    user,
    signOut,
    syncState,
    pendingSyncCount,
    triggerSync,
    loadSeedData,
    resetLocalData,
    businesses,
    surveys,
    problems,
    financials,
    opportunities,
    followups,
  } = useLem();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authMsg, setAuthMsg] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(false);

  const handleAuth = async (mode: 'signin' | 'signup') => {
    const supabase = getSupabaseClient();
    if (!supabase) return;
    setAuthLoading(true);
    setAuthMsg(null);
    try {
      const res =
        mode === 'signin'
          ? await supabase.auth.signInWithPassword({ email, password })
          : await supabase.auth.signUp({ email, password });
      if (res.error) {
        setAuthMsg(res.error.message);
      } else {
        setAuthMsg(
          mode === 'signup'
            ? 'Account created. Check your email if confirmation is enabled.'
            : 'Signed in successfully.'
        );
      }
    } finally {
      setAuthLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-zinc-950 dark:text-zinc-50">
          Settings & Sync
        </h1>
        <p className="text-xs text-zinc-500 dark:text-zinc-400">
          Manage appearance, Supabase authentication, offline sync, and data exports.
        </p>
      </div>

      {/* Appearance */}
      <Card className="flex items-center justify-between gap-3">
        <div>
          <div className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
            Appearance
          </div>
          <div className="text-xs text-zinc-500 dark:text-zinc-400">
            Light mode is tuned for outdoor readability; switch to dark charcoal anytime.
          </div>
        </div>
        <Button variant="secondary" size="sm" onClick={toggleTheme}>
          {theme === 'dark' ? (
            <>
              <Sun className="h-3.5 w-3.5" />
              Light
            </>
          ) : (
            <>
              <Moon className="h-3.5 w-3.5" />
              Dark
            </>
          )}
        </Button>
      </Card>

      {/* Cloud Sync & Supabase Auth */}
      <Card className="space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
              Supabase Cloud Sync & Auth
            </div>
            <div className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
              {supabaseConfigured
                ? 'Connected to Supabase project.'
                : 'Running in Local IndexedDB mode. Add VITE_SUPABASE_URL & VITE_SUPABASE_ANON_KEY to .env to enable cloud sync.'}
            </div>
          </div>
          <Badge variant={supabaseConfigured ? 'success' : 'neutral'}>
            {syncState}
            {pendingSyncCount > 0 ? ` (${pendingSyncCount})` : ''}
          </Badge>
        </div>

        {supabaseConfigured && (
          <>
            {user ? (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-zinc-200 bg-zinc-50 px-3 py-2.5 text-xs dark:border-zinc-800 dark:bg-zinc-950">
                <div>
                  Signed in as <strong>{user.email}</strong>
                </div>
                <div className="flex gap-2">
                  <Button size="sm" variant="secondary" onClick={() => void triggerSync()}>
                    <RefreshCw className="h-3.5 w-3.5" />
                    Sync Now
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => void signOut()}>
                    <LogOut className="h-3.5 w-3.5" />
                    Sign Out
                  </Button>
                </div>
              </div>
            ) : (
              <form
                onSubmit={(e: React.FormEvent) => {
                  e.preventDefault();
                  void handleAuth('signin');
                }}
                className="space-y-3 border-t border-zinc-100 pt-3 dark:border-zinc-800"
              >
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <FieldLabel>Surveyor Email</FieldLabel>
                    <input
                      type="email"
                      required
                      className={inputBaseClass}
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                    />
                  </div>
                  <div>
                    <FieldLabel>Password</FieldLabel>
                    <input
                      type="password"
                      required
                      className={inputBaseClass}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                    />
                  </div>
                </div>
                {authMsg && (
                  <p className="text-xs text-blue-600 dark:text-blue-400">{authMsg}</p>
                )}
                <div className="flex gap-2">
                  <Button type="submit" size="sm" disabled={authLoading}>
                    <LogIn className="h-3.5 w-3.5" />
                    Sign In
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    disabled={authLoading}
                    onClick={() => void handleAuth('signup')}
                  >
                    Create Account
                  </Button>
                </div>
              </form>
            )}
          </>
        )}
      </Card>

      {/* Data Export */}
      <Card className="space-y-3">
        <div className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
          Export Field Data
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            size="sm"
            variant="secondary"
            onClick={() => exportBusinessesToExcel(businesses, surveys, problems, 'xlsx')}
          >
            <Download className="h-3.5 w-3.5 text-emerald-600" />
            Businesses (.xlsx)
          </Button>
          <Button
            size="sm"
            variant="secondary"
            onClick={() =>
              exportProblemsAndOpportunities(
                businesses,
                surveys,
                problems,
                financials,
                opportunities,
                followups,
                'xlsx'
              )
            }
          >
            <Download className="h-3.5 w-3.5 text-blue-600" />
            Problems & Opportunities (.xlsx)
          </Button>
          <Button
            size="sm"
            variant="secondary"
            onClick={() =>
              exportProblemsAndOpportunities(
                businesses,
                surveys,
                problems,
                financials,
                opportunities,
                followups,
                'csv'
              )
            }
          >
            <Download className="h-3.5 w-3.5 text-teal-600" />
            Problems (.csv)
          </Button>
        </div>
      </Card>

      {/* Local Data Management */}
      <Card className="space-y-3">
        <div>
          <div className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
            Local Storage Utilities
          </div>
          <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
            Load sample Knowledge Park 2 enterprises for evaluation or reset IndexedDB.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="secondary" onClick={() => void loadSeedData()}>
            <Database className="h-3.5 w-3.5" />
            Load KP2 Seed Data
          </Button>
          <Button size="sm" variant="danger" onClick={() => void resetLocalData()}>
            <Trash2 className="h-3.5 w-3.5" />
            Clear Local DB
          </Button>
        </div>
      </Card>
    </div>
  );
}
