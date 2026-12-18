import { useCallback, useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion, MotionConfig } from 'framer-motion';
import {
  getRedirectResult,
  onAuthStateChanged,
  signOut,
  type User,
} from 'firebase/auth';
import { ConfirmModal } from './components/ConfirmModal';
import { MemberModal } from './components/MemberModal';
import { MobileBottomNav } from './components/MobileBottomNav';
import { StudioBackdrop, ToastStack } from './components/MotionPrimitives';
import { ProjectModal } from './components/ProjectModal';
import { Sidebar } from './components/Sidebar';
import { TaskModal } from './components/TaskModal';
import { TopBar } from './components/TopBar';
import { PAGE_TRANSITION } from './config/motion';
import {
  auth,
  formatAuthError,
  isOfflineError,
  isPermissionDeniedError,
  testConnection,
} from './firebase';
import {
  addProjectMemberByUid,
  createProject,
  createSampleProjectForUser,
  createTask,
  deleteProjectAndTasks,
  deleteTask,
  fetchUsersByIds,
  lookupUserByEmail,
  removeProjectMemberByUid,
  subscribeProjectTasks,
  subscribeUserProjects,
  updateProjectDetails,
  updateTask,
  updateTaskStatus,
  upsertUserProfile,
} from './services/firestoreService';
import type {
  NavView,
  Project,
  ProjectColor,
  Task,
  TaskStatus,
  ToastMessage,
  UserProfile,
} from './types/teamflow';
import { getDisplayIdentity } from './utils/taskMetrics';
import { AuthView } from './views/AuthView';
import { DashboardView } from './views/DashboardView';
import { ProjectBoardView } from './views/ProjectBoardView';
import { ProjectsView } from './views/ProjectsView';
import { SettingsView } from './views/SettingsView';

type PendingConfirm =
  | { kind: 'task'; task: Task }
  | { kind: 'project'; project: Project }
  | { kind: 'member'; project: Project; member: UserProfile }
  | null;

function LoadingSkeletonShell() {
  return (
    <div className="relative min-h-screen flex">
      <div className="hidden lg:block lg:w-64 lg:shrink-0 lg:p-4 lg:pr-0">
        <div className="slab-panel h-full p-4 space-y-4 animate-pulse">
          <div className="h-9 w-36 rounded-xl bg-[#1C1C26]" />
          <div className="space-y-2 pt-2">
            <div className="h-11 rounded-xl bg-[#1C1C26]" />
            <div className="h-11 rounded-xl bg-white/[0.04]" />
            <div className="h-11 rounded-xl bg-white/[0.04]" />
          </div>
        </div>
      </div>

      <div className="flex-1 p-4 sm:p-6 lg:p-8 space-y-6 max-w-3xl mx-auto w-full animate-pulse">
        <div className="slab-panel h-14 w-full" />
        <div className="slab-panel h-32 w-full" />
        <div className="grid grid-cols-3 gap-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="slab-subcard h-12 rounded-2xl" />
          ))}
        </div>
        <div className="slab-panel h-64 w-full" />
      </div>
    </div>
  );
}

export default function App() {
  const [authReady, setAuthReady] = useState(false);
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [authRedirectError, setAuthRedirectError] = useState('');

  const [projects, setProjects] = useState<Project[]>([]);
  const [projectsLoading, setProjectsLoading] = useState(false);
  const [tasksByProject, setTasksByProject] = useState<Record<string, Task[]>>(
    {}
  );
  const [userProfiles, setUserProfiles] = useState<Map<string, UserProfile>>(
    () => new Map()
  );

  const [activeView, setActiveView] = useState<NavView>('home');
  const [boardOpen, setBoardOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [selectedProjectId, setSelectedProjectId] = useState<string>('');

  // Modals & action busy flags
  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [taskDefaults, setTaskDefaults] = useState<{
    projectId?: string;
    assigneeId?: string;
    status?: TaskStatus;
  }>({});
  const [taskSaving, setTaskSaving] = useState(false);

  const [projectModalOpen, setProjectModalOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<Project | null>(null);
  const [projectSaving, setProjectSaving] = useState(false);

  const [memberModalProject, setMemberModalProject] = useState<Project | null>(
    null
  );
  const [pendingConfirm, setPendingConfirm] = useState<PendingConfirm>(null);
  const [confirmBusy, setConfirmBusy] = useState(false);
  const [creatingSample, setCreatingSample] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const pushToast = useCallback((toast: Omit<ToastMessage, 'id'>) => {
    const id = `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-3), { ...toast, id }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 6000);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const surfaceFirestoreError = useCallback(
    (error: unknown, fallbackTitle: string) => {
      if (isOfflineError(error)) {
        pushToast({
          tone: 'warning',
          title: 'You appear to be offline',
          detail: 'Changes will sync when your connection returns.',
        });
      } else if (isPermissionDeniedError(error)) {
        pushToast({
          tone: 'error',
          title: 'Permission denied',
          detail: 'Only authorized project members can make this change.',
        });
      } else {
        pushToast({
          tone: 'error',
          title: fallbackTitle,
          detail: error instanceof Error ? error.message : 'Please try again.',
        });
      }
    },
    [pushToast]
  );

  // Startup connection validation & redirect auth result
  useEffect(() => {
    testConnection().then((res) => {
      if (res.offline) {
        pushToast({
          tone: 'warning',
          title: 'Offline mode',
          detail: 'Could not reach the database. Check your network connection.',
        });
      }
    });

    getRedirectResult(auth).catch((err) => {
      setAuthRedirectError(formatAuthError(err));
    });
  }, [pushToast]);

  // Auth listener (persistence + user profile sync)
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setAuthUser(user);
      setAuthReady(true);
      if (user) {
        setAuthRedirectError('');
        try {
          const profile = await upsertUserProfile(user);
          setUserProfiles((prev) => {
            const next = new Map(prev);
            next.set(profile.uid, profile);
            return next;
          });
        } catch (err) {
          surfaceFirestoreError(err, 'Failed to sync profile');
        }
      } else {
        setProjects([]);
        setTasksByProject({});
        setSelectedProjectId('');
        setBoardOpen(false);
      }
    });
    return unsub;
  }, [surfaceFirestoreError]);

  const uid = authUser?.uid ?? '';

  // Real-time projects listener scoped to projects where memberIds contains current uid
  useEffect(() => {
    if (!authReady || !uid) return;
    setProjectsLoading(true);
    const unsub = subscribeUserProjects(
      uid,
      (nextProjects) => {
        setProjects(nextProjects);
        setProjectsLoading(false);
        setSelectedProjectId((prev) =>
          nextProjects.some((p) => p.id === prev)
            ? prev
            : nextProjects[0]?.id ?? ''
        );
      },
      (err) => {
        setProjectsLoading(false);
        surfaceFirestoreError(err, 'Unable to load projects');
      }
    );
    return unsub;
  }, [authReady, uid, surfaceFirestoreError]);

  const projectIdsKey = useMemo(
    () => projects.map((p) => p.id).join(','),
    [projects]
  );

  // Real-time tasks listeners per project
  useEffect(() => {
    if (!authReady || !uid || projects.length === 0) {
      setTasksByProject({});
      return;
    }

    const activeIds = new Set(projects.map((p) => p.id));
    setTasksByProject((prev) => {
      const cleaned: Record<string, Task[]> = {};
      for (const id of Object.keys(prev)) {
        if (activeIds.has(id)) cleaned[id] = prev[id];
      }
      return cleaned;
    });

    const unsubs = projects.map((project) =>
      subscribeProjectTasks(
        project.id,
        (projectTasks) => {
          setTasksByProject((prev) => ({
            ...prev,
            [project.id]: projectTasks,
          }));
        },
        (err) => {
          surfaceFirestoreError(err, `Unable to sync tasks for ${project.name}`);
        }
      )
    );

    return () => {
      unsubs.forEach((u) => u());
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authReady, uid, projectIdsKey, surfaceFirestoreError]);

  // Fetch user profiles for all members referenced across projects
  const memberIdsKey = useMemo(() => {
    const all = new Set<string>();
    if (uid) all.add(uid);
    for (const p of projects) {
      p.memberIds.forEach((m) => all.add(m));
    }
    return Array.from(all).sort().join(',');
  }, [projects, uid]);

  useEffect(() => {
    if (!authReady || !uid || !memberIdsKey) return;
    const ids = memberIdsKey.split(',').filter(Boolean);
    fetchUsersByIds(ids)
      .then((fetched) => {
        setUserProfiles((prev) => {
          const next = new Map(prev);
          fetched.forEach((profile, key) => next.set(key, profile));
          return next;
        });
      })
      .catch((err) => {
        surfaceFirestoreError(err, 'Unable to load team member profiles');
      });
  }, [authReady, uid, memberIdsKey, surfaceFirestoreError]);

  const allTasks = useMemo(
    () => Object.values(tasksByProject).flat(),
    [tasksByProject]
  );

  const currentUserProfile: UserProfile = useMemo(() => {
    if (uid && userProfiles.has(uid)) {
      return userProfiles.get(uid)!;
    }
    return {
      uid,
      displayName: getDisplayIdentity(
        authUser?.displayName,
        authUser?.email,
        authUser?.phoneNumber
      ),
      email: authUser?.email || authUser?.phoneNumber || '',
      photoURL: authUser?.photoURL ?? '',
      createdAt: Date.now(),
    };
  }, [uid, userProfiles, authUser]);

  const myTasksCount = useMemo(() => {
    if (!uid) return 0;
    return allTasks.filter((t) => t.status !== 'Completed').length;
  }, [allTasks, uid]);

  const selectedProjectObj = useMemo(
    () => projects.find((p) => p.id === selectedProjectId) ?? projects[0] ?? null,
    [projects, selectedProjectId]
  );

  // Handlers
  const handleSelectNav = (view: NavView) => {
    setActiveView(view);
    setBoardOpen(false);
  };

  const handleSaveProject = async (data: {
    name: string;
    description: string;
    color: ProjectColor;
  }) => {
    if (!uid) return;
    setProjectSaving(true);
    try {
      if (editingProject) {
        await updateProjectDetails(editingProject.id, data);
      } else {
        const createdId = await createProject(uid, data);
        setSelectedProjectId(createdId);
      }
      setProjectModalOpen(false);
      setEditingProject(null);
    } catch (err) {
      surfaceFirestoreError(err, 'Failed to save project');
    } finally {
      setProjectSaving(false);
    }
  };

  const handleAddMemberByEmail = async (
    projectId: string,
    email: string
  ): Promise<string | null> => {
    const project = projects.find((p) => p.id === projectId);
    if (!project) return 'Project not found.';
    try {
      const found = await lookupUserByEmail(email);
      if (!found) {
        return 'No user with this email yet. Ask them to sign up first.';
      }
      if (project.memberIds.includes(found.uid)) {
        return 'This user is already a member of the project.';
      }
      await addProjectMemberByUid(projectId, found.uid);
      setUserProfiles((prev) => {
        const next = new Map(prev);
        next.set(found.uid, found);
        return next;
      });
      setMemberModalProject(null);
      pushToast({
        tone: 'success',
        title: `${found.displayName} added to ${project.name}`,
      });
      return null;
    } catch (err) {
      surfaceFirestoreError(err, 'Failed to add team member');
      return isPermissionDeniedError(err)
        ? 'Only the project owner can add members.'
        : 'Unable to look up that email right now.';
    }
  };

  const openNewTask = (defaults?: {
    projectId?: string;
    assigneeId?: string;
    status?: TaskStatus;
  }) => {
    setEditingTask(null);
    setTaskDefaults(defaults ?? {});
    setTaskModalOpen(true);
  };

  const openEditTask = (task: Task) => {
    setEditingTask(task);
    setTaskDefaults({});
    setTaskModalOpen(true);
  };

  const handleSaveTask = async (data: {
    title: string;
    description: string;
    projectId: string;
    assigneeId: string;
    deadline: string;
    status: TaskStatus;
  }) => {
    if (!uid) return;
    setTaskSaving(true);
    try {
      if (editingTask) {
        await updateTask(editingTask.projectId, editingTask.id, {
          title: data.title,
          description: data.description,
          assigneeId: data.assigneeId,
          deadline: data.deadline,
          status: data.status,
        });
      } else {
        await createTask(data.projectId, uid, {
          title: data.title,
          description: data.description,
          assigneeId: data.assigneeId,
          deadline: data.deadline,
          status: data.status,
        });
      }
      setTaskModalOpen(false);
      setEditingTask(null);
    } catch (err) {
      surfaceFirestoreError(err, 'Failed to save task');
    } finally {
      setTaskSaving(false);
    }
  };

  const handleChangeTaskStatus = async (
    projectId: string,
    taskId: string,
    status: TaskStatus
  ) => {
    try {
      await updateTaskStatus(projectId, taskId, status);
    } catch (err) {
      surfaceFirestoreError(err, 'Failed to update task status');
    }
  };

  const handleConfirmAction = async () => {
    if (!pendingConfirm) return;
    setConfirmBusy(true);
    try {
      if (pendingConfirm.kind === 'task') {
        await deleteTask(pendingConfirm.task.projectId, pendingConfirm.task.id);
      } else if (pendingConfirm.kind === 'project') {
        await deleteProjectAndTasks(pendingConfirm.project.id);
        setBoardOpen(false);
      } else if (pendingConfirm.kind === 'member') {
        const projTasks = tasksByProject[pendingConfirm.project.id] ?? [];
        await removeProjectMemberByUid(
          pendingConfirm.project.id,
          pendingConfirm.member.uid,
          projTasks
        );
      }
      setPendingConfirm(null);
    } catch (err) {
      surfaceFirestoreError(err, 'Action could not be completed');
    } finally {
      setConfirmBusy(false);
    }
  };

  const handleCreateSampleProject = async () => {
    if (!uid) return;
    setCreatingSample(true);
    try {
      const id = await createSampleProjectForUser(uid);
      setSelectedProjectId(id);
      pushToast({
        tone: 'success',
        title: 'Demo project added',
        detail: 'Added 1 example project with 6 tasks.',
      });
    } catch (err) {
      surfaceFirestoreError(err, 'Failed to load demo project');
    } finally {
      setCreatingSample(false);
    }
  };

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await signOut(auth);
      setActiveView('home');
      setBoardOpen(false);
    } catch (err) {
      pushToast({
        tone: 'error',
        title: 'Sign-out failed',
        detail: err instanceof Error ? err.message : 'Please try again.',
      });
    } finally {
      setLoggingOut(false);
    }
  };

  const confirmDialogConfig = (() => {
    if (!pendingConfirm) return null;
    if (pendingConfirm.kind === 'task') {
      return {
        title: 'Delete Task',
        message: `Are you sure you want to delete "${pendingConfirm.task.title}"?`,
        confirmLabel: 'Delete Task',
      };
    }
    if (pendingConfirm.kind === 'project') {
      const count = (tasksByProject[pendingConfirm.project.id] ?? []).length;
      return {
        title: 'Delete Project',
        message: `Deleting "${pendingConfirm.project.name}" will permanently remove the project and its ${count} tasks.`,
        confirmLabel: 'Delete Project',
      };
    }
    return {
      title: 'Remove Project Member',
      message: `Remove ${pendingConfirm.member.displayName} from "${pendingConfirm.project.name}"? Their assigned tasks will become unassigned.`,
      confirmLabel: 'Remove Member',
    };
  })();

  const openProjectBoard = (projectId: string) => {
    setSelectedProjectId(projectId);
    setActiveView('projects');
    setBoardOpen(true);
  };

  const pageKey =
    activeView === 'projects' && boardOpen
      ? `project-${selectedProjectId}`
      : activeView;

  return (
    <MotionConfig reducedMotion="user">
      <StudioBackdrop />

      {!authReady ? (
        <LoadingSkeletonShell />
      ) : !authUser ? (
        <AuthView initialError={authRedirectError} />
      ) : projectsLoading && projects.length === 0 ? (
        <LoadingSkeletonShell />
      ) : (
        <div className="relative min-h-screen flex">
          <Sidebar
            activeView={activeView}
            onSelectView={handleSelectNav}
            currentUser={currentUserProfile}
            myTasksCount={myTasksCount}
            mobileOpen={mobileMenuOpen}
            onCloseMobile={() => setMobileMenuOpen(false)}
          />

          <div className="flex flex-1 flex-col min-w-0">
            <TopBar
              activeView={activeView}
              subTitle={
                activeView === 'projects' && boardOpen
                  ? selectedProjectObj?.name
                  : undefined
              }
              currentUser={currentUserProfile}
              onOpenMobileMenu={() => setMobileMenuOpen(true)}
              onOpenProfile={() => handleSelectNav('profile')}
            />

            <main className="perspective-stage flex-1 p-4 sm:p-6 lg:p-8 pb-24 lg:pb-10 max-w-[1440px] w-full mx-auto">
              <AnimatePresence mode="wait">
                <motion.div
                  key={pageKey}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={PAGE_TRANSITION}
                >
                  {activeView === 'home' && (
                    <DashboardView
                      projects={projects}
                      userProfiles={userProfiles}
                      tasks={allTasks}
                      currentUser={currentUserProfile}
                      onOpenProjectBoard={openProjectBoard}
                      onNewProject={() => {
                        setEditingProject(null);
                        setProjectModalOpen(true);
                      }}
                      onNewTask={() => openNewTask({ assigneeId: uid })}
                      onEditTask={openEditTask}
                      onChangeTaskStatus={handleChangeTaskStatus}
                    />
                  )}

                  {activeView === 'projects' && !boardOpen && (
                    <ProjectsView
                      projects={projects}
                      tasks={allTasks}
                      currentUserUid={uid}
                      onOpenProjectBoard={openProjectBoard}
                      onNewProject={() => {
                        setEditingProject(null);
                        setProjectModalOpen(true);
                      }}
                      onEditProject={(project) => {
                        setEditingProject(project);
                        setProjectModalOpen(true);
                      }}
                      onDeleteProject={(project) =>
                        setPendingConfirm({ kind: 'project', project })
                      }
                    />
                  )}

                  {activeView === 'projects' && boardOpen && (
                    <ProjectBoardView
                      projects={projects}
                      userProfiles={userProfiles}
                      tasks={allTasks}
                      currentUserUid={uid}
                      selectedProjectId={
                        projects.some((p) => p.id === selectedProjectId)
                          ? selectedProjectId
                          : projects[0]?.id ?? ''
                      }
                      onBackToProjects={() => setBoardOpen(false)}
                      onSelectProject={setSelectedProjectId}
                      onNewProject={() => {
                        setEditingProject(null);
                        setProjectModalOpen(true);
                      }}
                      onEditProject={(project) => {
                        setEditingProject(project);
                        setProjectModalOpen(true);
                      }}
                      onDeleteProject={(project) =>
                        setPendingConfirm({ kind: 'project', project })
                      }
                      onAddMemberToProject={(project) =>
                        setMemberModalProject(project)
                      }
                      onRemoveMember={(project, member) =>
                        setPendingConfirm({ kind: 'member', project, member })
                      }
                      onNewTaskInProject={(projectId, status) =>
                        openNewTask({ projectId, status, assigneeId: uid })
                      }
                      onEditTask={openEditTask}
                      onDeleteTask={(task) =>
                        setPendingConfirm({ kind: 'task', task })
                      }
                      onChangeTaskStatus={handleChangeTaskStatus}
                    />
                  )}

                  {activeView === 'profile' && (
                    <SettingsView
                      currentUser={currentUserProfile}
                      creatingSample={creatingSample}
                      loggingOut={loggingOut}
                      onCreateSampleProject={handleCreateSampleProject}
                      onLogout={handleLogout}
                    />
                  )}
                </motion.div>
              </AnimatePresence>
            </main>
          </div>

          <MobileBottomNav
            activeView={activeView}
            onSelectView={handleSelectNav}
          />

          <TaskModal
            open={taskModalOpen}
            editingTask={editingTask}
            projects={projects}
            userProfiles={userProfiles}
            defaultProjectId={taskDefaults.projectId}
            defaultAssigneeId={taskDefaults.assigneeId}
            defaultStatus={taskDefaults.status}
            busy={taskSaving}
            onSave={handleSaveTask}
            onClose={() => {
              setTaskModalOpen(false);
              setEditingTask(null);
            }}
          />

          <ProjectModal
            open={projectModalOpen}
            editingProject={editingProject}
            busy={projectSaving}
            onSave={handleSaveProject}
            onClose={() => {
              setProjectModalOpen(false);
              setEditingProject(null);
            }}
          />

          <MemberModal
            open={memberModalProject !== null}
            project={memberModalProject}
            onAddByEmail={handleAddMemberByEmail}
            onClose={() => setMemberModalProject(null)}
          />

          <ConfirmModal
            open={pendingConfirm !== null}
            title={confirmDialogConfig?.title ?? ''}
            message={confirmDialogConfig?.message ?? ''}
            confirmLabel={confirmDialogConfig?.confirmLabel ?? 'Confirm'}
            busy={confirmBusy}
            onConfirm={handleConfirmAction}
            onCancel={() => setPendingConfirm(null)}
          />
        </div>
      )}

      <ToastStack toasts={toasts} onDismiss={dismissToast} />
    </MotionConfig>
  );
}
