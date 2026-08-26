import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  getAuth,
  signInWithPopup,
  GoogleAuthProvider,
  signOut as firebaseSignOut,
  onAuthStateChanged,
  User,
} from 'firebase/auth';
import {
  getFirestore,
  collection,
  doc,
  setDoc,
  getDocs,
  query,
  where,
  orderBy,
  limit,
  addDoc,
  serverTimestamp,
  deleteDoc,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();

export const auth = getAuth(app);

export const db = firebaseConfig.firestoreDatabaseId && firebaseConfig.firestoreDatabaseId !== '(default)'
  ? getFirestore(app, firebaseConfig.firestoreDatabaseId)
  : getFirestore(app);

const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

let isSigningInLock = false;

export const signInWithGoogle = async (): Promise<User | null> => {
  if (isSigningInLock) {
    return auth.currentUser;
  }

  isSigningInLock = true;
  try {
    const result = await signInWithPopup(auth, googleProvider);
    const user = result.user;
    if (user) {
      await setDoc(
        doc(db, 'users', user.uid),
        {
          uid: user.uid,
          email: user.email,
          displayName: user.displayName,
          photoURL: user.photoURL,
          lastLogin: serverTimestamp(),
        },
        { merge: true }
      );
    }
    return user;
  } catch (error: any) {
    const errorCode = error?.code || '';
    // Handle benign popup cancellations / closures without throwing loud errors
    if (
      errorCode === 'auth/cancelled-popup-request' ||
      errorCode === 'auth/popup-closed-by-user' ||
      errorCode === 'auth/popup-blocked' ||
      errorCode === 'auth/user-cancelled'
    ) {
      console.info('Google Sign-In popup was closed or cancelled by user.');
      return auth.currentUser;
    }
    console.warn('Google Sign-In Notice:', error?.message || error);
    return auth.currentUser;
  } finally {
    isSigningInLock = false;
  }
};

export const signOut = async (): Promise<void> => {
  await firebaseSignOut(auth);
};

export const subscribeToAuth = (callback: (user: User | null) => void) => {
  return onAuthStateChanged(auth, callback);
};

// Benchmark Persistence
export interface SavedBenchmarkDoc {
  id?: string;
  userId: string;
  timestamp: string;
  avgStartupTime: number;
  resourceIsolationStatus: string;
  performanceOverhead: number;
  overheadLevel: string;
  results: any[];
  createdAt?: any;
}

export const saveBenchmarkReport = async (userId: string, report: any) => {
  try {
    const docRef = await addDoc(collection(db, 'saved_benchmarks'), {
      userId,
      timestamp: report.timestamp,
      avgStartupTime: report.avgStartupTime,
      resourceIsolationStatus: report.resourceIsolationStatus,
      performanceOverhead: report.performanceOverhead,
      overheadLevel: report.overheadLevel,
      results: report.results,
      createdAt: serverTimestamp(),
    });
    return docRef.id;
  } catch (error) {
    console.error('Error saving benchmark:', error);
    throw error;
  }
};

export const getSavedBenchmarks = async (userId: string): Promise<SavedBenchmarkDoc[]> => {
  try {
    const q = query(
      collection(db, 'saved_benchmarks'),
      where('userId', '==', userId),
      orderBy('createdAt', 'desc'),
      limit(20)
    );
    const snapshot = await getDocs(q);
    return snapshot.docs.map((d) => ({ id: d.id, ...d.data() } as SavedBenchmarkDoc));
  } catch (error) {
    console.error('Error fetching benchmarks:', error);
    return [];
  }
};

// Telemetry & Container State Snapshots Persistence
export interface StoredSnapshotDoc {
  id?: string;
  userId: string;
  timestamp: string;
  isoDate: string;
  label: string;
  type: string;
  runningContainers: number;
  totalContainers: number;
  avgCpuUsage: number;
  totalMemUsageMB: number;
  avgIoActivity: number;
  containers: any[];
  performanceReport?: any;
  notes?: string;
  createdAt?: any;
}

export const saveSnapshotToFirestore = async (userId: string, snapshot: any) => {
  try {
    const docRef = await addDoc(collection(db, 'telemetry_snapshots'), {
      userId,
      timestamp: snapshot.timestamp,
      isoDate: snapshot.isoDate || new Date().toISOString(),
      label: snapshot.label || 'Container Snapshot',
      type: snapshot.type || 'snapshot',
      runningContainers: snapshot.runningContainers,
      totalContainers: snapshot.totalContainers,
      avgCpuUsage: snapshot.avgCpuUsage,
      totalMemUsageMB: snapshot.totalMemUsageMB,
      avgIoActivity: snapshot.avgIoActivity,
      containers: snapshot.containers || [],
      performanceReport: snapshot.performanceReport || null,
      notes: snapshot.notes || '',
      createdAt: serverTimestamp(),
    });
    return docRef.id;
  } catch (error) {
    console.error('Error saving snapshot to Firestore:', error);
    throw error;
  }
};

export const getSavedSnapshotsFromFirestore = async (userId: string): Promise<StoredSnapshotDoc[]> => {
  try {
    const q = query(
      collection(db, 'telemetry_snapshots'),
      where('userId', '==', userId),
      orderBy('createdAt', 'desc'),
      limit(30)
    );
    const snapshot = await getDocs(q);
    return snapshot.docs.map((d) => ({ id: d.id, ...d.data() } as StoredSnapshotDoc));
  } catch (error) {
    console.error('Error fetching snapshots:', error);
    return [];
  }
};

export const deleteSnapshotFromFirestore = async (snapshotId: string) => {
  try {
    await deleteDoc(doc(db, 'telemetry_snapshots', snapshotId));
  } catch (error) {
    console.error('Error deleting snapshot:', error);
    throw error;
  }
};
