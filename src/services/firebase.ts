/**
 * Same Firebase project and client config as live TiltBox (`~/TiltBox/src/services/firebase.ts`).
 * Auth + Firestore use the tiltbox-82384 project.
 */
import {initializeApp} from 'firebase/app';
import {
  initializeAuth,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut as firebaseSignOut,
  onAuthStateChanged as firebaseOnAuthStateChanged,
  updatePassword as firebaseUpdatePassword,
  deleteUser as firebaseDeleteUser,
  reauthenticateWithCredential,
  EmailAuthProvider,
  // @ts-expect-error – react-native persistence export path
  getReactNativePersistence,
  type User,
} from 'firebase/auth';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  getFirestore,
  collection,
  doc,
  setDoc,
  getDoc,
  getDocs,
  addDoc,
  query,
  orderBy,
  limit,
  serverTimestamp,
} from 'firebase/firestore';

const firebaseConfig = {
  apiKey: 'AIzaSyC8r9KHJu0v1xyQKpzxliM4-tMHCYaUBWg',
  authDomain: 'tiltbox-82384.firebaseapp.com',
  projectId: 'tiltbox-82384',
  storageBucket: 'tiltbox-82384.firebasestorage.app',
  messagingSenderId: '170764368213',
  appId: '1:170764368213:ios:1c67e0d27f3b9beac597dc',
};

const app = initializeApp(firebaseConfig);
const auth = initializeAuth(app, {
  persistence: getReactNativePersistence(AsyncStorage),
});
const db = getFirestore(app);

export {auth, db};
export type {User};

export function onAuthStateChanged(callback: (user: User | null) => void) {
  return firebaseOnAuthStateChanged(auth, callback);
}

export async function signIn(email: string, password: string) {
  return signInWithEmailAndPassword(auth, email, password);
}

export async function signUp(email: string, password: string) {
  return createUserWithEmailAndPassword(auth, email, password);
}

export async function signOut() {
  return firebaseSignOut(auth);
}

export function getCurrentUser(): User | null {
  return auth.currentUser;
}

export async function changePassword(currentPassword: string, newPassword: string) {
  const user = auth.currentUser;
  if (!user || !user.email) throw new Error('Not signed in');
  const credential = EmailAuthProvider.credential(user.email, currentPassword);
  await reauthenticateWithCredential(user, credential);
  return firebaseUpdatePassword(user, newPassword);
}

export async function deleteAccount(password: string) {
  const user = auth.currentUser;
  if (!user || !user.email) throw new Error('Not signed in');
  const credential = EmailAuthProvider.credential(user.email, password);
  await reauthenticateWithCredential(user, credential);
  return firebaseDeleteUser(user);
}

export async function saveParlayResult(parlayData: Record<string, unknown>) {
  const user = auth.currentUser;
  if (!user) throw new Error('Not signed in');

  const parlaysRef = collection(db, 'users', user.uid, 'parlays');
  return addDoc(parlaysRef, {
    ...parlayData,
    createdAt: serverTimestamp(),
  });
}

export async function getParlayHistory(maxResults = 20) {
  const user = auth.currentUser;
  if (!user) return [];

  const parlaysRef = collection(db, 'users', user.uid, 'parlays');
  const q = query(parlaysRef, orderBy('createdAt', 'desc'), limit(maxResults));
  const snapshot = await getDocs(q);
  return snapshot.docs.map(d => ({id: d.id, ...d.data()}));
}

export async function saveUserProfile(profile: Record<string, unknown>) {
  const user = auth.currentUser;
  if (!user) throw new Error('Not signed in');

  return setDoc(doc(db, 'users', user.uid), profile, {merge: true});
}

export async function getUserProfile() {
  const user = auth.currentUser;
  if (!user) return null;

  const snap = await getDoc(doc(db, 'users', user.uid));
  return snap.exists() ? snap.data() : null;
}
