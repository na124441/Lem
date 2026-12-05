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
        <h1 className="text-xl font-bold tracking-tight">Settings & Sync</h1>
        <p className="text-xs text-slate-400">
          Manage Supabase authentication, offline sync, exports, and appearance.
        </p>
      </div>

      {/* Appearance */}
      <Card className="flex items-center justify-between gap-3">
        <div>
          <div className="text-sm font-semibold">Theme</div>
          <div className="text-xs text-slate-400">
            Dark charcoal (field glare-friendly) or neutral light mode
          </div>
        </div>
        <Button variant="secondary" onClick={toggleTheme}>
          {theme === 'dark' ? (
            <>
              <Sun className="h-4 w-4" />
              Light Mode
            </>
          ) : (
            <>
              <Moon className="h-4 w-4" />
              Dark Mode
            </>
          )}
        </Button>
      </Card>

      {/* Cloud Sync & Supabase Auth */}
      <Card className="space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <div className="text-sm font-semibold">Supabase Cloud Sync & Auth</div>
            <div className="text-xs text-slate-400">
              {supabaseConfigured
                ? 'Supabase URL & key detected'
                : 'Running in Local IndexedDB mode (set VITE_SUPABASE_URL & VITE_SUPABASE_ANON_KEY in .env to enable cloud sync)'}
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
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-800 bg-slate-900/40 p-3 text-xs [.light_&]:border-slate-200 [.light_&]:bg-slate-50">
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
                className="space-y-3"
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
                {authMsg && <p className="text-xs text-indigo-300">{authMsg}</p>}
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
        <div className="text-sm font-semibold">Export Research Data</div>
        <div className="flex flex-wrap gap-2">
          <Button
            size="sm"
            variant="secondary"
            onClick={() => exportBusinessesToExcel(businesses, surveys, problems, 'xlsx')}
          >
            <Download className="h-4 w-4" />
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
            <Download className="h-4 w-4" />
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
            <Download className="h-4 w-4" />
            Problems (.csv)
          </Button>
        </div>
      </Card>

      {/* Local Data Management */}
      <Card className="space-y-3">
        <div className="text-sm font-semibold">Local Database Utilities</div>
        <p className="text-xs text-slate-400">
          Load realistic Knowledge Park 2 sample records for testing, or wipe local IndexedDB storage.
        </p>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="secondary" onClick={() => void loadSeedData()}>
            <Database className="h-4 w-4" />
            Load KP2 Seed Data
          </Button>
          <Button size="sm" variant="danger" onClick={() => void resetLocalData()}>
            <Trash2 className="h-4 w-4" />
            Clear Local DB
          </Button>
        </div>
      </Card>
    </div>
  );
}
