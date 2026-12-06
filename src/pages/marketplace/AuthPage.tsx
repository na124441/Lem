import React, { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { getSupabaseClient } from '@/db/supabaseClient';
import { useAuth } from '@/context/AuthContext';
import { createOrUpdateUserProfile } from '@/services/marketplaceService';
import { registerPitcherOrganization } from '@/services/ecosystemService';
import { isMissingMigrationError } from '@/lib/supabaseErrors';
import { PITCHER_ACCOUNT_TYPES, type PitcherAccountType } from '@/types/marketplace';
import { INDUSTRIES, KP2_LOCALITIES } from '@/types/lem';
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

  const initialRole = searchParams.get('role') === 'business' ? 'Problem Pitcher' : 'Solver';
  const [mode, setMode] = useState<'login' | 'join' | 'reset'>(defaultMode);
  const [roleChoice, setRoleChoice] = useState<'Solver' | 'Problem Pitcher'>(initialRole);

  const [displayName, setDisplayName] = useState('');
  const [phone, setPhone] = useState('');
  const [location, setLocation] = useState('Greater Noida, UP');

  // Pitcher-specific fields
  const [accountType, setAccountType] = useState<PitcherAccountType>('Business');
  const [organizationName, setOrganizationName] = useState('');
  const [designation, setDesignation] = useState('');
  const [industry, setIndustry] = useState<string>(INDUSTRIES[0]);
  const [locality, setLocality] = useState<string>(KP2_LOCALITIES[0]);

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
      if (mode === 'reset') {
        const res = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: `${window.location.origin}/login`,
        });
        if (res.error) throw res.error;
        setMessage('Password reset email sent. Check your inbox.');
        return;
      }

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
        else if (data?.role === 'survey_admin') navigate('/admin');
        else navigate('/engineer/dashboard');
      } else {
        const res = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: {
              full_name: displayName.trim(),
              intended_role: roleChoice === 'Problem Pitcher' ? 'business' : 'engineer',
            },
          },
        });
        if (res.error) throw res.error;

        if (res.data.session) {
          const role = roleChoice === 'Problem Pitcher' ? 'business' : 'engineer';
          const prof = await createOrUpdateUserProfile({
            role,
            display_name: displayName.trim() || email.split('@')[0],
            location,
          });

          if (phone.trim()) {
            await supabase
              .from('user_profiles')
              .update({ phone: phone.trim() })
              .eq('id', prof.id);
          }

          if (role === 'business') {
            try {
              await registerPitcherOrganization({
                account_type: accountType,
                organization_name:
                  accountType === 'Individual'
                    ? displayName.trim() || 'Independent Pitcher'
                    : organizationName.trim() || displayName.trim(),
                designation: designation.trim() || (accountType === 'Individual' ? 'Individual' : 'Owner'),
                industry,
                business_size: accountType === 'Individual' ? 'Micro' : 'Small',
                address: location,
                locality,
                city: 'Greater Noida',
                contact_number: phone.trim() || 'Provided during verification',
              });
            } catch (orgErr) {
              if (!isMissingMigrationError(orgErr)) {
                console.warn('Pitcher org init note:', orgErr);
              }
            }
          }

          await refreshProfile();
          navigate(role === 'business' ? '/business/submit-problem' : '/engineer/profile');
        } else {
          setMessage(
            'Account created! Please check your email to confirm verification, then sign in.'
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
    <div className="mx-auto max-w-lg py-6">
      <Card className="space-y-5">
        <div className="text-center">
          <h1 className="text-xl font-bold">
            {mode === 'login'
              ? 'Sign in to LEM'
              : mode === 'reset'
                ? 'Reset Password'
                : 'Join Local Engineering Marketplace'}
          </h1>
          <p className="mt-1 text-xs text-zinc-500 dark:text-[#9ca396]">
            {mode === 'login'
              ? 'Access your Problem Pitcher, Solver, or LEM Admin Control Center.'
              : mode === 'reset'
                ? 'We will email you a secure password recovery link.'
                : 'One registration system with tailored onboarding for Problem Pitchers & Solvers.'}
          </p>
        </div>

        <ToggleGroup
          options={['Login', 'Join Ecosystem'] as const}
          value={mode === 'join' ? 'Join Ecosystem' : 'Login'}
          onChange={(v) => setMode(v === 'Login' ? 'login' : 'join')}
          columns={2}
        />

        <form onSubmit={handleSubmit} className="space-y-3.5">
          {mode === 'join' && (
            <>
              <div>
                <FieldLabel required>Select Your Journey</FieldLabel>
                <ToggleGroup
                  options={['Solver', 'Problem Pitcher'] as const}
                  value={roleChoice}
                  onChange={setRoleChoice}
                  columns={2}
                />
                <p className="mt-1.5 text-[11px] text-zinc-500 dark:text-[#9ca396]">
                  {roleChoice === 'Problem Pitcher'
                    ? 'Bring a real operational problem—no technical specification required.'
                    : 'Qualify via SkillGate, build your engineering profile, and solve real gigs.'}
                </p>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <FieldLabel required>Full Name</FieldLabel>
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
                  <FieldLabel>Phone Number</FieldLabel>
                  <input
                    type="tel"
                    className={inputBaseClass}
                    placeholder="+91..."
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                  />
                </div>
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

              {roleChoice === 'Problem Pitcher' && (
                <div className="space-y-3 rounded-2xl border border-black/10 p-3.5 dark:border-white/10">
                  <div>
                    <FieldLabel required>Account Type</FieldLabel>
                    <ToggleGroup
                      options={PITCHER_ACCOUNT_TYPES}
                      value={accountType}
                      onChange={setAccountType}
                      columns={3}
                    />
                  </div>

                  {accountType !== 'Individual' && (
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div>
                        <FieldLabel required>{accountType} Name</FieldLabel>
                        <input
                          type="text"
                          required
                          className={inputBaseClass}
                          placeholder="e.g. Sharma Manufacturing Unit"
                          value={organizationName}
                          onChange={(e) => setOrganizationName(e.target.value)}
                        />
                      </div>
                      <div>
                        <FieldLabel>Your Designation</FieldLabel>
                        <input
                          type="text"
                          className={inputBaseClass}
                          placeholder="Founder / Operations Lead"
                          value={designation}
                          onChange={(e) => setDesignation(e.target.value)}
                        />
                      </div>
                      <div>
                        <FieldLabel>Industry</FieldLabel>
                        <select
                          className={inputBaseClass}
                          value={industry}
                          onChange={(e) => setIndustry(e.target.value)}
                        >
                          {INDUSTRIES.map((i) => (
                            <option key={i} value={i}>
                              {i}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <FieldLabel>Locality</FieldLabel>
                        <select
                          className={inputBaseClass}
                          value={locality}
                          onChange={(e) => setLocality(e.target.value)}
                        >
                          {KP2_LOCALITIES.map((l) => (
                            <option key={l} value={l}>
                              {l}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  )}
                </div>
              )}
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

          {mode !== 'reset' && (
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
          )}

          {error && <p className="text-xs font-bold text-[#EF4444]">{error}</p>}
          {message && <p className="text-xs font-bold text-[#CCF033]">{message}</p>}

          <Button type="submit" variant="accent" className="w-full" disabled={loading}>
            {loading
              ? 'Please wait...'
              : mode === 'login'
                ? 'Sign In'
                : mode === 'reset'
                  ? 'Send Reset Link'
                  : `Create ${roleChoice} Account`}
          </Button>

          {mode === 'login' && (
            <div className="text-center">
              <button
                type="button"
                onClick={() => setMode('reset')}
                className="text-[11px] font-semibold text-zinc-500 hover:underline dark:text-[#9ca396]"
              >
                Forgot password?
              </button>
            </div>
          )}
          {mode === 'reset' && (
            <div className="text-center">
              <button
                type="button"
                onClick={() => setMode('login')}
                className="text-[11px] font-semibold text-zinc-500 hover:underline dark:text-[#9ca396]"
              >
                Back to Sign In
              </button>
            </div>
          )}
        </form>
      </Card>
    </div>
  );
}
