import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';
import type { User } from '@supabase/supabase-js';
import { getSupabaseClient } from '@/db/supabaseClient';
import {
  fetchMyProfile,
  fetchNotifications,
} from '@/services/marketplaceService';
import type {
  BusinessMembership,
  EngineerProfile,
  EngineerSkill,
  MarketplaceNotification,
  UserProfile,
} from '@/types/marketplace';

interface AuthContextValue {
  authLoading: boolean;
  authUser: User | null;
  profile: UserProfile | null;
  engineer: EngineerProfile | null;
  skills: EngineerSkill[];
  memberships: BusinessMembership[];
  notifications: MarketplaceNotification[];
  unreadNotificationCount: number;
  refreshProfile: () => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [authLoading, setAuthLoading] = useState(true);
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [engineer, setEngineer] = useState<EngineerProfile | null>(null);
  const [skills, setSkills] = useState<EngineerSkill[]>([]);
  const [memberships, setMemberships] = useState<BusinessMembership[]>([]);
  const [notifications, setNotifications] = useState<MarketplaceNotification[]>([]);

  const refreshProfile = useCallback(async () => {
    const supabase = getSupabaseClient();
    if (!supabase) {
      setAuthUser(null);
      setProfile(null);
      setEngineer(null);
      setSkills([]);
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
        const notifs = await fetchNotifications(loaded.profile.id);
        setNotifications(notifs);
      } else {
        setNotifications([]);
      }
    } else {
      setProfile(null);
      setEngineer(null);
      setSkills([]);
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
        skills,
        memberships,
        notifications,
        unreadNotificationCount,
        refreshProfile,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
