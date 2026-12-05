import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';
import type { User } from '@supabase/supabase-js';
import { getMeta, setMeta } from '@/db/indexedDb';
import { getSupabaseClient, isSupabaseConfigured } from '@/db/supabaseClient';
import {
  clearLocalDatabase,
  computeDashboardMetrics,
  getAllData,
  seedDevelopmentData,
} from '@/services/repository';
import {
  flushSyncQueue,
  getSyncState,
  pullFromSupabase,
  subscribeToRealtimeChanges,
} from '@/services/syncService';
import type {
  Business,
  Contact,
  Followup,
  Opportunity,
  Problem,
  ProblemFinancial,
  Survey,
  SurveyDraft,
  SyncState,
} from '@/types/lem';

interface DashboardMetrics {
  totalBusinesses: number;
  surveyedToday: number;
  totalProblems: number;
  highPriorityProblems: number;
  potentialOpportunities: number;
  interestedInProposals: number;
  pendingFollowups: number;
  completedSurveys: number;
  totalSurveys: number;
  completionRate: number;
}

interface LemContextValue {
  loading: boolean;
  businesses: Business[];
  contacts: Contact[];
  surveys: Survey[];
  problems: Problem[];
  financials: ProblemFinancial[];
  opportunities: Opportunity[];
  followups: Followup[];
  drafts: SurveyDraft[];
  metrics: DashboardMetrics;
  syncState: SyncState;
  pendingSyncCount: number;
  failedSyncCount: number;
  isOnline: boolean;
  supabaseConfigured: boolean;
  user: User | null;
  theme: 'dark' | 'light';
  toggleTheme: () => void;
  refreshData: () => Promise<void>;
  triggerSync: () => Promise<void>;
  loadSeedData: () => Promise<void>;
  resetLocalData: () => Promise<void>;
  signOut: () => Promise<void>;
}

const DEFAULT_METRICS: DashboardMetrics = {
  totalBusinesses: 0,
  surveyedToday: 0,
  totalProblems: 0,
  highPriorityProblems: 0,
  potentialOpportunities: 0,
  interestedInProposals: 0,
  pendingFollowups: 0,
  completedSurveys: 0,
  totalSurveys: 0,
  completionRate: 0,
};

const LemContext = createContext<LemContextValue | null>(null);

export function LemProvider({ children }: { children: React.ReactNode }) {
  const [loading, setLoading] = useState(true);
  const [businesses, setBusinesses] = useState<Business[]>([]);
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [surveys, setSurveys] = useState<Survey[]>([]);
  const [problems, setProblems] = useState<Problem[]>([]);
  const [financials, setFinancials] = useState<ProblemFinancial[]>([]);
  const [opportunities, setOpportunities] = useState<Opportunity[]>([]);
  const [followups, setFollowups] = useState<Followup[]>([]);
  const [drafts, setDrafts] = useState<SurveyDraft[]>([]);
  const [metrics, setMetrics] = useState<DashboardMetrics>(DEFAULT_METRICS);

  const [syncState, setSyncState] = useState<SyncState>('local-only');
  const [pendingSyncCount, setPendingSyncCount] = useState(0);
  const [failedSyncCount, setFailedSyncCount] = useState(0);
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [user, setUser] = useState<User | null>(null);
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');

  const supabaseConfigured = isSupabaseConfigured();

  const refreshData = useCallback(async () => {
    const [data, computed, sync] = await Promise.all([
      getAllData(),
      computeDashboardMetrics(),
      getSyncState(),
    ]);

    setBusinesses(
      [...data.businesses].sort(
        (a, b) => new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime()
      )
    );
    setContacts(data.contacts);
    setSurveys(
      [...data.surveys].sort(
        (a, b) => new Date(b.survey_date).getTime() - new Date(a.survey_date).getTime()
      )
    );
    setProblems(
      [...data.problems].sort(
        (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      )
    );
    setFinancials(data.financials);
    setOpportunities(data.opportunities);
    setFollowups(data.followups);
    setDrafts(
      [...data.drafts].sort(
        (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
      )
    );
    setMetrics(computed);
    setSyncState(sync.state);
    setPendingSyncCount(sync.pendingCount);
    setFailedSyncCount(sync.failedCount);
  }, []);

  const triggerSync = useCallback(async () => {
    if (!supabaseConfigured || !isOnline) {
      const sync = await getSyncState();
      setSyncState(sync.state);
      return;
    }
    setSyncState('syncing');
    await flushSyncQueue();
    await pullFromSupabase();
    await refreshData();
  }, [supabaseConfigured, isOnline, refreshData]);

  useEffect(() => {
    let active = true;

    async function init() {
      const savedTheme = (await getMeta('theme')) as 'dark' | 'light' | null;
      if (savedTheme === 'light') {
        document.documentElement.classList.remove('dark');
        document.documentElement.classList.add('light');
        if (active) setTheme('light');
      } else {
        document.documentElement.classList.remove('light');
        document.documentElement.classList.add('dark');
        if (active) setTheme('dark');
      }

      // First-run development seed (only once when DB is empty and in dev mode)
      const seededFlag = await getMeta('dev_seeded_v1');
      if (!seededFlag && import.meta.env.DEV) {
        const current = await getAllData();
        if (current.businesses.length === 0) {
          await seedDevelopmentData();
        }
        await setMeta('dev_seeded_v1', 'true');
      }

      const supabase = getSupabaseClient();
      if (supabase) {
        const { data } = await supabase.auth.getUser();
        if (active) setUser(data.user ?? null);
        if (data.user && navigator.onLine) {
          await flushSyncQueue();
          await pullFromSupabase();
        }
      }

      await refreshData();
      if (active) setLoading(false);
    }

    void init();

    const supabase = getSupabaseClient();
    const { data: authSub } = supabase
      ? supabase.auth.onAuthStateChange((_event, session) => {
          setUser(session?.user ?? null);
          if (session?.user && navigator.onLine) {
            void triggerSync();
          }
        })
      : { data: { subscription: null } };

    const handleOnline = () => {
      setIsOnline(true);
      void triggerSync();
    };
    const handleOffline = () => {
      setIsOnline(false);
      void refreshData();
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      active = false;
      authSub?.subscription?.unsubscribe();
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [refreshData, triggerSync]);

  // Subscribe to Supabase Realtime when authenticated & online
  useEffect(() => {
    if (!supabaseConfigured || !user || !isOnline) return;
    const unsubscribe = subscribeToRealtimeChanges(() => {
      void refreshData();
    });
    return unsubscribe;
  }, [supabaseConfigured, user, isOnline, refreshData]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => {
      const next = prev === 'dark' ? 'light' : 'dark';
      if (next === 'light') {
        document.documentElement.classList.remove('dark');
        document.documentElement.classList.add('light');
      } else {
        document.documentElement.classList.remove('light');
        document.documentElement.classList.add('dark');
      }
      void setMeta('theme', next);
      return next;
    });
  }, []);

  const loadSeedData = useCallback(async () => {
    await seedDevelopmentData();
    await refreshData();
  }, [refreshData]);

  const resetLocalData = useCallback(async () => {
    await clearLocalDatabase();
    await refreshData();
  }, [refreshData]);

  const signOut = useCallback(async () => {
    const supabase = getSupabaseClient();
    if (supabase) {
      await supabase.auth.signOut();
      setUser(null);
    }
  }, []);

  return (
    <LemContext.Provider
      value={{
        loading,
        businesses,
        contacts,
        surveys,
        problems,
        financials,
        opportunities,
        followups,
        drafts,
        metrics,
        syncState,
        pendingSyncCount,
        failedSyncCount,
        isOnline,
        supabaseConfigured,
        user,
        theme,
        toggleTheme,
        refreshData,
        triggerSync,
        loadSeedData,
        resetLocalData,
        signOut,
      }}
    >
      {children}
    </LemContext.Provider>
  );
}

export function useLem() {
  const ctx = useContext(LemContext);
  if (!ctx) throw new Error('useLem must be used inside LemProvider');
  return ctx;
}
