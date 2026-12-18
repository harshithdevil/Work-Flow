import { useState, type CSSProperties, type DragEvent } from 'react';
import {
  ArrowLeft,
  GripVertical,
  Pencil,
  Plus,
  Trash2,
  UserPlus,
  Users,
} from 'lucide-react';
import emptyProjectsImg from '../assets/images/empty_projects_3d_1797594348092.jpg';
import emptyTasksImg from '../assets/images/empty_tasks_3d_1797594347250.jpg';
import { Avatar } from '../components/Avatar';
import {
  AnimatedNumber,
  AnimatedProgressBar,
  TiltSlab,
} from '../components/MotionPrimitives';
import {
  DeadlineIndicator,
  PROJECT_ACCENT_STYLES,
} from '../components/TaskIndicators';
import type { Project, Task, TaskStatus, UserProfile } from '../types/teamflow';
import {
  calculateMemberStats,
  calculateProjectProgress,
  formatShortDate,
  getDeadlineUrgency,
  getProjectMembers,
  isTaskOverdue,
  toLocalISODate,
} from '../utils/taskMetrics';

interface ProjectBoardViewProps {
  projects: Project[];
  userProfiles: Map<string, UserProfile>;
  tasks: Task[];
  currentUserUid: string;
  selectedProjectId: string;
  onBackToProjects?: () => void;
  onSelectProject: (projectId: string) => void;
  onNewProject: () => void;
  onEditProject: (project: Project) => void;
  onDeleteProject: (project: Project) => void;
  onAddMemberToProject: (project: Project) => void;
  onRemoveMember: (project: Project, member: UserProfile) => void;
  onNewTaskInProject: (projectId: string, status?: TaskStatus) => void;
  onEditTask: (task: Task) => void;
  onDeleteTask: (task: Task) => void;
  onChangeTaskStatus: (
    projectId: string,
    taskId: string,
    newStatus: TaskStatus
  ) => void;
}

const COLUMNS: Array<{
  status: TaskStatus;
  title: string;
  dotColor: string;
}> = [
  { status: 'Pending', title: 'To do', dotColor: 'bg-[#FFC53D]' },
  { status: 'In Progress', title: 'Doing', dotColor: 'bg-[#3B5BFF]' },
  { status: 'Completed', title: 'Done', dotColor: 'bg-[#22C55E]' },
];

export function ProjectBoardView({
  projects,
  userProfiles,
  tasks,
  currentUserUid,
  selectedProjectId,
  onBackToProjects,
  onSelectProject,
  onNewProject,
  onEditProject,
  onDeleteProject,
  onAddMemberToProject,
  onRemoveMember,
  onNewTaskInProject,
  onEditTask,
  onDeleteTask,
  onChangeTaskStatus,
}: ProjectBoardViewProps) {
  const [draggedTask, setDraggedTask] = useState<{
    id: string;
    projectId: string;
  } | null>(null);
  const [dragOverColumn, setDragOverColumn] = useState<TaskStatus | null>(null);

  const today = toLocalISODate();
  const project =
    projects.find((p) => p.id === selectedProjectId) ?? projects[0] ?? null;

  if (!project) {
    return (
      <div className="slab-panel py-12 px-4 text-center">
        <div className="mx-auto mb-4 w-48 aspect-[4/3] overflow-hidden rounded-2xl border border-white/[0.1] bg-[#0B0B0F] shadow-[0_18px_36px_-14px_rgba(0,0,0,0.85)]">
          <img
            src={emptyProjectsImg}
            alt="Empty projects illustration"
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover"
          />
        </div>
        <h1 className="text-lg font-bold text-[#F5F5F7]">No projects yet</h1>
        <p className="mt-1 text-sm text-[#9A9AAE] max-w-md mx-auto">
          No projects yet. Create your first project.
        </p>
        <button
          type="button"
          onClick={onNewProject}
          className="btn-raised-primary min-h-[44px] mt-5 inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-extrabold"
        >
          <Plus className="h-4 w-4" />
          New project
        </button>
      </div>
    );
  }

  const isOwner = project.ownerId === currentUserUid;
  const projectMembers = getProjectMembers(project, userProfiles);
  const projectTasks = tasks
    .filter((t) => t.projectId === project.id)
    .sort((a, b) => a.deadline.localeCompare(b.deadline));
  const memberMap = new Map(projectMembers.map((m) => [m.uid, m]));
  const progress = calculateProjectProgress(project.id, tasks, today);
  const accent = PROJECT_ACCENT_STYLES[project.color];

  const handleDragStart = (
    e: DragEvent<HTMLElement>,
    taskId: string,
    projectId: string
  ) => {
    setDraggedTask({ id: taskId, projectId });
    e.dataTransfer.setData('text/plain', taskId);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragOver = (e: DragEvent<HTMLElement>, colStatus: TaskStatus) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (dragOverColumn !== colStatus) {
      setDragOverColumn(colStatus);
    }
  };

  const handleDrop = (e: DragEvent<HTMLElement>, colStatus: TaskStatus) => {
    e.preventDefault();
    const taskId = e.dataTransfer.getData('text/plain') || draggedTask?.id;
    setDragOverColumn(null);
    setDraggedTask(null);
    if (taskId) {
      onChangeTaskStatus(project.id, taskId, colStatus);
    }
  };

  return (
    <div className="space-y-5">
      {onBackToProjects && (
        <div>
          <button
            type="button"
            onClick={onBackToProjects}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl px-2 text-xs font-semibold text-[#9A9AAE] hover:text-[#F5F5F7] transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Back to projects</span>
          </button>
        </div>
      )}

      {/* Project Header & Team Members Panel */}
      <div className="slab-panel flex flex-col gap-4 p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex flex-wrap items-center gap-3">
              <span
                className={`h-3 w-3 rounded-sm shrink-0 ${accent.bar}`}
                aria-hidden="true"
              />
              <label htmlFor="board-project-select" className="sr-only">
                Select Project
              </label>
              <select
                id="board-project-select"
                aria-label="Select project"
                value={project.id}
                onChange={(e) => onSelectProject(e.target.value)}
                className="min-h-[44px] rounded-xl border border-white/[0.1] bg-[#0B0B0F] px-3 py-1.5 font-display text-base font-bold text-[#F5F5F7] focus:border-[#FF5B1F] focus:outline-none"
              >
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>

              <span className="font-mono text-xs text-[#9A9AAE] tabular-nums">
                <AnimatedNumber value={progress.percentage} />% (
                {progress.completed}/{progress.total} done)
              </span>
            </div>
            <p className="text-xs text-[#9A9AAE]">{project.description}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {isOwner && (
              <button
                type="button"
                onClick={() => onAddMemberToProject(project)}
                className="btn-raised-secondary min-h-[44px] inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold whitespace-nowrap"
              >
                <UserPlus className="h-3.5 w-3.5 text-[#8AA0FF]" aria-hidden="true" />
                <span>Add member</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => onEditProject(project)}
              className="btn-raised-secondary min-h-[44px] inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold whitespace-nowrap"
            >
              <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Edit project</span>
            </button>
            {isOwner && (
              <button
                type="button"
                onClick={() => onDeleteProject(project)}
                className="btn-motion min-h-[44px] inline-flex items-center gap-1.5 rounded-xl border border-[#FF3B5C]/40 bg-[#FF3B5C]/15 px-3.5 py-2 text-xs font-semibold text-[#FF5D7A] hover:bg-[#FF3B5C]/25 whitespace-nowrap"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Delete</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => onNewTaskInProject(project.id)}
              className="btn-raised-primary min-h-[44px] inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-extrabold whitespace-nowrap"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>New task</span>
            </button>
          </div>
        </div>

        <AnimatedProgressBar
          percentage={progress.percentage}
          gradientClass={accent.gradient}
        />

        {/* Project Members Row */}
        <div className="border-t border-white/[0.08] pt-4">
          <div className="flex items-center justify-between gap-3">
            <h2 className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-[#9A9AAE]">
              <Users className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Members ({projectMembers.length})</span>
            </h2>
          </div>

          <div className="perspective-stage mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2 xl:grid-cols-4">
            {projectMembers.map((member) => {
              const mStats = calculateMemberStats(member.uid, projectTasks, today);
              const memberIsOwner = member.uid === project.ownerId;

              return (
                <TiltSlab
                  key={member.uid}
                  maxTiltDeg={4}
                  className="slab-subcard flex items-center justify-between gap-2.5 rounded-2xl px-3 py-2.5"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Avatar
                      name={member.displayName}
                      src={member.photoURL}
                      size="sm"
                    />
                    <div className="min-w-0">
                      <p className="truncate text-xs font-bold text-[#F5F5F7]">
                        {member.displayName}
                      </p>
                      <p className="truncate text-[11px] text-[#9A9AAE]">
                        {memberIsOwner ? 'Owner' : member.email || 'Member'} ·{' '}
                        {mStats.assigned === 0
                          ? 'No tasks'
                          : `${mStats.completed}/${mStats.assigned} done`}
                      </p>
                    </div>
                  </div>

                  {isOwner && !memberIsOwner && (
                    <button
                      type="button"
                      onClick={() => onRemoveMember(project, member)}
                      aria-label={`Remove ${member.displayName} from ${project.name}`}
                      title="Remove member"
                      className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-[#9A9AAE] hover:bg-[#FF3B5C]/15 hover:text-[#FF5D7A] transition-colors shrink-0"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </TiltSlab>
              );
            })}
          </div>
        </div>
      </div>

      {/* Empty State when project has 0 tasks */}
      {projectTasks.length === 0 ? (
        <div className="slab-panel py-12 px-4 text-center">
          <div className="mx-auto mb-4 w-48 aspect-[4/3] overflow-hidden rounded-2xl border border-white/[0.1] bg-[#0B0B0F] shadow-[0_18px_36px_-14px_rgba(0,0,0,0.85)]">
            <img
              src={emptyTasksImg}
              alt="Empty tasks illustration"
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover"
            />
          </div>
          <h3 className="text-base font-bold text-[#F5F5F7]">
            No tasks in {project.name} yet
          </h3>
          <p className="mt-1 text-xs text-[#9A9AAE] max-w-md mx-auto">
            No tasks yet. Create your first task.
          </p>
          <button
            type="button"
            onClick={() => onNewTaskInProject(project.id)}
            className="btn-raised-primary min-h-[44px] mt-4 inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-extrabold"
          >
            <Plus className="h-4 w-4" />
            New task
          </button>
        </div>
      ) : (
        /* Three Columns: To do (Pending), Doing (In Progress), Done (Completed) */
        <div className="perspective-stage grid grid-cols-1 gap-5 lg:grid-cols-3">
          {COLUMNS.map((col, colIdx) => {
            const columnTasks = projectTasks.filter(
              (t) => t.status === col.status
            );
            const isDropTarget = dragOverColumn === col.status;

            return (
              <section
                key={col.status}
                data-testid={`board-col-${col.status}`}
                onDragOver={(e) => handleDragOver(e, col.status)}
                onDragLeave={() => {
                  if (dragOverColumn === col.status) setDragOverColumn(null);
                }}
                onDrop={(e) => handleDrop(e, col.status)}
                className={`slab-panel flex flex-col min-h-[360px] transition-colors ${
                  isDropTarget
                    ? '!border-[#FF5B1F]/80 ring-2 ring-[#FF5B1F]/30'
                    : ''
                }`}
              >
                <div className="flex items-center justify-between gap-3 border-b border-white/[0.08] px-4 py-3.5">
                  <div className="flex items-center gap-2.5">
                    <span
                      className={`h-2.5 w-2.5 rounded-sm ${col.dotColor}`}
                      aria-hidden="true"
                    />
                    <h2 className="font-display text-sm font-bold text-[#F5F5F7]">
                      {col.title}
                    </h2>
                    <span className="font-mono text-xs text-[#9A9AAE] tabular-nums">
                      <AnimatedNumber value={columnTasks.length} />
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => onNewTaskInProject(project.id, col.status)}
                    aria-label={`Add task to ${col.title}`}
                    className="btn-motion min-h-[38px] min-w-[38px] flex items-center justify-center rounded-xl border border-white/[0.08] bg-[#1C1C26] text-[#F5F5F7] hover:border-white/20"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>

                <div className="flex-1 space-y-3 p-3.5">
                  {columnTasks.length === 0 ? (
                    <div className="flex h-28 items-center justify-center rounded-2xl border border-dashed border-white/[0.12] px-4 text-center">
                      <p className="text-xs text-[#9A9AAE]">
                        {isDropTarget
                          ? `Drop here to move to ${col.title}`
                          : `Nothing in ${col.title.toLowerCase()}`}
                      </p>
                    </div>
                  ) : (
                    columnTasks.map((task, taskIdx) => {
                      const assignee = task.assigneeId
                        ? memberMap.get(task.assigneeId) ??
                          userProfiles.get(task.assigneeId)
                        : undefined;
                      const canDelete =
                        isOwner || task.createdBy === currentUserUid;
                      const overdue = isTaskOverdue(task, today);
                      const urgency = getDeadlineUrgency(task, today, 3);
                      const isDragging = draggedTask?.id === task.id;

                      return (
                        <article
                          key={task.id}
                          draggable
                          onDragStart={(e) =>
                            handleDragStart(e, task.id, project.id)
                          }
                          onDragEnd={() => {
                            setDraggedTask(null);
                            setDragOverColumn(null);
                          }}
                          style={
                            { '--stagger': colIdx + taskIdx } as CSSProperties
                          }
                          data-testid={`board-card-${task.id}`}
                          className={`animate-card-stagger kanban-card rounded-2xl border p-3.5 cursor-grab active:cursor-grabbing ${
                            overdue
                              ? 'border-[#FF3B5C]/70 bg-[#211319] shadow-[0_0_26px_-8px_rgba(255,59,92,0.5)] hover:border-[#FF3B5C]'
                              : 'slab-subcard hover:border-white/20'
                          } ${isDragging ? 'kanban-card-dragging' : ''}`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <GripVertical
                              className="h-3.5 w-3.5 shrink-0 text-[#9A9AAE]"
                              aria-hidden="true"
                            />

                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                onClick={() => onEditTask(task)}
                                aria-label={`Edit task ${task.title}`}
                                className="min-h-[32px] min-w-[32px] flex items-center justify-center rounded-lg text-[#9A9AAE] hover:bg-white/[0.08] hover:text-[#F5F5F7]"
                              >
                                <Pencil className="h-3 w-3" />
                              </button>
                              {canDelete && (
                                <button
                                  type="button"
                                  onClick={() => onDeleteTask(task)}
                                  aria-label={`Delete task ${task.title}`}
                                  className="min-h-[32px] min-w-[32px] flex items-center justify-center rounded-lg text-[#9A9AAE] hover:bg-[#FF3B5C]/15 hover:text-[#FF5D7A]"
                                >
                                  <Trash2 className="h-3 w-3" />
                                </button>
                              )}
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() => onEditTask(task)}
                            className="mt-1.5 block w-full text-left group"
                          >
                            <h3 className="text-sm font-bold text-[#F5F5F7] group-hover:text-[#FF8A3D] transition-colors">
                              {task.title}
                            </h3>
                            {task.description && (
                              <p className="mt-1 text-xs text-[#9A9AAE] line-clamp-2">
                                {task.description}
                              </p>
                            )}
                          </button>

                          <div className="mt-3 flex items-center gap-2">
                            <DeadlineIndicator
                              urgency={urgency}
                              label={formatShortDate(task.deadline)}
                            />
                            {overdue && (
                              <span className="rounded-md bg-[#FF3B5C]/20 px-1.5 py-0.5 text-[11px] font-bold text-[#FF5D7A]">
                                Overdue
                              </span>
                            )}
                          </div>

                          <div className="mt-3 flex items-center justify-between gap-2 border-t border-white/[0.08] pt-2.5">
                            <div className="flex items-center gap-2 min-w-0">
                              {assignee ? (
                                <>
                                  <Avatar
                                    name={assignee.displayName}
                                    src={assignee.photoURL}
                                    size="xs"
                                  />
                                  <span className="truncate text-xs font-medium text-[#F5F5F7]">
                                    {assignee.displayName}
                                  </span>
                                </>
                              ) : (
                                <span className="text-xs text-[#9A9AAE]">
                                  Unassigned
                                </span>
                              )}
                            </div>

                            <select
                              aria-label={`Change status for ${task.title}`}
                              value={task.status}
                              onChange={(e) =>
                                onChangeTaskStatus(
                                  project.id,
                                  task.id,
                                  e.target.value as TaskStatus
                                )
                              }
                              className="min-h-[34px] rounded-lg border border-white/[0.1] bg-[#0B0B0F] px-2 py-1 text-[11px] font-medium text-[#F5F5F7] focus:border-[#FF5B1F] focus:outline-none"
                            >
                              <option value="Pending">To do</option>
                              <option value="In Progress">Doing</option>
                              <option value="Completed">Done</option>
                            </select>
                          </div>
                        </article>
                      );
                    })
                  )}
                </div>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
