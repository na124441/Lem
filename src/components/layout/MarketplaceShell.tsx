import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Bell,
  Briefcase,
  LogOut,
  Menu,
  MessageSquare,
  Moon,
  ShieldCheck,
  Sun,
  X,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useLem } from '@/context/LemContext';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/Primitives';

export function MarketplaceShell({ children }: { children: React.ReactNode }) {
  const { authUser, profile, unreadNotificationCount, signOut } = useAuth();
  const { theme, toggleTheme } = useLem();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const role = profile?.role;

  const navLinks = !authUser
    ? [
        { to: '/gigs', label: 'Explore Gigs' },
        { to: '/submit-problem', label: 'Submit a Problem' },
        { to: '/become-solver', label: 'Become a Solver' },
        { to: '/categories', label: 'Categories' },
        { to: '/skillgate', label: 'SkillGate' },
        { to: '/how-it-works', label: 'How It Works' },
      ]
    : role === 'engineer'
      ? [
          { to: '/gigs', label: 'Discover' },
          { to: '/engineer/dashboard', label: 'Dashboard' },
          { to: '/engineer/skillgate', label: 'SkillGate' },
          { to: '/engineer/applications', label: 'Applications' },
          { to: '/projects', label: 'Projects' },
          { to: '/engineer/earnings', label: 'Earnings' },
          { to: '/engineer/profile', label: 'Profile' },
        ]
      : role === 'business'
        ? [
            { to: '/business/dashboard', label: 'Dashboard' },
            { to: '/business/submit-problem', label: 'Submit Problem' },
            { to: '/business/problems', label: 'My Problems' },
            { to: '/business/gigs', label: 'Proposals' },
            { to: '/projects', label: 'Contracts & Projects' },
            { to: '/talent', label: 'Solvers' },
          ]
        : [
            { to: '/admin', label: 'Admin Control' },
            { to: '/studio', label: 'BTNA Studio' },
            { to: '/gigs', label: 'Marketplace' },
            { to: '/talent', label: 'Solvers' },
            { to: '/projects', label: 'Projects' },
            { to: '/messages', label: 'Messages' },
          ];

  return (
    <div className="cad-grid-bg flex min-h-screen flex-col">
      <header className="sticky top-0 z-40 border-b border-black/10 bg-white/90 backdrop-blur-md dark:border-white/10 dark:bg-[#0D0F0B]/92">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
          <div className="flex items-center gap-6">
            <Link to="/" className="flex items-center gap-2.5 shrink-0">
              <img src="/favicon.svg" alt="LEM" className="h-8 w-8 rounded-lg" />
              <div className="leading-none">
                <div className="text-sm font-bold tracking-tight">LEM</div>
                <div className="text-[10px] font-semibold text-zinc-500 dark:text-[#CBE6D4]">
                  Local Engineering Marketplace
                </div>
              </div>
            </Link>

            <nav className="hidden lg:flex items-center gap-1">
              {navLinks.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={({ isActive }) =>
                    cn(
                      'rounded-full px-3 py-1.5 text-[13px] font-bold transition-colors whitespace-nowrap',
                      isActive
                        ? 'bg-[#CBE6D4] text-[#111310]'
                        : 'text-zinc-600 hover:bg-black/5 hover:text-zinc-950 dark:text-zinc-300 dark:hover:bg-white/10 dark:hover:text-white'
                    )
                  }
                >
                  {item.label}
                </NavLink>
              ))}
            </nav>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-black/10 bg-white text-zinc-700 hover:bg-zinc-100 dark:border-white/12 dark:bg-[#1B1E19] dark:text-[#FACC15]"
            >
              {theme === 'dark' ? (
                <Sun className="h-4 w-4" />
              ) : (
                <Moon className="h-4 w-4" />
              )}
            </button>

            {authUser ? (
              <>
                <button
                  type="button"
                  onClick={() => navigate('/messages')}
                  aria-label="Notifications & Messages"
                  className="relative inline-flex h-9 w-9 items-center justify-center rounded-full border border-black/10 bg-white text-zinc-700 dark:border-white/12 dark:bg-[#1B1E19] dark:text-zinc-200"
                >
                  <Bell className="h-4 w-4" />
                  {unreadNotificationCount > 0 && (
                    <span className="absolute -top-0.5 -right-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-[#EF4444] text-[10px] font-bold text-white">
                      {unreadNotificationCount}
                    </span>
                  )}
                </button>

                {role === 'survey_admin' && (
                  <>
                    <Button
                      size="sm"
                      variant="accent"
                      onClick={() => navigate('/admin')}
                      className="hidden sm:inline-flex"
                    >
                      <ShieldCheck className="h-3.5 w-3.5" />
                      Admin Center
                    </Button>
                    <Button
                      size="sm"
                      variant="mint"
                      onClick={() => navigate('/studio')}
                      className="hidden sm:inline-flex"
                    >
                      BTNA Studio
                    </Button>
                  </>
                )}

                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => void signOut()}
                  className="hidden sm:inline-flex"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Sign out
                </Button>
              </>
            ) : (
              <div className="hidden sm:flex items-center gap-2">
                <Button size="sm" variant="secondary" onClick={() => navigate('/login')}>
                  Login
                </Button>
                <Button size="sm" variant="accent" onClick={() => navigate('/join')}>
                  Join Marketplace
                </Button>
              </div>
            )}

            <button
              type="button"
              onClick={() => setMobileOpen((o) => !o)}
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-black/10 bg-white lg:hidden dark:border-white/12 dark:bg-[#1B1E19]"
              aria-label="Toggle menu"
            >
              {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileOpen && (
          <div className="border-t border-black/10 bg-white p-4 lg:hidden dark:border-white/10 dark:bg-[#121411]">
            <div className="flex flex-col gap-1.5">
              {navLinks.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    cn(
                      'rounded-full px-4 py-2.5 text-sm font-bold',
                      isActive
                        ? 'bg-[#CBE6D4] text-[#111310]'
                        : 'text-zinc-700 dark:text-zinc-300'
                    )
                  }
                >
                  {item.label}
                </NavLink>
              ))}
              {!authUser ? (
                <div className="mt-2 grid grid-cols-2 gap-2">
                  <Button
                    variant="secondary"
                    onClick={() => {
                      setMobileOpen(false);
                      navigate('/login');
                    }}
                  >
                    Login
                  </Button>
                  <Button
                    variant="accent"
                    onClick={() => {
                      setMobileOpen(false);
                      navigate('/join');
                    }}
                  >
                    Join Marketplace
                  </Button>
                </div>
              ) : (
                <Button
                  variant="secondary"
                  className="mt-2"
                  onClick={() => {
                    setMobileOpen(false);
                    void signOut();
                  }}
                >
                  <LogOut className="h-4 w-4" />
                  Sign out
                </Button>
              )}
            </div>
          </div>
        )}
      </header>

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6">
        {children}
      </main>

      <footer className="border-t border-black/10 bg-white/70 py-8 text-xs text-zinc-500 dark:border-white/10 dark:bg-[#111310]/80 dark:text-[#9ca396]">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div>
            <div className="font-bold text-zinc-900 dark:text-white">
              Local Engineering Marketplace (LEM)
            </div>
            <div className="mt-0.5">
              Real Problems. Local Engineers. Practical Solutions. · Greater Noida & Noida, UP
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-4 font-semibold">
            <Link to="/gigs" className="hover:underline">
              Explore Gigs
            </Link>
            <Link to="/categories" className="hover:underline">
              Categories
            </Link>
            <Link to="/skillgate" className="hover:underline">
              SkillGate
            </Link>
            <Link to="/talent" className="hover:underline">
              Solvers
            </Link>
            <Link to="/how-it-works" className="hover:underline">
              How It Works
            </Link>
            <Link to="/about" className="hover:underline">
              About LEM
            </Link>
            <Link to="/contact" className="hover:underline">
              Contact
            </Link>
            {role === 'survey_admin' && (
              <Link to="/studio" className="inline-flex items-center gap-1 hover:underline">
                <Briefcase className="h-3.5 w-3.5" />
                BTNA Studio
              </Link>
            )}
            <Link to="/messages" className="inline-flex items-center gap-1 hover:underline">
              <MessageSquare className="h-3.5 w-3.5" />
              Messages
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
