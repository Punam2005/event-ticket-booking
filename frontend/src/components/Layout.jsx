import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { LogOut } from 'lucide-react';
import Logo from './Logo';
import { useAuth } from '../context/AuthContext';

const navClass = ({ isActive }) =>
  `rounded-full px-4 py-2 text-sm font-semibold transition-colors ${
    isActive ? 'bg-marigold text-ink' : 'text-white/80 hover:bg-white/10 hover:text-white'
  }`;

/** App chrome for signed-in pages: header with navigation, then the page. */
export default function Layout() {
  const { user, isAdmin, logout } = useAuth();
  const navigate = useNavigate();

  const signOut = () => {
    logout();
    navigate('/login', { replace: true });
  };

  return (
    <div className="min-h-screen">
      <a href="#main" className="sr-only z-50 rounded bg-marigold px-3 py-2 focus:not-sr-only focus:absolute focus:top-2 focus:left-2">
        Skip to content
      </a>
      <header className="bg-ink text-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-3 px-4 py-4 sm:px-6 lg:px-8">
          <Link to="/" className="text-marigold" aria-label="Seatline home">
            <Logo />
          </Link>
          <nav aria-label="Main" className="order-3 -mx-1 flex w-full gap-1 overflow-x-auto sm:order-none sm:w-auto">
            <NavLink to="/" end className={navClass}>
              Events
            </NavLink>
            <NavLink to="/bookings" className={navClass}>
              My bookings
            </NavLink>
            {isAdmin && (
              <NavLink to="/admin" className={navClass}>
                Manage events
              </NavLink>
            )}
          </nav>
          <div className="ml-auto flex items-center gap-3 text-sm">
            <span className="hidden text-white/70 sm:inline">
              {user?.name}
              {isAdmin && <span className="ml-2 rounded-full border border-marigold/60 px-2 py-0.5 text-xs text-marigold">Admin</span>}
            </span>
            <button type="button" onClick={signOut} className="inline-flex items-center gap-1.5 rounded-full px-3 py-2 font-semibold text-white/80 hover:bg-white/10 hover:text-white">
              <LogOut size={16} aria-hidden="true" />
              Log out
            </button>
          </div>
        </div>
      </header>
      <main id="main" className="mx-auto max-w-6xl px-4 pt-8 pb-20 sm:px-6 lg:px-8">
        <Outlet />
      </main>
    </div>
  );
}
