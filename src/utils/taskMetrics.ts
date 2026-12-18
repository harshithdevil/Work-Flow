import type { Project, Task, TaskStatus, UserProfile } from '../types/teamflow';

export type DeadlineUrgency =
  | 'completed'
  | 'overdue'
  | 'due-today'
  | 'due-soon'
  | 'on-track';

export interface ProjectProgress {
  total: number;
  completed: number;
  inProgress: number;
  pending: number;
  overdue: number;
  remaining: number;
  percentage: number;
}

export interface DashboardStats {
  totalProjects: number;
  totalTasks: number;
  pendingTasks: number;
  inProgressTasks: number;
  completedTasks: number;
  overdueTasks: number;
  overallProgressPercentage: number;
}

export interface MemberStats {
  assigned: number;
  completed: number;
  inProgress: number;
  pending: number;
  overdue: number;
}

export interface ValidationErrors {
  [field: string]: string;
}

export const FIELD_LIMITS = {
  USER_NAME_MAX: 80,
  USER_EMAIL_MAX: 160,
  PROJECT_NAME_MAX: 80,
  PROJECT_DESC_MAX: 500,
  PROJECT_MEMBERS_MAX: 25,
  TASK_TITLE_MAX: 120,
  TASK_DESC_MAX: 1000,
  DOC_ID_PATTERN: /^[a-zA-Z0-9_-]+$/,
} as const;

export function getDisplayIdentity(
  displayName: string | null | undefined,
  email: string | null | undefined,
  phoneNumber?: string | null
): string {
  const trimmedName = (displayName ?? '').trim();
  if (trimmedName) return trimmedName.slice(0, FIELD_LIMITS.USER_NAME_MAX);
  const trimmedEmail = (email ?? '').trim();
  if (trimmedEmail.includes('@')) {
    return trimmedEmail.split('@')[0].slice(0, FIELD_LIMITS.USER_NAME_MAX) || 'User';
  }
  if (trimmedEmail) {
    return trimmedEmail.slice(0, FIELD_LIMITS.USER_NAME_MAX);
  }
  const trimmedPhone = (phoneNumber ?? '').trim();
  if (trimmedPhone) {
    return trimmedPhone.slice(0, FIELD_LIMITS.USER_NAME_MAX);
  }
  return 'User';
}

export function getTimeBasedGreeting(
  displayName: string | null | undefined,
  email: string | null | undefined,
  now: Date = new Date(),
  phoneNumber?: string | null
): string {
  const hour = now.getHours();
  const partOfDay =
    hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
  const name = getDisplayIdentity(displayName, email, phoneNumber);
  return `${partOfDay}, ${name}`;
}

export function toLocalISODate(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function addDaysToISODate(isoDate: string, days: number): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + days));
  const year = dt.getUTCFullYear();
  const month = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const day = String(dt.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function diffDaysISO(fromISO: string, toISO: string): number {
  const [y1, m1, d1] = fromISO.split('-').map(Number);
  const [y2, m2, d2] = toISO.split('-').map(Number);
  const utc1 = Date.UTC(y1, m1 - 1, d1);
  const utc2 = Date.UTC(y2, m2 - 1, d2);
  return Math.round((utc2 - utc1) / (1000 * 60 * 60 * 24));
}

export function formatShortDate(isoDate: string): string {
  if (!isoDate) return '—';
  const [y, m, d] = isoDate.split('-').map(Number);
  if (!y || !m || !d) return isoDate;
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  });
}

export function formatRelativeDeadline(
  deadline: string,
  status: TaskStatus,
  referenceDate: string = toLocalISODate()
): string {
  if (status === 'Completed') return 'Done';
  if (!deadline) return 'No deadline';
  const delta = diffDaysISO(referenceDate, deadline);
  if (delta < -1) return `${Math.abs(delta)}d overdue`;
  if (delta === -1) return '1d overdue';
  if (delta === 0) return 'Due today';
  if (delta === 1) return 'Due tomorrow';
  return `In ${delta}d`;
}

/**
 * Derived rule: Overdue = deadline < today AND status != "Completed"
 */
export function isTaskOverdue(
  task: Pick<Task, 'deadline' | 'status'>,
  referenceDate: string = toLocalISODate()
): boolean {
  if (task.status === 'Completed' || !task.deadline) return false;
  return task.deadline < referenceDate;
}

export function isTaskDueSoon(
  task: Pick<Task, 'deadline' | 'status'>,
  referenceDate: string = toLocalISODate(),
  warningDays: number = 3
): boolean {
  if (task.status === 'Completed' || !task.deadline) return false;
  const delta = diffDaysISO(referenceDate, task.deadline);
  return delta >= 0 && delta <= warningDays;
}

export function getDeadlineUrgency(
  task: Pick<Task, 'deadline' | 'status'>,
  referenceDate: string = toLocalISODate(),
  warningDays: number = 3
): DeadlineUrgency {
  if (task.status === 'Completed') return 'completed';
  if (!task.deadline) return 'on-track';
  const delta = diffDaysISO(referenceDate, task.deadline);
  if (delta < 0) return 'overdue';
  if (delta === 0) return 'due-today';
  if (delta <= warningDays) return 'due-soon';
  return 'on-track';
}

export function getProjectMembers(
  project: Pick<Project, 'memberIds'> | undefined | null,
  userProfiles: Map<string, UserProfile>
): UserProfile[] {
  if (!project) return [];
  return project.memberIds.map((uid) => {
    const existing = userProfiles.get(uid);
    if (existing) return existing;
    return {
      uid,
      displayName: `Member ${uid.slice(0, 6)}`,
      email: '',
      photoURL: '',
      createdAt: 0,
    };
  });
}

/**
 * Derived rule: Project progress % = completed tasks / total tasks in that project
 */
export function calculateProjectProgress(
  projectId: string,
  tasks: Task[],
  referenceDate: string = toLocalISODate()
): ProjectProgress {
  const projectTasks = tasks.filter((t) => t.projectId === projectId);
  const total = projectTasks.length;
  const completed = projectTasks.filter((t) => t.status === 'Completed').length;
  const inProgress = projectTasks.filter((t) => t.status === 'In Progress').length;
  const pending = projectTasks.filter((t) => t.status === 'Pending').length;
  const overdue = projectTasks.filter((t) => isTaskOverdue(t, referenceDate)).length;
  const remaining = total - completed;
  const percentage = total === 0 ? 0 : Math.round((completed / total) * 100);

  return {
    total,
    completed,
    inProgress,
    pending,
    overdue,
    remaining,
    percentage,
  };
}

/**
 * Derived rule: Dashboard counts and overall progress % computed on every render from real state.
 */
export function calculateDashboardStats(
  projects: Project[],
  tasks: Task[],
  referenceDate: string = toLocalISODate()
): DashboardStats {
  const totalProjects = projects.length;
  const totalTasks = tasks.length;
  const pendingTasks = tasks.filter((t) => t.status === 'Pending').length;
  const inProgressTasks = tasks.filter((t) => t.status === 'In Progress').length;
  const completedTasks = tasks.filter((t) => t.status === 'Completed').length;
  const overdueTasks = tasks.filter((t) => isTaskOverdue(t, referenceDate)).length;
  const overallProgressPercentage =
    totalTasks === 0 ? 0 : Math.round((completedTasks / totalTasks) * 100);

  return {
    totalProjects,
    totalTasks,
    pendingTasks,
    inProgressTasks,
    completedTasks,
    overdueTasks,
    overallProgressPercentage,
  };
}

export function calculateMemberStats(
  uid: string,
  tasks: Task[],
  referenceDate: string = toLocalISODate()
): MemberStats {
  const memberTasks = tasks.filter((t) => t.assigneeId === uid);
  const assigned = memberTasks.length;
  const completed = memberTasks.filter((t) => t.status === 'Completed').length;
  const inProgress = memberTasks.filter((t) => t.status === 'In Progress').length;
  const pending = memberTasks.filter((t) => t.status === 'Pending').length;
  const overdue = memberTasks.filter((t) => isTaskOverdue(t, referenceDate)).length;

  return {
    assigned,
    completed,
    inProgress,
    pending,
    overdue,
  };
}

export function validateProjectInput(input: {
  name: string;
  description: string;
}): ValidationErrors {
  const errors: ValidationErrors = {};
  const trimmedName = input.name.trim();
  const trimmedDesc = input.description.trim();
  if (!trimmedName) {
    errors.name = 'Project name is required.';
  } else if (trimmedName.length > FIELD_LIMITS.PROJECT_NAME_MAX) {
    errors.name = `Project name must be ${FIELD_LIMITS.PROJECT_NAME_MAX} characters or fewer.`;
  }
  if (!trimmedDesc) {
    errors.description = 'Project description is required.';
  } else if (trimmedDesc.length > FIELD_LIMITS.PROJECT_DESC_MAX) {
    errors.description = `Project description must be ${FIELD_LIMITS.PROJECT_DESC_MAX} characters or fewer.`;
  }
  return errors;
}

export function validateEmailInput(email: string): ValidationErrors {
  const errors: ValidationErrors = {};
  const trimmed = email.trim().toLowerCase();
  if (!trimmed) {
    errors.email = 'Member email address is required.';
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
    errors.email = 'Enter a valid email address.';
  } else if (trimmed.length > FIELD_LIMITS.USER_EMAIL_MAX) {
    errors.email = `Email must be ${FIELD_LIMITS.USER_EMAIL_MAX} characters or fewer.`;
  }
  return errors;
}

export function isPastDeadline(
  deadline: string,
  referenceDate: string = toLocalISODate()
): boolean {
  return Boolean(deadline) && deadline < referenceDate;
}

export function validateTaskInput(
  input: {
    title: string;
    description?: string;
    projectId: string;
    assigneeId: string;
    deadline: string;
    isCreate: boolean;
    pastDeadlineConfirmed?: boolean;
  },
  projectMemberIds: string[],
  referenceDate: string = toLocalISODate()
): ValidationErrors {
  const errors: ValidationErrors = {};
  const trimmedTitle = input.title.trim();
  if (!trimmedTitle) {
    errors.title = 'Task title is required.';
  } else if (trimmedTitle.length > FIELD_LIMITS.TASK_TITLE_MAX) {
    errors.title = `Task title must be ${FIELD_LIMITS.TASK_TITLE_MAX} characters or fewer.`;
  }
  if ((input.description ?? '').trim().length > FIELD_LIMITS.TASK_DESC_MAX) {
    errors.description = `Description must be ${FIELD_LIMITS.TASK_DESC_MAX} characters or fewer.`;
  }
  if (!input.projectId) {
    errors.projectId = 'Select a project for this task.';
  }
  if (!input.assigneeId) {
    errors.assigneeId =
      projectMemberIds.length === 0
        ? 'Add a member to this project first before assigning tasks.'
        : 'Select an assignee from this project.';
  } else if (!projectMemberIds.includes(input.assigneeId)) {
    errors.assigneeId = 'Assignee must be a member of the selected project.';
  }
  if (!input.deadline) {
    errors.deadline = 'Deadline date is required.';
  } else if (
    input.isCreate &&
    isPastDeadline(input.deadline, referenceDate) &&
    !input.pastDeadlineConfirmed
  ) {
    errors.deadline =
      'Deadline is in the past. Acknowledge the overdue warning below or pick today or a future date.';
  }
  return errors;
}

export interface SampleTaskTemplate {
  title: string;
  description: string;
  deadline: string;
  status: TaskStatus;
}

export function createSampleProjectPayloads(
  referenceDate: string = toLocalISODate()
): {
  name: string;
  description: string;
  tasks: SampleTaskTemplate[];
} {
  return {
    name: 'Team Launch Plan',
    description:
      'Example team project with relative due dates so you can try checking off tasks and tracking progress.',
    tasks: [
      {
        title: 'Review API rate limits',
        description: 'Check retry headers across shared routes.',
        deadline: addDaysToISODate(referenceDate, -2),
        status: 'In Progress',
      },
      {
        title: 'Speed up build cache',
        description: 'Keep pull request checks fast for the team.',
        deadline: addDaysToISODate(referenceDate, 0),
        status: 'Pending',
      },
      {
        title: 'Write welcome guide copy',
        description: 'Keep first-time setup clear for new teammates.',
        deadline: addDaysToISODate(referenceDate, 1),
        status: 'In Progress',
      },
      {
        title: 'Check mobile button spacing',
        description: 'Verify bottom tabs and rows fit narrow screens cleanly.',
        deadline: addDaysToISODate(referenceDate, 3),
        status: 'Pending',
      },
      {
        title: 'Share release checklist',
        description: 'Confirm sign-in domains and security checks before launch.',
        deadline: addDaysToISODate(referenceDate, 5),
        status: 'Pending',
      },
      {
        title: 'Set up code checks',
        description: 'Run type checks cleanly before merging.',
        deadline: addDaysToISODate(referenceDate, -1),
        status: 'Completed',
      },
    ],
  };
}
