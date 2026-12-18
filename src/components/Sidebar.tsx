import { FolderKanban, Home, User, X } from 'lucide-react';
import type { NavView, UserProfile } from '../types/teamflow';
import { Avatar } from './Avatar';
import { TeamFlowLogo } from './TeamFlowLogo';

interface SidebarProps {
  activeView: NavView;
  onSelectView: (view: NavView) => void;
  currentUser: UserProfile;
  myTasksCount: number;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const NAV_ITEMS: Array<{
  id: NavView;
  label: string;
  icon: typeof Home;
}> = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'projects', label: 'Projects', icon: FolderKanban },
  { id: 'profile', label: 'Profile', icon: User },
];

export function Sidebar({
  activeView,
  onSelectView,
  currentUser,
  myTasksCount,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const handleSelect = (view: NavView) => {
    onSelectView(view);
    onCloseMobile();
  };

  const navBody = (
    <div className="slab-panel flex h-full flex-col justify-between p-4">
      <div>
        <div className="flex items-center justify-between gap-2 px-1.5 pt-1 pb-5">
          <button
            type="button"
            onClick={() => handleSelect('home')}
            className="flex min-h-[44px] items-center gap-2.5 text-left group focus:outline-none"
          >
            <TeamFlowLogo size="sm" />
            <span className="font-display text-lg font-extrabold tracking-tight text-[#F5F5F7]">
              TeamFlow
            </span>
          </button>

          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close navigation menu"
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-[#9A9AAE] hover:bg-white/10 hover:text-[#F5F5F7] lg:hidden"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <nav className="space-y-1.5" aria-label="Main navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelect(item.id)}
                className={`btn-motion group flex min-h-[44px] w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-colors whitespace-nowrap ${
                  isActive
                    ? 'bg-gradient-to-r from-[#FF5B1F]/22 to-[#3B5BFF]/20 text-[#F5F5F7] border border-white/15 shadow-[inset_0_1px_0_rgba(255,255,255,0.14),0_6px_14px_-6px_rgba(0,0,0,0.8)]'
                    : 'text-[#9A9AAE] hover:bg-white/[0.05] hover:text-[#F5F5F7] border border-transparent'
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon
                    className={`h-4 w-4 transition-colors ${
                      isActive
                        ? 'text-[#FF8A3D]'
                        : 'text-[#9A9AAE] group-hover:text-[#F5F5F7]'
                    }`}
                    aria-hidden="true"
                  />
                  <span>{item.label}</span>
                </span>
                {item.id === 'home' && myTasksCount > 0 && (
                  <span
                    className="font-mono text-xs font-bold text-[#FF8A3D] tabular-nums"
                    title="Active tasks"
                  >
                    {myTasksCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      <div className="pt-4 border-t border-white/[0.08]">
        <button
          type="button"
          onClick={() => handleSelect('profile')}
          className="flex min-h-[48px] w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left hover:bg-white/[0.06] transition-colors"
        >
          <Avatar
            name={currentUser.displayName}
            src={currentUser.photoURL}
            size="sm"
          />
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-semibold text-[#F5F5F7]">
              {currentUser.displayName}
            </p>
            <p className="truncate text-[11px] text-[#9A9AAE]">
              {currentUser.email}
            </p>
          </div>
        </button>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block lg:w-64 lg:shrink-0 lg:sticky lg:top-0 lg:h-screen lg:p-4 lg:pr-0">
        {navBody}
      </aside>

      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden flex"
          role="dialog"
          aria-modal="true"
          aria-label="Mobile navigation"
        >
          <div
            className="animate-modal-backdrop fixed inset-0 bg-black/75 backdrop-blur-sm"
            onClick={onCloseMobile}
          />
          <div className="relative z-10 w-72 max-w-[82vw] h-full p-3">
            {navBody}
          </div>
        </div>
      )}
    </>
  );
}
