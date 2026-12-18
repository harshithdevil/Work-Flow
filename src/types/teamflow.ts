export type TaskStatus = 'Pending' | 'In Progress' | 'Completed';

export type ProjectColor =
  | 'indigo'
  | 'cyan'
  | 'emerald'
  | 'amber'
  | 'sky'
  | 'violet';

export type NavView = 'home' | 'projects' | 'profile';

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  photoURL: string;
  createdAt: number;
}

export interface Project {
  id: string;
  name: string;
  description: string;
  color: ProjectColor;
  ownerId: string;
  memberIds: string[];
  createdAt: number;
}

export interface Task {
  id: string;
  projectId: string;
  title: string;
  description: string;
  assigneeId: string;
  deadline: string; // YYYY-MM-DD in local calendar
  status: TaskStatus;
  createdBy: string;
  createdAt: number;
}

export interface ToastMessage {
  id: string;
  tone: 'error' | 'warning' | 'info' | 'success';
  title: string;
  detail?: string;
}
