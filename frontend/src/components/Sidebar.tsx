import { motion } from 'motion/react';
import { FilePlus2, History, Moon, Sun, Waves } from 'lucide-react';
import type { ReactNode } from 'react';

// Persistent app shell, adapted from Watermelon's gridline-dashboard / tallie-dashboard sidebar
// shape (icon rail + labels, active-item highlight) but hand-rolled in this app's own token
// system rather than pulling in shadcn/Radix - see watermelon-reference/README.md.
export type View = 'new' | 'runs';

function NavItem({
  active, icon, label, onClick,
}: { active: boolean; icon: ReactNode; label: string; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className={`relative flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-[13px] font-medium transition-colors ${
        active ? 'text-ink' : 'text-dim hover:bg-sunken hover:text-ink'
      }`}
    >
      {active && (
        <motion.div
          layoutId="nav-pill"
          transition={{ type: 'spring', stiffness: 280, damping: 25, mass: 0.8 }}
          className="absolute inset-0 rounded-lg bg-brand-soft"
        />
      )}
      <span className={`relative z-10 flex shrink-0 items-center ${active ? 'text-brand' : 'text-faint'}`}>
        {icon}
      </span>
      <span className="relative z-10">{label}</span>
    </button>
  );
}

export function Sidebar({
  view, setView, dark, setDark,
}: {
  view: View; setView: (v: View) => void;
  dark: boolean; setDark: (b: boolean) => void;
}) {
  return (
    <aside className="flex w-56 shrink-0 flex-col gap-6 border-r border-edge bg-surface px-3 py-5">
      <div className="flex items-center gap-2.5 px-1.5">
        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand text-white shadow-sm">
          <Waves size={17} />
        </span>
        <div className="leading-tight">
          <div className="text-[13px] font-semibold tracking-tight text-ink">Transcript Cleanup</div>
          <div className="text-[11px] text-dim">Local · Gemini</div>
        </div>
      </div>

      <nav className="flex flex-col gap-1">
        <NavItem
          active={view === 'new'}
          icon={<FilePlus2 size={16} />}
          label="New run"
          onClick={() => setView('new')}
        />
        <NavItem
          active={view === 'runs'}
          icon={<History size={16} />}
          label="Run history"
          onClick={() => setView('runs')}
        />
      </nav>

      <div className="mt-auto">
        <button
          onClick={() => setDark(!dark)}
          className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-[13px] font-medium text-dim transition-colors hover:bg-sunken hover:text-ink"
        >
          {dark ? <Sun size={16} /> : <Moon size={16} />}
          {dark ? 'Light mode' : 'Dark mode'}
        </button>
      </div>
    </aside>
  );
}
