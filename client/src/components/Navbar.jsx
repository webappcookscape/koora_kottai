import { useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { Menu, X, Leaf, CalendarCheck } from 'lucide-react';
import { useResort } from '../context/ResortContext';

const NAV_ITEMS = [
  { label: 'Home', to: '/' },
  { label: 'About Us', to: '/about' },
  { label: 'Facilities', to: '/facilities' },
  { label: 'Gallery', to: '/gallery' },
  { label: 'Contact', to: '/contact' },
  { label: 'My Booking', to: '/my-booking' },
];

export default function Navbar() {
  const { settings } = useResort();
  const [open, setOpen] = useState(false);
  const location = useLocation();
  const isHome = location.pathname === '/';
  const resortName = settings?.resortName || 'Koorakottai';

  return (
    <header
      className={`sticky top-0 z-40 border-b transition-colors ${
        isHome
          ? 'bg-cream/95 backdrop-blur-md border-beige'
          : 'bg-cream/95 backdrop-blur-md border-beige shadow-sm'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-20">
          {/* Brand */}
          <Link to="/" className="flex items-center gap-2.5 group">
            <div className="w-10 h-10 rounded-full bg-forest flex items-center justify-center text-gold shadow-sm group-hover:bg-forest-light transition-colors">
              <Leaf className="w-5 h-5" />
            </div>
            <div>
              <span className="font-serif text-2xl font-bold tracking-wider text-forest leading-none block">
                {resortName}
              </span>
              <span className="text-[10px] uppercase tracking-[0.2em] text-earth-light block mt-0.5">
                Nature Resort
              </span>
            </div>
          </Link>

          {/* Desktop nav */}
          <nav className="hidden lg:flex items-center gap-7">
            {NAV_ITEMS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) =>
                  `text-sm font-medium transition-colors ${
                    isActive
                      ? 'text-forest font-semibold border-b-2 border-gold pb-1'
                      : 'text-ink/80 hover:text-forest'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
            <Link
              to="/availability"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-forest text-cream text-sm font-semibold hover:bg-forest-light transition-all shadow-sm hover:shadow"
            >
              <CalendarCheck className="w-4 h-4 text-gold-light" />
              Book Now
            </Link>
          </nav>

          {/* Mobile toggle */}
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            className="lg:hidden p-2 rounded-lg text-forest hover:bg-beige/60"
            aria-label="Toggle navigation menu"
          >
            {open ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {open && (
        <div className="lg:hidden border-t border-beige bg-cream px-4 py-4 space-y-2 shadow-lg">
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              onClick={() => setOpen(false)}
              className={({ isActive }) =>
                `block px-3 py-2.5 rounded-lg text-sm font-medium ${
                  isActive ? 'bg-forest/10 text-forest font-semibold' : 'text-ink/80 hover:bg-beige/50'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
          <Link
            to="/availability"
            onClick={() => setOpen(false)}
            className="mt-2 flex items-center justify-center gap-2 w-full px-5 py-3 rounded-xl bg-forest text-cream text-sm font-semibold"
          >
            <CalendarCheck className="w-4 h-4 text-gold-light" />
            Book Now
          </Link>
        </div>
      )}
    </header>
  );
}
