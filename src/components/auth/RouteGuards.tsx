import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Lock, ShieldAlert } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import type { UserRole } from '@/types/marketplace';
import { Button, Card } from '@/components/ui/Primitives';

export function RequireAuth({ children }: { children: React.ReactNode }) {
  const { authLoading, authUser } = useAuth();
  const navigate = useNavigate();

  if (authLoading) {
    return (
      <Card className="mx-auto my-8 max-w-md py-10 text-center text-xs text-zinc-500">
        Verifying session...
      </Card>
    );
  }

  if (!authUser) {
    return (
      <Card className="mx-auto my-8 max-w-md space-y-3 py-10 text-center">
        <Lock className="mx-auto h-7 w-7 text-[#CCF033]" />
        <h2 className="text-base font-bold">Authentication Required</h2>
        <p className="text-xs text-zinc-500 dark:text-[#9ca396]">
          Please sign in to access this LEM portal.
        </p>
        <div className="flex justify-center gap-2 pt-1">
          <Button size="sm" variant="accent" onClick={() => navigate('/login')}>
            Sign In
          </Button>
          <Button size="sm" variant="secondary" onClick={() => navigate('/join')}>
            Create Account
          </Button>
        </div>
      </Card>
    );
  }

  return <>{children}</>;
}

export function RequireRole({
  allowedRoles,
  portalLabel,
  children,
}: {
  allowedRoles: UserRole[];
  portalLabel: string;
  children: React.ReactNode;
}) {
  const { authLoading, authUser, profile } = useAuth();
  const navigate = useNavigate();

  if (authLoading) {
    return (
      <Card className="mx-auto my-8 max-w-md py-10 text-center text-xs text-zinc-500">
        Checking permissions...
      </Card>
    );
  }

  if (!authUser) {
    return (
      <Card className="mx-auto my-8 max-w-md space-y-3 py-10 text-center">
        <Lock className="mx-auto h-7 w-7 text-[#CCF033]" />
        <h2 className="text-base font-bold">{portalLabel} — Sign In Required</h2>
        <p className="text-xs text-zinc-500 dark:text-[#9ca396]">
          Sign in with an authorized account to continue.
        </p>
        <Button size="sm" variant="accent" onClick={() => navigate('/login')}>
          Sign In
        </Button>
      </Card>
    );
  }

  if (!profile || !allowedRoles.includes(profile.role)) {
    const fallbackRoute =
      profile?.role === 'business'
        ? '/business/dashboard'
        : profile?.role === 'engineer'
          ? '/engineer/dashboard'
          : profile?.role === 'survey_admin'
            ? '/admin'
            : '/gigs';

    return (
      <Card className="mx-auto my-8 max-w-md space-y-3 py-10 text-center">
        <ShieldAlert className="mx-auto h-7 w-7 text-[#FACC15]" />
        <h2 className="text-base font-bold">Access Restricted ({portalLabel})</h2>
        <p className="text-xs text-zinc-500 dark:text-[#9ca396]">
          Your current role (<strong>{profile?.role ?? 'unassigned'}</strong>) does not have access to this portal.
        </p>
        <div className="flex justify-center gap-2 pt-1">
          <Button size="sm" variant="accent" onClick={() => navigate(fallbackRoute)}>
            Go to My Portal
          </Button>
          <Button size="sm" variant="secondary" onClick={() => navigate('/')}>
            Home
          </Button>
        </div>
      </Card>
    );
  }

  return <>{children}</>;
}
