import { FolderKanban, Home, User } from 'lucide-react';
import type { NavView } from '../types/teamflow';

interface MobileBottomNavProps {
  activeView: NavView;
  onSelectView: (view: NavView) => void;
}

const ITEMS: Array<{ id: NavView; label: string; icon: typeof Home }> = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'projects', label: 'Projects', icon: FolderKanban },
  { id: 'profile', label: 'Profile', icon: User },
];

export function MobileBottomNav({
  activeView,
  onSelectView,
}: MobileBottomNavProps) {
  return (
    <nav
      aria-label="Mobile navigation"
      className="fixed bottom-3 left-3 right-3 z-40 lg:hidden"
    >
      <div className="slab-panel grid grid-cols-3 h-16 px-1.5 py-1.5">
        {ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectView(item.id)}
              className={`flex min-h-[44px] flex-col items-center justify-center gap-1 rounded-2xl text-[11px] font-semibold transition-colors whitespace-nowrap ${
                isActive
                  ? 'bg-gradient-to-r from-[#FF5B1F]/25 to-[#3B5BFF]/20 text-[#F5F5F7] border border-white/10'
                  : 'text-[#9A9AAE] hover:text-[#F5F5F7]'
              }`}
            >
              <Icon
                className={`h-4 w-4 ${isActive ? 'text-[#FF8A3D]' : ''}`}
                aria-hidden="true"
              />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
