import { Menu } from 'lucide-react';
import type { NavView, UserProfile } from '../types/teamflow';
import { Avatar } from './Avatar';

interface TopBarProps {
  activeView: NavView;
  subTitle?: string;
  currentUser: UserProfile;
  onOpenMobileMenu: () => void;
  onOpenProfile: () => void;
}

const VIEW_LABELS: Record<NavView, string> = {
  home: 'Home',
  projects: 'Projects',
  profile: 'Profile',
};

export function TopBar({
  activeView,
  subTitle,
  currentUser,
  onOpenMobileMenu,
  onOpenProfile,
}: TopBarProps) {
  return (
    <header className="sticky top-0 z-30 px-4 pt-3 sm:px-6 lg:px-8 lg:pt-4">
      <div className="slab-panel flex min-h-[58px] items-center justify-between gap-2 px-3.5 py-2 sm:gap-4 sm:px-5">
        {/* Left: Mobile Drawer Trigger + Page Name */}
        <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
          <button
            type="button"
            onClick={onOpenMobileMenu}
            aria-label="Open navigation menu"
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-white/[0.08] bg-[#1C1C26] text-[#F5F5F7] hover:bg-white/[0.08] lg:hidden shrink-0"
          >
            <Menu className="h-4 w-4" />
          </button>
          <div className="flex items-center gap-2 text-sm min-w-0">
            <span className="hidden sm:inline text-[#9A9AAE] whitespace-nowrap">
              TeamFlow
            </span>
            <span className="hidden sm:inline text-[#9A9AAE]/50" aria-hidden="true">
              /
            </span>
            <span className="font-display font-bold text-[#F5F5F7] truncate">
              {subTitle || VIEW_LABELS[activeView]}
            </span>
          </div>
        </div>

        {/* Right: Signed-in User Chip */}
        <button
          type="button"
          onClick={onOpenProfile}
          aria-label="Open profile"
          className="flex min-h-[44px] items-center gap-2 rounded-xl border border-white/[0.08] bg-[#1C1C26] px-2.5 py-1.5 text-left hover:border-white/20 transition-colors shrink-0"
        >
          <Avatar
            name={currentUser.displayName}
            src={currentUser.photoURL}
            size="xs"
          />
          <span className="hidden sm:inline max-w-[140px] truncate text-xs font-semibold text-[#F5F5F7]">
            {currentUser.displayName}
          </span>
        </button>
      </div>
    </header>
  );
}
