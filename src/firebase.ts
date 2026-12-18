import { getApp, getApps, initializeApp } from 'firebase/app';
import {
  browserLocalPersistence,
  browserPopupRedirectResolver,
  browserSessionPersistence,
  getAuth,
  GoogleAuthProvider,
  indexedDBLocalPersistence,
  initializeAuth,
  setPersistence,
  type Auth,
} from 'firebase/auth';
import {
  doc,
  getDocFromServer,
  getFirestore,
  initializeFirestore,
  Timestamp,
  type Firestore,
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';

export const KEEP_SIGNED_IN_STORAGE_KEY = 'teamflow_keep_signed_in';

const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);

function createFirestoreInstance(): Firestore {
  try {
    return initializeFirestore(
      app,
      {
        experimentalForceLongPolling: true,
      },
      firebaseConfig.firestoreDatabaseId
    );
  } catch {
    return getFirestore(app, firebaseConfig.firestoreDatabaseId);
  }
}

function createAuthInstance(): Auth {
  try {
    return initializeAuth(app, {
      persistence: [
        browserLocalPersistence,
        indexedDBLocalPersistence,
        browserSessionPersistence,
      ],
      popupRedirectResolver: browserPopupRedirectResolver,
    });
  } catch {
    return getAuth(app);
  }
}

export const db = createFirestoreInstance();
export const auth = createAuthInstance();
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export function getSavedKeepSignedIn(): boolean {
  if (typeof window === 'undefined') return true;
  try {
    const raw = window.localStorage.getItem(KEEP_SIGNED_IN_STORAGE_KEY);
    return raw === null ? true : raw === 'true';
  } catch {
    return true;
  }
}

export async function setAuthKeepSignedIn(keepSignedIn: boolean): Promise<void> {
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(
        KEEP_SIGNED_IN_STORAGE_KEY,
        keepSignedIn ? 'true' : 'false'
      );
    } catch {
      // Ignore storage failures in restricted browsing modes
    }
  }
  await setPersistence(
    auth,
    keepSignedIn ? browserLocalPersistence : browserSessionPersistence
  );
}

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export function isPermissionDeniedError(error: unknown): boolean {
  const msg = error instanceof Error ? error.message : String(error);
  return (
    msg.includes('permission-denied') ||
    msg.includes('Missing or insufficient permissions')
  );
}

export function isOfflineError(error: unknown): boolean {
  const msg = error instanceof Error ? error.message : String(error);
  return (
    msg.includes('the client is offline') ||
    msg.includes('unavailable') ||
    msg.includes('Failed to get document because the client is offline')
  );
}

export async function testConnection(): Promise<{ ok: boolean; offline: boolean }> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    return { ok: true, offline: false };
  } catch (error) {
    if (isOfflineError(error)) {
      console.error('Please check your Firebase configuration (client offline).');
      return { ok: false, offline: true };
    }
    // permission-denied on nonexistent test/connection doc means network & rules responded
    return { ok: true, offline: false };
  }
}

export function timestampToISODate(ts: unknown): string {
  if (ts instanceof Timestamp) {
    const dt = ts.toDate();
    const y = dt.getFullYear();
    const m = String(dt.getMonth() + 1).padStart(2, '0');
    const d = String(dt.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }
  if (typeof ts === 'string') return ts.slice(0, 10);
  return '';
}

export function timestampToMillis(ts: unknown): number {
  if (ts instanceof Timestamp) return ts.toMillis();
  if (typeof ts === 'number') return ts;
  return Date.now();
}

export function isoDateToTimestamp(isoDate: string): Timestamp {
  const [y, m, d] = isoDate.split('-').map(Number);
  // Store local noon so timezone offsets around midnight never shift the calendar day
  const dt = new Date(y, (m || 1) - 1, d || 1, 12, 0, 0, 0);
  return Timestamp.fromDate(dt);
}

export function formatAuthError(error: unknown): string {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code: unknown }).code)
      : '';
  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
      return 'Incorrect email or password. Double-check your credentials and try again.';
    case 'auth/user-not-found':
      return 'No account found with this email address. Try signing up first.';
    case 'auth/email-already-in-use':
      return 'An account with this email already exists. Switch to Log in instead.';
    case 'auth/weak-password':
      return 'Password is too weak. Use at least 6 characters.';
    case 'auth/invalid-email':
      return 'Enter a valid email address.';
    case 'auth/invalid-phone-number':
    case 'auth/missing-phone-number':
      return 'Enter a valid phone number including your country code.';
    case 'auth/invalid-verification-code':
      return 'That 6-digit verification code is incorrect. Check and try again.';
    case 'auth/code-expired':
      return 'Verification code expired. Request a new code below.';
    case 'auth/quota-exceeded':
      return 'SMS verification quota exceeded for this project. Try again later or use test numbers.';
    case 'auth/captcha-check-failed':
      return 'reCAPTCHA verification failed. Refresh and try again.';
    case 'auth/billing-not-enabled':
      return 'Real SMS billing is not enabled on this Firebase project. Add test phone numbers in Firebase Console to demo.';
    case 'auth/popup-blocked':
      return 'Sign-in popup was blocked by your browser. Redirecting to Google sign-in...';
    case 'auth/popup-closed-by-user':
      return 'Sign-in popup was closed before completing authentication.';
    case 'auth/cancelled-popup-request':
      return 'Sign-in request was cancelled. Please try again.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Wait a moment before trying again.';
    case 'auth/network-request-failed':
      return 'Network error while contacting Firebase Auth. Check your connection.';
    case 'auth/operation-not-allowed':
      return 'This sign-in provider is not enabled yet in Firebase Console Authentication.';
    case 'auth/unauthorized-domain':
      return 'This domain is not authorized in Firebase Authentication settings.';
    default: {
      const msg = error instanceof Error ? error.message : 'Authentication failed.';
      return msg.replace(/^Firebase:\s*/i, '').replace(/\s*\(auth\/[^)]+\)\.?/i, '');
    }
  }
}

export function isMobileBrowser(): boolean {
  if (typeof navigator === 'undefined') return false;
  return /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(
    navigator.userAgent
  );
}
