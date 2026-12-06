import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';
import type { User } from '@supabase/supabase-js';
import { getSupabaseClient } from '@/db/supabaseClient';
import { isMissingMigrationError } from '@/lib/supabaseErrors';
import {
  fetchMyProfile,
  fetchNotifications,
} from '@/services/marketplaceService';
import type {
  BusinessMembership,
  EngineerProfile,
  EngineerSkill,
  MarketplaceNotification,
  PitcherProfile,
  SolverCertification,
  SolverPortfolioProject,
  UserProfile,
} from '@/types/marketplace';

interface AuthContextValue {
  authLoading: boolean;
  authUser: User | null;
  profile: UserProfile | null;
  engineer: EngineerProfile | null;
  pitcherProfile: PitcherProfile | null;
  skills: EngineerSkill[];
  certifications: SolverCertification[];
  portfolios: SolverPortfolioProject[];
  memberships: BusinessMembership[];
  notifications: MarketplaceNotification[];
  unreadNotificationCount: number;
  migration005Ready: boolean;
  refreshProfile: () => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [authLoading, setAuthLoading] = useState(true);
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [engineer, setEngineer] = useState<EngineerProfile | null>(null);
  const [pitcherProfile, setPitcherProfile] = useState<PitcherProfile | null>(null);
  const [skills, setSkills] = useState<EngineerSkill[]>([]);
  const [certifications, setCertifications] = useState<SolverCertification[]>([]);
  const [portfolios, setPortfolios] = useState<SolverPortfolioProject[]>([]);
  const [memberships, setMemberships] = useState<BusinessMembership[]>([]);
  const [notifications, setNotifications] = useState<MarketplaceNotification[]>([]);
  const [migration005Ready, setMigration005Ready] = useState(true);

  const refreshProfile = useCallback(async () => {
    const supabase = getSupabaseClient();
    if (!supabase) {
      setAuthUser(null);
      setProfile(null);
      setEngineer(null);
      setPitcherProfile(null);
      setSkills([]);
      setCertifications([]);
      setPortfolios([]);
      setMemberships([]);
      setNotifications([]);
      setAuthLoading(false);
      return;
    }

    const { data } = await supabase.auth.getUser();
    setAuthUser(data.user ?? null);

    if (data.user) {
      const loaded = await fetchMyProfile();
      setProfile(loaded.profile);
      setEngineer(loaded.engineer);
      setSkills(loaded.skills);
      setMemberships(loaded.memberships);

      if (loaded.profile) {
        const [notifs, pitcherRes, certsRes, portRes] = await Promise.all([
          fetchNotifications(loaded.profile.id),
          supabase
            .from('pitcher_profiles')
            .select('*')
            .eq('user_id', loaded.profile.id)
            .maybeSingle(),
          supabase
            .from('solver_certifications')
            .select('*')
            .eq('solver_id', loaded.profile.id)
            .order('issued_at', { ascending: false }),
          supabase
            .from('solver_portfolios')
            .select('*')
            .eq('solver_id', loaded.profile.id)
            .order('created_at', { ascending: false }),
        ]);

        setNotifications(notifs);
        if (
          isMissingMigrationError(pitcherRes.error) ||
          isMissingMigrationError(certsRes.error)
        ) {
          setMigration005Ready(false);
          setPitcherProfile(null);
          setCertifications([]);
          setPortfolios([]);
        } else {
          setMigration005Ready(true);
          setPitcherProfile((pitcherRes.data as PitcherProfile) ?? null);
          setCertifications((certsRes.data as SolverCertification[]) ?? []);
          setPortfolios((portRes.data as SolverPortfolioProject[]) ?? []);
        }
      } else {
        setPitcherProfile(null);
        setCertifications([]);
        setPortfolios([]);
        setNotifications([]);
      }
    } else {
      setProfile(null);
      setEngineer(null);
      setPitcherProfile(null);
      setSkills([]);
      setCertifications([]);
      setPortfolios([]);
      setMemberships([]);
      setNotifications([]);
    }
    setAuthLoading(false);
  }, []);

  useEffect(() => {
    void refreshProfile();
    const supabase = getSupabaseClient();
    if (!supabase) return;
    const { data: sub } = supabase.auth.onAuthStateChange(() => {
      void refreshProfile();
    });
    return () => {
      sub.subscription.unsubscribe();
    };
  }, [refreshProfile]);

  const signOut = useCallback(async () => {
    const supabase = getSupabaseClient();
    if (supabase) {
      await supabase.auth.signOut();
      await refreshProfile();
    }
  }, [refreshProfile]);

  const unreadNotificationCount = notifications.filter((n) => !n.is_read).length;

  return (
    <AuthContext.Provider
      value={{
        authLoading,
        authUser,
        profile,
        engineer,
        pitcherProfile,
        skills,
        certifications,
        portfolios,
        memberships,
        notifications,
        unreadNotificationCount,
        migration005Ready,
        refreshProfile,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
