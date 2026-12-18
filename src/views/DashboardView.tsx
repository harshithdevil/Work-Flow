import { useState } from 'react';
import { Check, ChevronRight, Plus } from 'lucide-react';
import emptyProjectsImg from '../assets/images/empty_projects_3d_1797594348092.jpg';
import emptyTasksImg from '../assets/images/empty_tasks_3d_1797594347250.jpg';
import { Avatar } from '../components/Avatar';
import {
  AnimatedNumber,
  AnimatedProgressBar,
  ProgressRing,
  TiltSlab,
} from '../components/MotionPrimitives';
import type {
  Project,
  Task,
  TaskStatus,
  UserProfile,
} from '../types/teamflow';
import {
  calculateDashboardStats,
  calculateProjectProgress,
  formatShortDate,
  getTimeBasedGreeting,
  isTaskDueSoon,
  isTaskOverdue,
  toLocalISODate,
} from '../utils/taskMetrics';

interface DashboardViewProps {
  projects: Project[];
  userProfiles: Map<string, UserProfile>;
  tasks: Task[];
  currentUser: UserProfile;
  onOpenProjectBoard: (projectId: string) => void;
  onNewProject: () => void;
  onNewTask: () => void;
  onEditTask: (task: Task) => void;
  onChangeTaskStatus: (
    projectId: string,
    taskId: string,
    status: TaskStatus
  ) => void;
}

export function DashboardView({
  projects,
  userProfiles,
  tasks,
  currentUser,
  onOpenProjectBoard,
  onNewProject,
  onNewTask,
  onEditTask,
  onChangeTaskStatus,
}: DashboardViewProps) {
  const [statusFilter, setStatusFilter] = useState<TaskStatus | 'all'>('all');
  const now = new Date();
  const today = toLocalISODate(now);

  // Strictly derived on every render from real Firestore state
  const stats = calculateDashboardStats(projects, tasks, today);
  const greeting = getTimeBasedGreeting(
    currentUser.displayName,
    currentUser.email,
    now
  );
  const formattedToday = now.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  });

  const projectMap = new Map(projects.map((p) => [p.id, p]));

  const attentionTasks = tasks
    .filter((t) => isTaskOverdue(t, today) || isTaskDueSoon(t, today, 3))
    .slice()
    .sort((a, b) => a.deadline.localeCompare(b.deadline));

  const visibleTasks = (
    statusFilter === 'all'
      ? tasks
      : tasks.filter((t) => t.status === statusFilter)
  )
    .slice()
    .sort((a, b) => {
      // Show active tasks before done tasks, then by nearest due date
      if (a.status === 'Completed' && b.status !== 'Completed') return 1;
      if (a.status !== 'Completed' && b.status === 'Completed') return -1;
      return a.deadline.localeCompare(b.deadline);
    });

  const statusPills: Array<{
    status: TaskStatus;
    label: string;
    count: number;
    dotColor: string;
    activeClass: string;
  }> = [
    {
      status: 'Pending',
      label: 'To do',
      count: stats.pendingTasks,
      dotColor: 'bg-[#FFC53D]',
      activeClass: 'border-[#FFC53D]/60 bg-[#FFC53D]/15 text-[#F5F5F7]',
    },
    {
      status: 'In Progress',
      label: 'Doing',
      count: stats.inProgressTasks,
      dotColor: 'bg-[#3B5BFF]',
      activeClass: 'border-[#3B5BFF]/65 bg-[#3B5BFF]/20 text-[#F5F5F7]',
    },
    {
      status: 'Completed',
      label: 'Done',
      count: stats.completedTasks,
      dotColor: 'bg-[#22C55E]',
      activeClass: 'border-[#22C55E]/60 bg-[#22C55E]/15 text-[#F5F5F7]',
    },
  ];

  return (
    <div className="mx-auto max-w-3xl space-y-6 pb-20">
      {/* 1. One-line greeting and date */}
      <header className="px-1">
        <h1 className="font-display text-2xl font-extrabold tracking-tight text-[#F5F5F7] sm:text-[28px] truncate">
          {greeting}
        </h1>
        <p className="mt-1 text-xs font-medium text-[#9A9AAE]">
          {formattedToday}
        </p>
      </header>

      {/* 2. One large progress card */}
      <section className="perspective-stage" aria-label="Overall progress">
        <TiltSlab
          maxTiltDeg={4}
          className="slab-panel flex flex-col items-center gap-5 p-6 sm:flex-row sm:gap-7"
        >
          <ProgressRing
            percentage={stats.overallProgressPercentage}
            size={108}
            strokeWidth={9}
            idSuffix="home-main"
          />

          <div className="text-center sm:text-left">
            <p className="font-display text-xl font-extrabold text-[#F5F5F7] tabular-nums">
              <AnimatedNumber value={stats.overallProgressPercentage} />% done
            </p>
            <p className="mt-1 text-sm text-[#9A9AAE] tabular-nums">
              <AnimatedNumber value={stats.completedTasks} /> of{' '}
              <AnimatedNumber value={stats.totalTasks} /> tasks finished
            </p>
          </div>
        </TiltSlab>
      </section>

      {/* 3. Three simple count pills in a row (tap to filter My tasks) */}
      <section
        aria-label="Filter tasks by status"
        className="grid grid-cols-3 gap-2.5 sm:gap-3"
      >
        {statusPills.map((pill) => {
          const active = statusFilter === pill.status;
          return (
            <button
              key={pill.status}
              type="button"
              aria-pressed={active}
              onClick={() =>
                setStatusFilter((prev) =>
                  prev === pill.status ? 'all' : pill.status
                )
              }
              className={`btn-motion min-h-[48px] flex items-center justify-center gap-2 rounded-2xl border px-3 py-2.5 text-xs sm:text-sm font-bold transition-colors ${
                active
                  ? pill.activeClass
                  : 'slab-subcard text-[#F5F5F7] hover:border-white/20'
              }`}
            >
              <span
                className={`h-2 w-2 rounded-full shrink-0 ${pill.dotColor}`}
                aria-hidden="true"
              />
              <span>{pill.label}</span>
              <span className="font-mono text-xs text-[#9A9AAE] tabular-nums">
                <AnimatedNumber value={pill.count} />
              </span>
            </button>
          );
        })}
      </section>

      {/* 4. Highlighted "Needs attention" card ONLY if overdue or due within 3 days */}
      {attentionTasks.length > 0 && (
        <section
          aria-label="Tasks needing attention"
          className="slab-panel border-[#FF5B1F]/35 bg-[#1B1316]/90 p-5"
        >
          <h2 className="font-display text-sm font-bold text-[#F5F5F7]">
            {attentionTasks.length}{' '}
            {attentionTasks.length === 1
              ? 'task needs your attention'
              : 'tasks need your attention'}
          </h2>

          <ul className="mt-3 divide-y divide-white/[0.06]">
            {attentionTasks.map((task) => {
              const overdue = isTaskOverdue(task, today);
              return (
                <li key={task.id}>
                  <button
                    type="button"
                    onClick={() => onEditTask(task)}
                    className="flex min-h-[44px] w-full items-center justify-between gap-3 py-2.5 text-left group"
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={`h-2 w-2 rounded-full shrink-0 ${
                          overdue ? 'bg-[#FF3B5C]' : 'bg-[#FFC53D]'
                        }`}
                        aria-hidden="true"
                      />
                      <span className="truncate text-sm font-medium text-[#F5F5F7] group-hover:text-[#FF8A3D] transition-colors">
                        {task.title}
                      </span>
                    </span>

                    <span className="flex items-center gap-2 shrink-0 text-xs font-mono tabular-nums">
                      {overdue && (
                        <span className="rounded-md bg-[#FF3B5C]/20 px-1.5 py-0.5 text-[11px] font-bold text-[#FF5D7A]">
                          Overdue
                        </span>
                      )}
                      <span className="text-[#9A9AAE]">
                        {formatShortDate(task.deadline)}
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {/* 5. "My tasks" simple list */}
      <section className="slab-panel p-5">
        <div className="flex items-center justify-between gap-3 pb-3">
          <h2 className="font-display text-base font-bold text-[#F5F5F7]">
            My tasks
          </h2>
          {statusFilter !== 'all' && (
            <button
              type="button"
              onClick={() => setStatusFilter('all')}
              className="min-h-[36px] text-xs font-semibold text-[#FF8A3D] hover:text-[#F5F5F7] transition-colors"
            >
              Show all
            </button>
          )}
        </div>

        {tasks.length === 0 ? (
          <div className="py-6 text-center">
            <div className="mx-auto mb-4 w-40 aspect-[4/3] overflow-hidden rounded-2xl border border-white/[0.08] bg-[#0B0B0F]">
              <img
                src={emptyTasksImg}
                alt="Empty task list illustration"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
            </div>
            <p className="text-sm text-[#9A9AAE]">
              {projects.length === 0
                ? 'No tasks yet. Create your first project to add tasks.'
                : 'No tasks yet. Create your first task.'}
            </p>
            <button
              type="button"
              onClick={projects.length === 0 ? onNewProject : onNewTask}
              className="btn-raised-primary min-h-[44px] mt-4 inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-extrabold"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>{projects.length === 0 ? 'New project' : 'New task'}</span>
            </button>
          </div>
        ) : visibleTasks.length === 0 ? (
          <div className="py-6 text-center">
            <p className="text-sm text-[#9A9AAE]">
              No tasks match this filter.
            </p>
            <button
              type="button"
              onClick={() => setStatusFilter('all')}
              className="btn-raised-secondary min-h-[44px] mt-3 inline-flex items-center rounded-xl px-4 py-2 text-xs font-semibold"
            >
              Show all tasks
            </button>
          </div>
        ) : (
          <ul className="divide-y divide-white/[0.06]">
            {visibleTasks.map((task) => {
              const project = projectMap.get(task.projectId);
              const assignee = task.assigneeId
                ? userProfiles.get(task.assigneeId)
                : undefined;
              const isDone = task.status === 'Completed';
              const overdue = isTaskOverdue(task, today);

              return (
                <li
                  key={task.id}
                  className="flex items-center gap-3 py-2.5"
                >
                  <button
                    type="button"
                    role="checkbox"
                    aria-checked={isDone}
                    aria-label={`Mark "${task.title}" as ${isDone ? 'to do' : 'done'}`}
                    onClick={() =>
                      onChangeTaskStatus(
                        task.projectId,
                        task.id,
                        isDone ? 'Pending' : 'Completed'
                      )
                    }
                    className="flex min-h-[44px] min-w-[44px] -ml-2 items-center justify-center rounded-xl hover:bg-white/[0.04] transition-colors shrink-0"
                  >
                    <span
                      className={`flex h-5 w-5 items-center justify-center rounded-md border transition-colors ${
                        isDone
                          ? 'border-[#22C55E] bg-[#22C55E] text-[#0B0B0F]'
                          : 'border-white/25 bg-[#0B0B0F]'
                      }`}
                    >
                      {isDone && <Check className="h-3.5 w-3.5 stroke-[3]" />}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onEditTask(task)}
                    className="flex min-h-[44px] flex-1 items-center justify-between gap-3 text-left min-w-0 group"
                  >
                    <div className="min-w-0 flex-1">
                      <p
                        className={`truncate text-sm font-semibold transition-colors ${
                          isDone
                            ? 'line-through text-[#9A9AAE]'
                            : 'text-[#F5F5F7] group-hover:text-[#FF8A3D]'
                        }`}
                      >
                        {task.title}
                      </p>
                      <p className="truncate text-xs text-[#9A9AAE]">
                        {project?.name ?? 'Project'}
                      </p>
                    </div>

                    <div className="flex items-center gap-2.5 shrink-0">
                      <div className="flex items-center gap-1.5 text-xs font-mono tabular-nums">
                        {overdue && (
                          <span className="rounded-md bg-[#FF3B5C]/20 px-1.5 py-0.5 text-[11px] font-bold text-[#FF5D7A]">
                            Overdue
                          </span>
                        )}
                        <span
                          className={
                            overdue ? 'text-[#FF5D7A]' : 'text-[#9A9AAE]'
                          }
                        >
                          {formatShortDate(task.deadline)}
                        </span>
                      </div>

                      {assignee && (
                        <Avatar
                          name={assignee.displayName}
                          src={assignee.photoURL}
                          size="xs"
                        />
                      )}
                    </div>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* 6. "My projects" simple list */}
      <section className="slab-panel p-5">
        <h2 className="font-display text-base font-bold text-[#F5F5F7] pb-3">
          My projects
        </h2>

        {projects.length === 0 ? (
          <div className="py-6 text-center">
            <div className="mx-auto mb-4 w-40 aspect-[4/3] overflow-hidden rounded-2xl border border-white/[0.08] bg-[#0B0B0F]">
              <img
                src={emptyProjectsImg}
                alt="Empty projects illustration"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
            </div>
            <p className="text-sm text-[#9A9AAE]">
              No projects yet. Create your first project.
            </p>
            <button
              type="button"
              onClick={onNewProject}
              className="btn-raised-secondary min-h-[44px] mt-4 inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold"
            >
              <Plus className="h-4 w-4 text-[#FF8A3D]" aria-hidden="true" />
              <span>Create project</span>
            </button>
          </div>
        ) : (
          <ul className="divide-y divide-white/[0.06]">
            {projects.map((project) => {
              const progress = calculateProjectProgress(
                project.id,
                tasks,
                today
              );
              return (
                <li key={project.id}>
                  <button
                    type="button"
                    onClick={() => onOpenProjectBoard(project.id)}
                    className="flex min-h-[52px] w-full items-center justify-between gap-4 py-3 text-left group"
                  >
                    <div className="min-w-0 flex-1 space-y-2">
                      <div className="flex items-center justify-between gap-3">
                        <span className="truncate text-sm font-semibold text-[#F5F5F7] group-hover:text-[#FF8A3D] transition-colors">
                          {project.name}
                        </span>
                        <span className="shrink-0 font-mono text-xs text-[#9A9AAE] tabular-nums">
                          {progress.completed}/{progress.total} done
                        </span>
                      </div>
                      <AnimatedProgressBar
                        percentage={progress.percentage}
                        heightClass="h-1.5"
                      />
                    </div>
                    <ChevronRight
                      className="h-4 w-4 shrink-0 text-[#9A9AAE] group-hover:text-[#F5F5F7] transition-colors"
                      aria-hidden="true"
                    />
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* 7. One floating "+ New task" button, bottom right */}
      <button
        type="button"
        onClick={projects.length === 0 ? onNewProject : onNewTask}
        className="btn-raised-primary fixed bottom-24 right-4 z-30 inline-flex min-h-[48px] items-center gap-2 rounded-full px-5 text-sm font-extrabold shadow-[0_14px_30px_-8px_rgba(255,91,31,0.7)] lg:bottom-8 lg:right-8"
      >
        <Plus className="h-4 w-4" aria-hidden="true" />
        <span>New task</span>
      </button>
    </div>
  );
}
