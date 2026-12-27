import { AnimatePresence, motion } from 'framer-motion';
import {
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  Package,
  ShoppingBag,
  Sparkles,
  Store,
  Sun,
  User,
  X,
} from 'lucide-react';
import { useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../store/useAuthStore.js';
import { useCartStore } from '../store/useCartStore.js';
import { useThemeStore } from '../store/useThemeStore.js';
import { Logo } from './Logo.jsx';

const navLinks = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, auth: true },
  { to: '/restaurants', label: 'Restaurants', icon: Store, auth: false },
  { to: '/genie', label: 'Genie AI', icon: Sparkles, auth: true },
  { to: '/orders', label: 'Orders', icon: Package, auth: true },
  { to: '/profile', label: 'Profile', icon: User, auth: true },
];

export function Navbar() {
  const { user, token, logout } = useAuthStore();
  const { cart, toggleCart, resetCartState } = useCartStore();
  const { theme, toggleTheme } = useThemeStore();
  const [mobileOpen, setMobileOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  const itemCount = (cart?.items || []).reduce((acc, i) => acc + i.quantity, 0);

  const handleLogout = () => {
    logout();
    resetCartState();
    navigate('/');
  };

  const visibleLinks = navLinks.filter((link) => !link.auth || Boolean(token));

  return (
    <header className="sticky top-0 z-40 border-b border-[#EFE3D3] bg-[#FFFBF5]/85 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link to={token ? '/dashboard' : '/'} className="shrink-0">
          <Logo />
        </Link>

        <nav className="hidden md:flex items-center gap-1">
          {visibleLinks.map(({ to, label, icon: Icon }) => {
            const isActive =
              location.pathname === to ||
              (to !== '/' && location.pathname.startsWith(`${to}/`));
            return (
              <NavLink
                key={to}
                to={to}
                className={`relative flex items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-medium transition-colors ${
                  isActive ? 'text-[#EA580C]' : 'text-[#57534E] hover:text-[#1C1917]'
                }`}
              >
                {isActive && (
                  <motion.span
                    layoutId="navbar-active-pill"
                    transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                    className="absolute inset-0 rounded-xl bg-[#FF6B35]/12 border border-[#FF6B35]/25"
                  />
                )}
                <Icon className="relative z-10 h-4 w-4" />
                <span className="relative z-10">{label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="flex items-center gap-2.5">
          <motion.button
            type="button"
            whileTap={{ scale: 0.94 }}
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Switch to Cream Theme' : 'Switch to Dark Theme'}
            title={theme === 'dark' ? 'Switch to Cream Theme' : 'Switch to Dark Theme'}
            className="flex items-center gap-1.5 rounded-xl border border-[#EFE3D3] bg-white px-3 py-2 text-xs font-semibold text-[#1C1917] shadow-sm transition hover:border-[#FF6B35]/50"
          >
            {theme === 'dark' ? (
              <>
                <Sun className="h-4 w-4 text-[#FF6B35]" />
                <span className="hidden sm:inline">Cream</span>
              </>
            ) : (
              <>
                <Moon className="h-4 w-4 text-[#FF6B35]" />
                <span className="hidden sm:inline">Dark</span>
              </>
            )}
          </motion.button>

          {token ? (
            <>
              <motion.button
                type="button"
                whileTap={{ scale: 0.96 }}
                onClick={toggleCart}
                aria-label="Open Cart"
                className="relative flex items-center gap-2 rounded-xl border border-[#EFE3D3] bg-white px-3.5 py-2 text-sm font-semibold text-[#1C1917] shadow-sm transition hover:border-[#FF6B35]/50 hover:shadow-md"
              >
                <ShoppingBag className="h-4 w-4 text-[#FF6B35]" />
                <span className="hidden sm:inline">Cart</span>
                <AnimatePresence mode="popLayout">
                  {itemCount > 0 && (
                    <motion.span
                      key={itemCount}
                      initial={{ scale: 0.5, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      exit={{ scale: 0.5, opacity: 0 }}
                      transition={{ type: 'spring', stiffness: 500, damping: 24 }}
                      className="flex h-5 min-w-5 items-center justify-center rounded-full bg-[#FF6B35] px-1.5 text-xs font-bold text-white"
                    >
                      {itemCount}
                    </motion.span>
                  )}
                </AnimatePresence>
              </motion.button>

              <div className="hidden lg:flex items-center gap-2 rounded-xl border border-[#EFE3D3] bg-white px-3 py-1.5 text-xs text-[#57534E] shadow-sm">
                <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                <span className="font-semibold text-[#1C1917]">
                  {user?.name?.split(' ')[0] || 'User'}
                </span>
                <span className="uppercase tracking-wider text-[10px] font-bold text-[#EA580C] bg-[#FF6B35]/10 px-1.5 py-0.5 rounded">
                  {user?.diet || 'veg'}
                </span>
              </div>

              <motion.button
                type="button"
                whileTap={{ scale: 0.92 }}
                onClick={handleLogout}
                title="Logout"
                className="hidden sm:flex items-center justify-center rounded-xl border border-[#EFE3D3] bg-white p-2 text-[#57534E] shadow-sm transition hover:border-rose-400 hover:text-rose-600"
              >
                <LogOut className="h-4 w-4" />
              </motion.button>
            </>
          ) : (
            <div className="flex items-center gap-2">
              <Link
                to="/login"
                className="rounded-xl px-4 py-2 text-sm font-medium text-[#57534E] transition hover:text-[#1C1917]"
              >
                Log in
              </Link>
              <Link
                to="/signup"
                className="rounded-xl bg-[#FF6B35] px-4 py-2 text-sm font-semibold text-white shadow-lg shadow-[#FF6B35]/25 transition hover:bg-[#EA580C]"
              >
                Start Ordering
              </Link>
            </div>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            className="md:hidden rounded-xl border border-[#EFE3D3] bg-white p-2 text-[#1C1917] shadow-sm"
            aria-label="Toggle Menu"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="md:hidden overflow-hidden border-t border-[#EFE3D3] bg-[#FFFBF5] px-4 py-3 space-y-1"
          >
            {visibleLinks.map(({ to, label, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium ${
                    isActive ? 'bg-[#FF6B35]/12 text-[#EA580C]' : 'text-[#57534E]'
                  }`
                }
              >
                <Icon className="h-4 w-4" />
                {label}
              </NavLink>
            ))}
            {token && (
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  handleLogout();
                }}
                className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium text-rose-600 hover:bg-rose-50"
              >
                <LogOut className="h-4 w-4" />
                Logout
              </button>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
