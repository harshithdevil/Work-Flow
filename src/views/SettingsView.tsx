import { LogOut, Sparkles, UserCheck } from 'lucide-react';
import sprintMilestoneImg from '../assets/images/sprint_milestone_3d_1797594347516.jpg';
import { Avatar } from '../components/Avatar';
import type { UserProfile } from '../types/teamflow';

interface SettingsViewProps {
  currentUser: UserProfile;
  creatingSample: boolean;
  loggingOut: boolean;
  onCreateSampleProject: () => void;
  onLogout: () => void;
}

export function SettingsView({
  currentUser,
  creatingSample,
  loggingOut,
  onCreateSampleProject,
  onLogout,
}: SettingsViewProps) {
  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <div className="slab-panel p-5 sm:p-6">
        <h1 className="font-display text-xl font-extrabold text-[#F5F5F7] sm:text-2xl">
          Profile
        </h1>
        <p className="mt-0.5 text-sm text-[#9A9AAE]">
          Manage your account, load demo data, or sign out.
        </p>
      </div>

      {/* Signed-in Account */}
      <section className="slab-panel p-5 sm:p-6 space-y-4">
        <div className="flex items-start gap-3">
          <UserCheck
            className="mt-0.5 h-5 w-5 text-[#FF8A3D] shrink-0"
            aria-hidden="true"
          />
          <div>
            <h2 className="font-display text-base font-bold text-[#F5F5F7]">
              Account
            </h2>
            <p className="mt-0.5 text-xs text-[#9A9AAE]">
              Your name and contact details are shown to teammates on shared projects.
            </p>
          </div>
        </div>

        <div className="slab-subcard flex flex-col gap-4 rounded-2xl p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3.5 min-w-0">
            <Avatar
              name={currentUser.displayName}
              src={currentUser.photoURL}
              size="lg"
            />
            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-[#F5F5F7]">
                {currentUser.displayName}
              </p>
              <p className="truncate text-xs text-[#9A9AAE]">
                {currentUser.email}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onLogout}
            disabled={loggingOut}
            className="btn-motion min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl border border-[#FF3B5C]/45 bg-[#FF3B5C]/15 px-4 py-2 text-xs font-bold text-[#FF5D7A] hover:bg-[#FF3B5C]/25 whitespace-nowrap shrink-0 disabled:opacity-60"
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{loggingOut ? 'Logging out...' : 'Log out'}</span>
          </button>
        </div>
      </section>

      {/* Demo Data Generator */}
      <section className="slab-panel p-5 sm:p-6">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
          <div className="w-full sm:w-44 aspect-[4/3] shrink-0 overflow-hidden rounded-2xl border border-white/[0.1] bg-[#0B0B0F] shadow-[0_18px_36px_-14px_rgba(0,0,0,0.85)]">
            <img
              src={sprintMilestoneImg}
              alt="3D milestone podium illustration"
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover"
            />
          </div>

          <div className="min-w-0 flex-1">
            <h2 className="font-display text-base font-bold text-[#F5F5F7]">
              Demo Data
            </h2>
            <p className="mt-1 text-xs text-[#9A9AAE] leading-relaxed">
              Add an example project with 6 sample tasks so you can try updating statuses and checking off items right away.
            </p>

            <div className="mt-4">
              <button
                type="button"
                disabled={creatingSample}
                onClick={onCreateSampleProject}
                className="btn-raised-primary min-h-[44px] inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-extrabold disabled:opacity-60"
              >
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                <span>
                  {creatingSample ? 'Loading demo data...' : 'Load demo project'}
                </span>
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
