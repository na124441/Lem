import React, { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { getSupabaseClient } from '@/db/supabaseClient';
import { useAuth } from '@/context/AuthContext';
import { createOrUpdateUserProfile } from '@/services/marketplaceService';
import {
  Button,
  Card,
  FieldLabel,
  ToggleGroup,
  inputBaseClass,
} from '@/components/ui/Primitives';

export function AuthPage({ defaultMode = 'login' }: { defaultMode?: 'login' | 'join' }) {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { refreshProfile } = useAuth();

  const initialRole = searchParams.get('role') === 'business' ? 'Business' : 'Engineer';
  const [mode, setMode] = useState<'login' | 'join'>(defaultMode);
  const [roleChoice, setRoleChoice] = useState<'Engineer' | 'Business'>(initialRole);
  const [displayName, setDisplayName] = useState('');
  const [location, setLocation] = useState('Greater Noida, UP');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const supabase = getSupabaseClient();
    if (!supabase) {
      setError('Supabase is not configured in environment variables.');
      return;
    }

    setLoading(true);
    setError(null);
    setMessage(null);

    try {
      if (mode === 'login') {
        const res = await supabase.auth.signInWithPassword({ email, password });
        if (res.error) throw res.error;
        await refreshProfile();
        const { data } = await supabase
          .from('user_profiles')
          .select('role')
          .eq('auth_user_id', res.data.user.id)
          .maybeSingle();

        if (data?.role === 'business') navigate('/business/dashboard');
        else if (data?.role === 'survey_admin') navigate('/studio');
        else navigate('/engineer/dashboard');
      } else {
        const res = await supabase.auth.signUp({ email, password });
        if (res.error) throw res.error;

        if (res.data.session) {
          const role = roleChoice === 'Business' ? 'business' : 'engineer';
          await createOrUpdateUserProfile({
            role,
            display_name: displayName.trim() || email.split('@')[0],
            location,
          });
          await refreshProfile();
          navigate(role === 'business' ? '/business/dashboard' : '/engineer/profile');
        } else {
          setMessage(
            'Account created! Please check your email to confirm, then sign in.'
          );
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-md py-6">
      <Card className="space-y-5">
        <div className="text-center">
          <h1 className="text-xl font-bold">
            {mode === 'login' ? 'Sign in to LEM' : 'Join Local Engineering Marketplace'}
          </h1>
          <p className="mt-1 text-xs text-zinc-500 dark:text-[#9ca396]">
            {mode === 'login'
              ? 'Access your engineer, business, or BTNA studio workspace.'
              : 'Free for local engineers & businesses across Greater Noida and Noida.'}
          </p>
        </div>

        <ToggleGroup
          options={['Login', 'Join Marketplace'] as const}
          value={mode === 'login' ? 'Login' : 'Join Marketplace'}
          onChange={(v) => setMode(v === 'Login' ? 'login' : 'join')}
          columns={2}
        />

        <form onSubmit={handleSubmit} className="space-y-3.5">
          {mode === 'join' && (
            <>
              <div>
                <FieldLabel required>I am joining as</FieldLabel>
                <ToggleGroup
                  options={['Engineer', 'Business'] as const}
                  value={roleChoice}
                  onChange={setRoleChoice}
                  columns={2}
                />
              </div>

              <div>
                <FieldLabel required>
                  {roleChoice === 'Business' ? 'Representative Name' : 'Full Name'}
                </FieldLabel>
                <input
                  type="text"
                  required
                  className={inputBaseClass}
                  placeholder="Your full name"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                />
              </div>

              <div>
                <FieldLabel>Location / City</FieldLabel>
                <input
                  type="text"
                  className={inputBaseClass}
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                />
              </div>
            </>
          )}

          <div>
            <FieldLabel required>Email</FieldLabel>
            <input
              type="email"
              required
              className={inputBaseClass}
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <div>
            <FieldLabel required>Password</FieldLabel>
            <input
              type="password"
              required
              minLength={6}
              className={inputBaseClass}
              placeholder="Min 6 characters"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          {error && <p className="text-xs font-bold text-[#EF4444]">{error}</p>}
          {message && <p className="text-xs font-bold text-[#CCF033]">{message}</p>}

          <Button type="submit" variant="accent" className="w-full" disabled={loading}>
            {loading
              ? 'Please wait...'
              : mode === 'login'
                ? 'Sign In'
                : `Create ${roleChoice} Account`}
          </Button>
        </form>
      </Card>
    </div>
  );
}
