import { Link, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import { sounds } from '@/lib/sounds';
import { Search, FileText, Home } from 'lucide-react';

const navItems = [
  { path: '/', label: 'Baker St.', icon: Home },
  { path: '/investigate', label: 'Investigate', icon: Search },
  { path: '/case-files', label: 'Case Files', icon: FileText },
];

export default function Navbar() {
  const location = useLocation();

  return (
    <motion.nav
      initial={{ y: -20, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      className="fixed top-3 left-3 right-3 sm:left-6 sm:right-6 z-50 glass-strong rounded-2xl"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3 flex items-center justify-between">
        <Link
          to="/"
          className="flex items-center gap-3 group"
          onClick={() => sounds.click()}
          onMouseEnter={() => sounds.hover()}
        >
          <div className="w-9 h-9 rounded-full glass-light flex items-center justify-center border border-primary/40">
            <Search className="w-4 h-4 text-primary" />
          </div>
          <span className="font-display text-lg tracking-widest uppercase gaslight-text hidden sm:inline">
            DeductAI
          </span>
        </Link>

        <div className="flex items-center gap-1">
          {navItems.map((item) => {
            const isActive = location.pathname === item.path;
            return (
              <Link
                key={item.path}
                to={item.path}
                onClick={() => sounds.click()}
                onMouseEnter={() => sounds.hover()}
                className="relative px-3 sm:px-4 py-2 rounded-xl font-mono text-xs tracking-wider uppercase transition-colors"
                style={{
                  color: isActive ? 'hsl(38 85% 58%)' : 'hsl(var(--muted-foreground))',
                }}
              >
                {isActive && (
                  <motion.div
                    layoutId="nav-active"
                    className="absolute inset-0 rounded-xl glass-light"
                    style={{ borderColor: 'hsl(38 85% 58% / 0.35)' }}
                    transition={{ type: 'spring', damping: 25, stiffness: 300 }}
                  />
                )}
                <span className="relative flex items-center gap-2">
                  <item.icon className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">{item.label}</span>
                </span>
              </Link>
            );
          })}
        </div>
      </div>
    </motion.nav>
  );
}
