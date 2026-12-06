import { describe, expect, it, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { render, screen } from '@testing-library/react';
import { RequireAuth, RequireRole } from '@/components/auth/RouteGuards';

const mockUseAuth = vi.fn();

vi.mock('@/context/AuthContext', () => ({
  useAuth: () => mockUseAuth(),
}));

describe('Authorization Route Guards', () => {
  it('blocks unauthenticated users in RequireAuth', () => {
    mockUseAuth.mockReturnValue({ authLoading: false, authUser: null, profile: null });
    render(
      <MemoryRouter>
        <RequireAuth>
          <div>Secret Workspace</div>
        </RequireAuth>
      </MemoryRouter>
    );
    expect(screen.getByText(/Authentication Required/i)).toBeInTheDocument();
    expect(screen.queryByText(/Secret Workspace/i)).not.toBeInTheDocument();
  });

  it('blocks Solvers (engineer) from Admin Control Center & BTNA Studio', () => {
    mockUseAuth.mockReturnValue({
      authLoading: false,
      authUser: { id: 'u1' },
      profile: { id: 'p1', role: 'engineer' },
    });
    render(
      <MemoryRouter>
        <RequireRole allowedRoles={['survey_admin']} portalLabel="LEM Admin Control Center">
          <div>Admin Secrets</div>
        </RequireRole>
      </MemoryRouter>
    );
    expect(screen.getByText(/Access Restricted/i)).toBeInTheDocument();
    expect(screen.queryByText(/Admin Secrets/i)).not.toBeInTheDocument();
  });

  it('allows authorized survey_admin into BTNA Studio and Admin Control Center', () => {
    mockUseAuth.mockReturnValue({
      authLoading: false,
      authUser: { id: 'u-admin' },
      profile: { id: 'p-admin', role: 'survey_admin' },
    });
    render(
      <MemoryRouter>
        <RequireRole allowedRoles={['survey_admin']} portalLabel="LEM Admin Control Center">
          <div>Admin Control Loaded</div>
        </RequireRole>
      </MemoryRouter>
    );
    expect(screen.getByText(/Admin Control Loaded/i)).toBeInTheDocument();
  });
});
