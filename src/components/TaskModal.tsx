import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { AlertTriangle, X } from 'lucide-react';
import type { Project, Task, TaskStatus, UserProfile } from '../types/teamflow';
import {
  addDaysToISODate,
  getProjectMembers,
  isPastDeadline,
  toLocalISODate,
  validateTaskInput,
  type ValidationErrors,
} from '../utils/taskMetrics';

interface TaskModalProps {
  open: boolean;
  editingTask: Task | null;
  projects: Project[];
  userProfiles: Map<string, UserProfile>;
  defaultProjectId?: string;
  defaultAssigneeId?: string;
  defaultStatus?: TaskStatus;
  busy?: boolean;
  onSave: (data: {
    title: string;
    description: string;
    projectId: string;
    assigneeId: string;
    deadline: string;
    status: TaskStatus;
  }) => Promise<void> | void;
  onClose: () => void;
}

export function TaskModal({
  open,
  editingTask,
  projects,
  userProfiles,
  defaultProjectId,
  defaultAssigneeId,
  defaultStatus = 'Pending',
  busy = false,
  onSave,
  onClose,
}: TaskModalProps) {
  const today = toLocalISODate();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [projectId, setProjectId] = useState('');
  const [assigneeId, setAssigneeId] = useState('');
  const [deadline, setDeadline] = useState(addDaysToISODate(today, 3));
  const [status, setStatus] = useState<TaskStatus>('Pending');
  const [pastDeadlineConfirmed, setPastDeadlineConfirmed] = useState(false);
  const [errors, setErrors] = useState<ValidationErrors>({});

  const selectedProject = useMemo(
    () => projects.find((p) => p.id === projectId) ?? null,
    [projects, projectId]
  );

  // Strictly populate assignees ONLY from the selected project's members
  const scopedMembers = useMemo(
    () => getProjectMembers(selectedProject, userProfiles),
    [selectedProject, userProfiles]
  );

  useEffect(() => {
    if (!open) return;
    if (editingTask) {
      setTitle(editingTask.title);
      setDescription(editingTask.description);
      setProjectId(editingTask.projectId);
      setAssigneeId(editingTask.assigneeId);
      setDeadline(editingTask.deadline || addDaysToISODate(today, 3));
      setStatus(editingTask.status);
      setPastDeadlineConfirmed(true);
    } else {
      const initialProjectId = defaultProjectId || projects[0]?.id || '';
      const initialProject = projects.find((p) => p.id === initialProjectId);
      const initialMemberIds = initialProject?.memberIds ?? [];
      const validDefaultAssignee =
        defaultAssigneeId && initialMemberIds.includes(defaultAssigneeId)
          ? defaultAssigneeId
          : initialMemberIds[0] || '';

      setTitle('');
      setDescription('');
      setProjectId(initialProjectId);
      setAssigneeId(validDefaultAssignee);
      setDeadline(addDaysToISODate(today, 3));
      setStatus(defaultStatus);
      setPastDeadlineConfirmed(false);
    }
    setErrors({});
  }, [
    open,
    editingTask,
    defaultProjectId,
    defaultAssigneeId,
    defaultStatus,
    projects,
    today,
  ]);

  if (!open) return null;

  const isCreate = !editingTask;
  const showPastWarning = isCreate && isPastDeadline(deadline, today);

  const handleProjectChange = (nextProjectId: string) => {
    setProjectId(nextProjectId);
    const nextProj = projects.find((p) => p.id === nextProjectId);
    const nextMemberIds = nextProj?.memberIds ?? [];
    if (!nextMemberIds.includes(assigneeId)) {
      setAssigneeId(nextMemberIds[0] || '');
    }
    setErrors((prev) => ({
      ...prev,
      projectId: '',
      assigneeId: '',
    }));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const projectMemberIds = selectedProject?.memberIds ?? [];
    const validation = validateTaskInput(
      {
        title,
        description,
        projectId,
        assigneeId,
        deadline,
        isCreate,
        pastDeadlineConfirmed,
      },
      projectMemberIds,
      today
    );
    if (Object.keys(validation).length > 0) {
      setErrors(validation);
      return;
    }
    await onSave({
      title: title.trim(),
      description: description.trim(),
      projectId,
      assigneeId,
      deadline,
      status,
    });
  };

  return (
    <div
      className="animate-modal-backdrop fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="task-modal-title"
    >
      <div className="animate-modal-panel slab-panel w-full max-w-lg p-6 max-h-[92vh] overflow-y-auto">
        <div className="flex items-center justify-between gap-4 border-b border-white/[0.08] pb-4">
          <h2 id="task-modal-title" className="text-lg font-bold text-[#F5F5F7]">
            {editingTask ? 'Edit Task' : 'Create Task'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            aria-label="Close task dialog"
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-[#9A9AAE] hover:bg-white/10 hover:text-[#F5F5F7] transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4" noValidate>
          <div>
            <label
              htmlFor="task-title-input"
              className="block text-xs font-semibold text-[#9A9AAE]"
            >
              Task Title *
            </label>
            <input
              id="task-title-input"
              type="text"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (errors.title) setErrors({ ...errors, title: '' });
              }}
              placeholder="e.g., Wire shuttle arrival feed"
              className="mt-1.5 min-h-[46px] w-full rounded-xl border border-white/12 bg-[#0B0B0F] px-3.5 py-2.5 text-sm text-[#F5F5F7] placeholder:text-[#9A9AAE]/60 focus:border-[#FF5B1F] focus:outline-none"
            />
            {errors.title && (
              <p className="mt-1 text-xs text-[#FF5D7A]">{errors.title}</p>
            )}
          </div>

          <div>
            <label
              htmlFor="task-desc-input"
              className="block text-xs font-semibold text-[#9A9AAE]"
            >
              Description
            </label>
            <textarea
              id="task-desc-input"
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Add helpful notes..."
              className="mt-1.5 w-full rounded-xl border border-white/12 bg-[#0B0B0F] px-3.5 py-2.5 text-sm text-[#F5F5F7] placeholder:text-[#9A9AAE]/60 focus:border-[#FF5B1F] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="task-project-select"
                className="block text-xs font-semibold text-[#9A9AAE]"
              >
                Project *
              </label>
              <select
                id="task-project-select"
                value={projectId}
                disabled={Boolean(editingTask)}
                onChange={(e) => handleProjectChange(e.target.value)}
                className="mt-1.5 min-h-[46px] w-full rounded-xl border border-white/12 bg-[#0B0B0F] px-3 py-2.5 text-sm text-[#F5F5F7] focus:border-[#FF5B1F] focus:outline-none disabled:opacity-65"
              >
                <option value="">Select project</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
              {errors.projectId && (
                <p className="mt-1 text-xs text-[#FF5D7A]">{errors.projectId}</p>
              )}
            </div>

            <div>
              <label
                htmlFor="task-assignee-select"
                className="block text-xs font-semibold text-[#9A9AAE]"
              >
                Assignee (Project Members) *
              </label>
              <select
                id="task-assignee-select"
                value={assigneeId}
                onChange={(e) => {
                  setAssigneeId(e.target.value);
                  if (errors.assigneeId) setErrors({ ...errors, assigneeId: '' });
                }}
                disabled={scopedMembers.length === 0}
                className="mt-1.5 min-h-[46px] w-full rounded-xl border border-white/12 bg-[#0B0B0F] px-3 py-2.5 text-sm text-[#F5F5F7] focus:border-[#FF5B1F] focus:outline-none disabled:opacity-60"
              >
                {scopedMembers.length === 0 ? (
                  <option value="">No members in this project</option>
                ) : (
                  <>
                    <option value="">Select member</option>
                    {scopedMembers.map((m) => (
                      <option key={m.uid} value={m.uid}>
                        {m.displayName}
                        {m.email ? ` (${m.email})` : ''}
                      </option>
                    ))}
                  </>
                )}
              </select>
              {errors.assigneeId && (
                <p className="mt-1 text-xs text-[#FF5D7A]">{errors.assigneeId}</p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="task-deadline-input"
                className="block text-xs font-semibold text-[#9A9AAE]"
              >
                Deadline *
              </label>
              <input
                id="task-deadline-input"
                type="date"
                value={deadline}
                onChange={(e) => {
                  setDeadline(e.target.value);
                  setPastDeadlineConfirmed(false);
                  if (errors.deadline) setErrors({ ...errors, deadline: '' });
                }}
                className="mt-1.5 min-h-[46px] w-full rounded-xl border border-white/12 bg-[#0B0B0F] px-3 py-2.5 text-sm text-[#F5F5F7] font-mono tabular-nums focus:border-[#FF5B1F] focus:outline-none"
              />
              {errors.deadline && (
                <p className="mt-1 text-xs text-[#FF5D7A]">{errors.deadline}</p>
              )}
            </div>

            <div>
              <label
                htmlFor="task-status-select"
                className="block text-xs font-semibold text-[#9A9AAE]"
              >
                Status
              </label>
              <select
                id="task-status-select"
                value={status}
                onChange={(e) => setStatus(e.target.value as TaskStatus)}
                className="mt-1.5 min-h-[46px] w-full rounded-xl border border-white/12 bg-[#0B0B0F] px-3 py-2.5 text-sm text-[#F5F5F7] focus:border-[#FF5B1F] focus:outline-none"
              >
                <option value="Pending">To do</option>
                <option value="In Progress">Doing</option>
                <option value="Completed">Done</option>
              </select>
            </div>
          </div>

          {showPastWarning && (
            <div className="rounded-xl border border-[#FFC53D]/40 bg-[#FFC53D]/10 p-3 space-y-2">
              <div className="flex items-start gap-2 text-xs text-[#FFC53D]">
                <AlertTriangle
                  className="h-4 w-4 text-[#FFC53D] shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <span>
                  This deadline is before today ({today}). Creating it will flag
                  the task as Overdue immediately.
                </span>
              </div>
              <label className="flex min-h-[36px] items-center gap-2 text-xs text-[#F5F5F7] cursor-pointer">
                <input
                  type="checkbox"
                  checked={pastDeadlineConfirmed}
                  onChange={(e) => {
                    setPastDeadlineConfirmed(e.target.checked);
                    if (errors.deadline) setErrors({ ...errors, deadline: '' });
                  }}
                  className="h-4 w-4 rounded border-[#FFC53D]/50 bg-[#0B0B0F] text-[#FF5B1F] focus:ring-[#FF5B1F]"
                />
                <span>Create anyway and flag as overdue</span>
              </label>
            </div>
          )}

          <div className="flex items-center justify-end gap-3 border-t border-white/[0.08] pt-4">
            <button
              type="button"
              onClick={onClose}
              disabled={busy}
              className="btn-raised-secondary min-h-[44px] rounded-xl px-4 py-2 text-sm font-semibold whitespace-nowrap shrink-0"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={busy}
              className="btn-raised-primary min-h-[44px] rounded-xl px-4 py-2 text-sm font-extrabold whitespace-nowrap shrink-0 disabled:opacity-60"
            >
              {busy
                ? 'Saving...'
                : editingTask
                ? 'Save Changes'
                : 'Create Task'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
