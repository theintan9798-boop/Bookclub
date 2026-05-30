import { Link, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import Avatar from './Avatar';
import { Button, LinkButton } from './ui/Button';
import { cn } from '../lib/cn';

export default function Layout() {
  const { user, profile, signOut } = useAuth();
  const navigate = useNavigate();

  async function handleSignOut() {
    await signOut();
    navigate('/');
  }

  return (
    <div className="min-h-screen bg-stone-50">
      <nav
        className={cn(
          'sticky top-0 z-50 border-b border-zinc-200/80 bg-white/80 backdrop-blur-md',
        )}
      >
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
          <Link
            to="/"
            className="text-lg font-semibold tracking-tight text-brand-800 no-underline transition-all duration-200 ease-in-out hover:text-brand-700"
          >
            Books &amp; Friends
          </Link>
          <div className="flex items-center gap-2 sm:gap-3">
            {user ? (
              <>
                <Link
                  to="/profile"
                  className="hidden items-center gap-2 rounded-lg px-2 py-1 no-underline transition-all duration-200 ease-in-out hover:bg-zinc-100 sm:flex"
                >
                  <Avatar user={profile} size="sm" />
                  <span className="text-sm font-medium text-zinc-700">
                    {profile?.display_name ?? 'Reader'}
                  </span>
                </Link>
                <LinkButton to="/sessions/new" variant="primary" size="sm">
                  New session
                </LinkButton>
                <Button variant="ghost" size="sm" onClick={handleSignOut}>
                  Sign out
                </Button>
              </>
            ) : (
              <LinkButton to="/auth" variant="primary" size="sm">
                Sign in
              </LinkButton>
            )}
          </div>
        </div>
      </nav>
      <Outlet />
    </div>
  );
}
