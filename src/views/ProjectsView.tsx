import type { CSSProperties } from 'react';
import { Pencil, Plus, Trash2, Users } from 'lucide-react';
import emptyProjectsImg from '../assets/images/empty_projects_3d_1797594348092.jpg';
import { ProgressRing, TiltSlab } from '../components/MotionPrimitives';
import { PROJECT_ACCENT_STYLES } from '../components/TaskIndicators';
import type { Project, Task } from '../types/teamflow';
import { calculateProjectProgress, toLocalISODate } from '../utils/taskMetrics';

interface ProjectsViewProps {
  projects: Project[];
  tasks: Task[];
  currentUserUid: string;
  onOpenProjectBoard: (projectId: string) => void;
  onNewProject: () => void;
  onEditProject: (project: Project) => void;
  onDeleteProject: (project: Project) => void;
}

export function ProjectsView({
  projects,
  tasks,
  currentUserUid,
  onOpenProjectBoard,
  onNewProject,
  onEditProject,
  onDeleteProject,
}: ProjectsViewProps) {
  const today = toLocalISODate();

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <div className="slab-panel flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-xl font-extrabold text-[#F5F5F7] sm:text-2xl">
            Projects
          </h1>
          <p className="mt-0.5 text-sm text-[#9A9AAE]">
            Open any project to manage tasks and team members.
          </p>
        </div>

        <button
          type="button"
          onClick={onNewProject}
          className="btn-raised-primary min-h-[44px] inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-extrabold whitespace-nowrap shrink-0"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>New project</span>
        </button>
      </div>

      {projects.length === 0 ? (
        <div className="slab-panel py-12 px-4 text-center">
          <div className="mx-auto mb-4 w-52 aspect-[4/3] overflow-hidden rounded-2xl border border-white/[0.08] bg-[#0B0B0F] shadow-[0_18px_36px_-14px_rgba(0,0,0,0.85)]">
            <img
              src={emptyProjectsImg}
              alt="Empty projects illustration"
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover"
            />
          </div>
          <p className="text-sm text-[#9A9AAE] max-w-md mx-auto">
            No projects yet. Create your first project.
          </p>
          <button
            type="button"
            onClick={onNewProject}
            className="btn-raised-primary min-h-[44px] mt-5 inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-extrabold"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>New project</span>
          </button>
        </div>
      ) : (
        <div className="perspective-stage grid grid-cols-1 gap-5 md:grid-cols-2">
          {projects.map((project, idx) => {
            const progress = calculateProjectProgress(project.id, tasks, today);
            const accent = PROJECT_ACCENT_STYLES[project.color];
            const isOwner = project.ownerId === currentUserUid;

            return (
              <TiltSlab
                key={project.id}
                style={{ '--stagger': idx } as CSSProperties}
                className={`animate-card-stagger flex flex-col justify-between rounded-[20px] p-5 ${
                  idx < 3 ? 'slab-panel' : 'slab-subcard'
                } hover:border-white/20`}
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => onOpenProjectBoard(project.id)}
                        className="flex min-h-[36px] items-center gap-2.5 text-left group min-w-0"
                      >
                        <span
                          className={`h-3 w-3 rounded-sm shrink-0 ${accent.bar}`}
                          aria-hidden="true"
                        />
                        <h2 className="truncate font-display text-base font-bold text-[#F5F5F7] group-hover:text-[#FF8A3D] transition-colors">
                          {project.name}
                        </h2>
                      </button>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => onEditProject(project)}
                          aria-label={`Edit project ${project.name}`}
                          className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-[#9A9AAE] hover:bg-white/[0.08] hover:text-[#F5F5F7] transition-colors"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        {isOwner && (
                          <button
                            type="button"
                            onClick={() => onDeleteProject(project)}
                            aria-label={`Delete project ${project.name}`}
                            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-[#9A9AAE] hover:bg-[#FF3B5C]/15 hover:text-[#FF5D7A] transition-colors"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </div>

                    <p className="mt-2 text-sm leading-relaxed text-[#9A9AAE] line-clamp-2">
                      {project.description}
                    </p>
                  </div>

                  <ProgressRing
                    percentage={progress.percentage}
                    idSuffix={project.id}
                  />
                </div>

                <div className="mt-5 pt-4 border-t border-white/[0.08] flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-3 text-xs text-[#F5F5F7] font-mono tabular-nums">
                    <span className="inline-flex items-center gap-1.5 text-[#9A9AAE]">
                      <Users className="h-3.5 w-3.5" aria-hidden="true" />
                      {project.memberIds.length}{' '}
                      {project.memberIds.length === 1 ? 'member' : 'members'}
                    </span>
                    <span aria-hidden="true" className="text-[#9A9AAE]/50">
                      ·
                    </span>
                    <span>
                      {progress.completed}/{progress.total} done
                    </span>
                    {progress.overdue > 0 && (
                      <>
                        <span aria-hidden="true" className="text-[#9A9AAE]/50">
                          ·
                        </span>
                        <span className="text-[#FF5D7A] font-semibold">
                          {progress.overdue} overdue
                        </span>
                      </>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => onOpenProjectBoard(project.id)}
                    className="min-h-[36px] text-xs font-bold text-[#FF8A3D] hover:text-[#F5F5F7] transition-colors whitespace-nowrap"
                  >
                    Open →
                  </button>
                </div>
              </TiltSlab>
            );
          })}
        </div>
      )}
    </div>
  );
}
