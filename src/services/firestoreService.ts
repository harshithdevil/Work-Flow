import {
  arrayRemove,
  arrayUnion,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import {
  db,
  handleFirestoreError,
  isoDateToTimestamp,
  OperationType,
  timestampToISODate,
  timestampToMillis,
} from '../firebase';
import type {
  Project,
  ProjectColor,
  Task,
  TaskStatus,
  UserProfile,
} from '../types/teamflow';
import {
  createSampleProjectPayloads,
  FIELD_LIMITS,
  getDisplayIdentity,
  toLocalISODate,
} from '../utils/taskMetrics';

function generateDocId(prefix: string): string {
  const raw =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().replace(/-/g, '').slice(0, 14)
      : `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
  return `${prefix}_${raw}`;
}

export async function upsertUserProfile(authUser: User): Promise<UserProfile> {
  const path = `users/${authUser.uid}`;
  const ref = doc(db, 'users', authUser.uid);
  const displayName = getDisplayIdentity(
    authUser.displayName,
    authUser.email,
    authUser.phoneNumber
  );
  const rawContact =
    (authUser.email ?? '').trim().toLowerCase() ||
    (authUser.phoneNumber ?? '').trim() ||
    `${authUser.uid.slice(0, 8)}@phone.local`;
  const email = rawContact.slice(0, FIELD_LIMITS.USER_EMAIL_MAX);
  const photoURL = (authUser.photoURL ?? '').trim().slice(0, 500);

  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        uid: authUser.uid,
        displayName,
        email,
        photoURL,
        createdAt: serverTimestamp(),
      });
      return {
        uid: authUser.uid,
        displayName,
        email,
        photoURL,
        createdAt: Date.now(),
      };
    }

    const existing = snap.data();
    const needsUpdate =
      existing.displayName !== displayName ||
      existing.email !== email ||
      existing.photoURL !== photoURL;

    if (needsUpdate) {
      await updateDoc(ref, {
        displayName,
        email,
        photoURL,
      });
    }

    return {
      uid: authUser.uid,
      displayName,
      email,
      photoURL,
      createdAt: timestampToMillis(existing.createdAt),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export function subscribeUserProjects(
  uid: string,
  onData: (projects: Project[]) => void,
  onError: (err: unknown) => void
): Unsubscribe {
  const path = 'projects';
  const q = query(
    collection(db, path),
    where('memberIds', 'array-contains', uid),
    limit(50)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const next: Project[] = snapshot.docs
        .map((d) => {
          const data = d.data();
          return {
            id: d.id,
            name: String(data.name ?? ''),
            description: String(data.description ?? ''),
            color: (data.color as ProjectColor) || 'indigo',
            ownerId: String(data.ownerId ?? ''),
            memberIds: Array.isArray(data.memberIds)
              ? data.memberIds.map(String)
              : [],
            createdAt: timestampToMillis(data.createdAt),
          };
        })
        .sort((a, b) => a.createdAt - b.createdAt);
      onData(next);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped);
      }
    }
  );
}

export function subscribeProjectTasks(
  projectId: string,
  onData: (tasks: Task[]) => void,
  onError: (err: unknown) => void
): Unsubscribe {
  const path = `projects/${projectId}/tasks`;
  const q = query(collection(db, 'projects', projectId, 'tasks'), limit(100));

  return onSnapshot(
    q,
    (snapshot) => {
      const next: Task[] = snapshot.docs
        .map((d) => {
          const data = d.data();
          return {
            id: d.id,
            projectId,
            title: String(data.title ?? ''),
            description: String(data.description ?? ''),
            assigneeId: String(data.assigneeId ?? ''),
            deadline: timestampToISODate(data.deadline),
            status: (data.status as TaskStatus) || 'Pending',
            createdBy: String(data.createdBy ?? ''),
            createdAt: timestampToMillis(data.createdAt),
          };
        })
        .sort((a, b) => a.deadline.localeCompare(b.deadline));
      onData(next);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped);
      }
    }
  );
}

export async function fetchUsersByIds(
  uids: string[]
): Promise<Map<string, UserProfile>> {
  const result = new Map<string, UserProfile>();
  const unique = Array.from(new Set(uids.filter(Boolean)));
  if (unique.length === 0) return result;

  try {
    for (let i = 0; i < unique.length; i += 10) {
      const chunk = unique.slice(i, i + 10);
      const q = query(
        collection(db, 'users'),
        where('uid', 'in', chunk),
        limit(10)
      );
      const snap = await getDocs(q);
      snap.forEach((d) => {
        const data = d.data();
        result.set(d.id, {
          uid: d.id,
          displayName: String(data.displayName ?? ''),
          email: String(data.email ?? ''),
          photoURL: String(data.photoURL ?? ''),
          createdAt: timestampToMillis(data.createdAt),
        });
      });
    }
    return result;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'users');
  }
}

export async function lookupUserByEmail(
  email: string
): Promise<UserProfile | null> {
  const normalized = email.trim().toLowerCase();
  const path = 'users';
  try {
    const q = query(
      collection(db, path),
      where('email', '==', normalized),
      limit(1)
    );
    const snap = await getDocs(q);
    if (snap.empty) return null;
    const d = snap.docs[0];
    const data = d.data();
    return {
      uid: d.id,
      displayName: String(data.displayName ?? ''),
      email: String(data.email ?? ''),
      photoURL: String(data.photoURL ?? ''),
      createdAt: timestampToMillis(data.createdAt),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createProject(
  ownerUid: string,
  data: { name: string; description: string; color: ProjectColor }
): Promise<string> {
  const projectId = generateDocId('proj');
  const path = `projects/${projectId}`;
  try {
    await setDoc(doc(db, 'projects', projectId), {
      name: data.name.trim().slice(0, FIELD_LIMITS.PROJECT_NAME_MAX),
      description: data.description.trim().slice(0, FIELD_LIMITS.PROJECT_DESC_MAX),
      color: data.color,
      ownerId: ownerUid,
      memberIds: [ownerUid],
      createdAt: serverTimestamp(),
    });
    return projectId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateProjectDetails(
  projectId: string,
  data: { name: string; description: string; color: ProjectColor }
): Promise<void> {
  const path = `projects/${projectId}`;
  try {
    await updateDoc(doc(db, 'projects', projectId), {
      name: data.name.trim().slice(0, FIELD_LIMITS.PROJECT_NAME_MAX),
      description: data.description.trim().slice(0, FIELD_LIMITS.PROJECT_DESC_MAX),
      color: data.color,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function addProjectMemberByUid(
  projectId: string,
  memberUid: string
): Promise<void> {
  const path = `projects/${projectId}`;
  try {
    await updateDoc(doc(db, 'projects', projectId), {
      memberIds: arrayUnion(memberUid),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function removeProjectMemberByUid(
  projectId: string,
  memberUid: string,
  projectTasks: Task[]
): Promise<void> {
  const path = `projects/${projectId}`;
  try {
    const affectedTasks = projectTasks.filter((t) => t.assigneeId === memberUid);
    if (affectedTasks.length > 0) {
      const batch = writeBatch(db);
      for (const t of affectedTasks) {
        batch.update(doc(db, 'projects', projectId, 'tasks', t.id), {
          assigneeId: '',
        });
      }
      await batch.commit();
    }
    await updateDoc(doc(db, 'projects', projectId), {
      memberIds: arrayRemove(memberUid),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteProjectAndTasks(projectId: string): Promise<void> {
  const path = `projects/${projectId}`;
  try {
    // Delete child tasks first while parent project exists so getProject() passes in rules
    const taskSnap = await getDocs(
      query(collection(db, 'projects', projectId, 'tasks'), limit(200))
    );
    if (!taskSnap.empty) {
      const batch = writeBatch(db);
      taskSnap.docs.forEach((d) => batch.delete(d.ref));
      await batch.commit();
    }
    await deleteDoc(doc(db, 'projects', projectId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function createTask(
  projectId: string,
  createdByUid: string,
  data: {
    title: string;
    description: string;
    assigneeId: string;
    deadline: string;
    status: TaskStatus;
  }
): Promise<string> {
  const taskId = generateDocId('task');
  const path = `projects/${projectId}/tasks/${taskId}`;
  try {
    await setDoc(doc(db, 'projects', projectId, 'tasks', taskId), {
      title: data.title.trim().slice(0, FIELD_LIMITS.TASK_TITLE_MAX),
      description: data.description.trim().slice(0, FIELD_LIMITS.TASK_DESC_MAX),
      assigneeId: data.assigneeId,
      deadline: isoDateToTimestamp(data.deadline),
      status: data.status,
      createdBy: createdByUid,
      createdAt: serverTimestamp(),
    });
    return taskId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateTask(
  projectId: string,
  taskId: string,
  data: {
    title: string;
    description: string;
    assigneeId: string;
    deadline: string;
    status: TaskStatus;
  }
): Promise<void> {
  const path = `projects/${projectId}/tasks/${taskId}`;
  try {
    await updateDoc(doc(db, 'projects', projectId, 'tasks', taskId), {
      title: data.title.trim().slice(0, FIELD_LIMITS.TASK_TITLE_MAX),
      description: data.description.trim().slice(0, FIELD_LIMITS.TASK_DESC_MAX),
      assigneeId: data.assigneeId,
      deadline: isoDateToTimestamp(data.deadline),
      status: data.status,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateTaskStatus(
  projectId: string,
  taskId: string,
  status: TaskStatus
): Promise<void> {
  const path = `projects/${projectId}/tasks/${taskId}`;
  try {
    await updateDoc(doc(db, 'projects', projectId, 'tasks', taskId), {
      status,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteTask(
  projectId: string,
  taskId: string
): Promise<void> {
  const path = `projects/${projectId}/tasks/${taskId}`;
  try {
    await deleteDoc(doc(db, 'projects', projectId, 'tasks', taskId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function createSampleProjectForUser(uid: string): Promise<string> {
  const sample = createSampleProjectPayloads(toLocalISODate());
  const projectId = generateDocId('proj');
  const projectRef = doc(db, 'projects', projectId);

  try {
    // Commit parent project first so subcollection security rule get() finds it
    await setDoc(projectRef, {
      name: sample.name,
      description: sample.description,
      color: 'indigo',
      ownerId: uid,
      memberIds: [uid],
      createdAt: serverTimestamp(),
    });

    const batch = writeBatch(db);
    for (const item of sample.tasks) {
      const taskId = generateDocId('task');
      batch.set(doc(db, 'projects', projectId, 'tasks', taskId), {
        title: item.title,
        description: item.description,
        assigneeId: uid,
        deadline: isoDateToTimestamp(item.deadline),
        status: item.status,
        createdBy: uid,
        createdAt: serverTimestamp(),
      });
    }
    await batch.commit();
    return projectId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `projects/${projectId}`);
  }
}
