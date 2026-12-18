import test from 'node:test';
import assert from 'node:assert/strict';
import {
  addDaysToISODate,
  calculateDashboardStats,
  calculateMemberStats,
  calculateProjectProgress,
  createSampleProjectPayloads,
  getDisplayIdentity,
  getTimeBasedGreeting,
  isTaskDueSoon,
  isTaskOverdue,
  validateEmailInput,
  validateProjectInput,
  validateTaskInput,
} from './taskMetrics';
import {
  DEFAULT_COUNTRY,
  filterCountries,
  formatNationalPhone,
  validatePhoneInput,
} from './phoneAuth';
import type { Project, Task } from '../types/teamflow';

test('greeting and display identity never use hardcoded person names', () => {
  assert.equal(getDisplayIdentity('Alex Rivera', 'alex@example.com'), 'Alex Rivera');
  assert.equal(getDisplayIdentity('', 'teammate01@university.edu'), 'teammate01');
  assert.equal(getDisplayIdentity('', '', '+919876543210'), '+919876543210');
  assert.equal(getDisplayIdentity(null, null), 'User');

  const morning = getTimeBasedGreeting('', 'dev.lead@acme.io', new Date(2026, 5, 1, 9, 0));
  const afternoon = getTimeBasedGreeting('Member 01', 'm1@acme.io', new Date(2026, 5, 1, 14, 0));
  const evening = getTimeBasedGreeting('Member 02', 'm2@acme.io', new Date(2026, 5, 1, 20, 0));

  assert.equal(morning, 'Good morning, dev.lead');
  assert.equal(afternoon, 'Good afternoon, Member 01');
  assert.equal(evening, 'Good evening, Member 02');
});

test('phoneAuth defaults to India +91, formats input, and validates E.164 numbers', () => {
  assert.equal(DEFAULT_COUNTRY.iso, 'IN');
  assert.equal(DEFAULT_COUNTRY.dialCode, '+91');
  assert.equal(formatNationalPhone('9876543210', DEFAULT_COUNTRY), '98765 43210');
  assert.equal(validatePhoneInput('98765 43210', DEFAULT_COUNTRY).e164, '+919876543210');
  assert.ok(validatePhoneInput('1234', DEFAULT_COUNTRY).error);
  assert.equal(filterCountries('india')[0]?.iso, 'IN');
  assert.equal(filterCountries('+44')[0]?.iso, 'GB');
});

test('sample project payloads use relative dates and neutral task copy', () => {
  const today = '2026-12-18';
  const sample = createSampleProjectPayloads(today);
  assert.equal(sample.tasks.length, 6);

  const syntheticTasks: Task[] = sample.tasks.map((item, idx) => ({
    id: `t_${idx}`,
    projectId: 'p_sample',
    title: item.title,
    description: item.description,
    assigneeId: 'uid_1',
    deadline: item.deadline,
    status: item.status,
    createdBy: 'uid_1',
    createdAt: idx,
  }));

  const overdueCount = syntheticTasks.filter((t) => isTaskOverdue(t, today)).length;
  const dueSoonCount = syntheticTasks.filter((t) => isTaskDueSoon(t, today, 3)).length;
  assert.equal(overdueCount, 1);
  assert.equal(dueSoonCount, 3);

  // Confirm no legacy hardcoded names appear in sample payload strings
  const joined = `${sample.name} ${sample.description} ${sample.tasks.map((t) => t.title).join(' ')}`;
  for (const banned of ['Maya', 'Arjun', 'Elena', 'Marcus']) {
    assert.equal(joined.includes(banned), false);
  }
});

test('isTaskOverdue strictly enforces deadline < today AND status != Completed', () => {
  const today = '2026-12-18';
  assert.equal(
    isTaskOverdue({ deadline: addDaysToISODate(today, -1), status: 'Pending' }, today),
    true
  );
  assert.equal(
    isTaskOverdue({ deadline: addDaysToISODate(today, -1), status: 'In Progress' }, today),
    true
  );
  assert.equal(
    isTaskOverdue({ deadline: addDaysToISODate(today, -1), status: 'Completed' }, today),
    false
  );
  assert.equal(
    isTaskOverdue({ deadline: today, status: 'Pending' }, today),
    false
  );
});

test('project progress, member stats, and overall dashboard stats compute accurately', () => {
  const today = '2026-12-18';
  const projects: Project[] = [
    {
      id: 'p1',
      name: 'Core API',
      description: 'Backend endpoints',
      color: 'indigo',
      ownerId: 'u1',
      memberIds: ['u1', 'u2'],
      createdAt: 1,
    },
    {
      id: 'p2',
      name: 'Web UI',
      description: 'Client screens',
      color: 'cyan',
      ownerId: 'u1',
      memberIds: ['u1'],
      createdAt: 2,
    },
  ];
  const tasks: Task[] = [
    { id: 't1', projectId: 'p1', title: 'A', description: '', assigneeId: 'u1', deadline: '2026-12-17', status: 'Pending', createdBy: 'u1', createdAt: 1 },
    { id: 't2', projectId: 'p1', title: 'B', description: '', assigneeId: 'u2', deadline: '2026-12-18', status: 'In Progress', createdBy: 'u1', createdAt: 2 },
    { id: 't3', projectId: 'p1', title: 'C', description: '', assigneeId: 'u1', deadline: '2026-12-19', status: 'Completed', createdBy: 'u2', createdAt: 3 },
    { id: 't4', projectId: 'p2', title: 'D', description: '', assigneeId: 'u1', deadline: '2026-12-20', status: 'Completed', createdBy: 'u1', createdAt: 4 },
  ];

  const p1 = calculateProjectProgress('p1', tasks, today);
  assert.deepEqual(p1, {
    total: 3,
    completed: 1,
    inProgress: 1,
    pending: 1,
    overdue: 1,
    remaining: 2,
    percentage: 33,
  });

  const stats = calculateDashboardStats(projects, tasks, today);
  assert.deepEqual(stats, {
    totalProjects: 2,
    totalTasks: 4,
    pendingTasks: 1,
    inProgressTasks: 1,
    completedTasks: 2,
    overdueTasks: 1,
    overallProgressPercentage: 50,
  });

  const u1Stats = calculateMemberStats('u1', tasks, today);
  assert.deepEqual(u1Stats, {
    assigned: 3,
    completed: 2,
    inProgress: 0,
    pending: 1,
    overdue: 1,
  });
});

test('validators enforce blueprint boundaries, email format, and membership rules', () => {
  const today = '2026-12-18';
  assert.ok(validateProjectInput({ name: '   ', description: '' }).name);
  assert.ok(validateProjectInput({ name: 'x'.repeat(81), description: 'ok' }).name);
  assert.ok(validateEmailInput('not-an-email').email);
  assert.deepEqual(validateEmailInput('user@example.com'), {});

  const noMemberErr = validateTaskInput(
    {
      title: 'Valid Task',
      projectId: 'p1',
      assigneeId: 'outside_uid',
      deadline: '2026-12-20',
      isCreate: true,
    },
    ['u1', 'u2'],
    today
  );
  assert.ok(noMemberErr.assigneeId);

  const pastErr = validateTaskInput(
    {
      title: 'Past Task',
      projectId: 'p1',
      assigneeId: 'u1',
      deadline: '2026-12-17',
      isCreate: true,
      pastDeadlineConfirmed: false,
    },
    ['u1'],
    today
  );
  assert.ok(pastErr.deadline);
});
