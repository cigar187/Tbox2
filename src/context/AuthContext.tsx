import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import {
  onAuthStateChanged,
  signIn as firebaseSignIn,
  signUp as firebaseSignUp,
  signOut as firebaseSignOut,
} from '../services/firebase';

export type AuthContextValue = {
  ready: boolean;
  userId: string | null;
  userEmail: string | null;
  accountCreatedAt: Date | null;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
};

const Ctx = createContext<AuthContextValue | null>(null);

/**
 * Mirrors TiltBox: Firebase Auth with React Native persistence (same project).
 */
export function AuthProvider({children}: {children: React.ReactNode}) {
  const [ready, setReady] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [accountCreatedAt, setAccountCreatedAt] = useState<Date | null>(null);

  useEffect(() => {
    const unsub = onAuthStateChanged(user => {
      setUserId(user?.uid ?? null);
      setUserEmail(user?.email ?? null);
      setAccountCreatedAt(
        user?.metadata?.creationTime
          ? new Date(user.metadata.creationTime)
          : null,
      );
      setReady(true);
    });
    return unsub;
  }, []);

  const signIn = useCallback(async (email: string, password: string) => {
    const e = email.trim();
    if (!e || !password) {
      throw new Error('Please enter your email and password.');
    }
    await firebaseSignIn(e, password);
  }, []);

  const signUp = useCallback(async (email: string, password: string) => {
    const e = email.trim();
    if (!e || !password) {
      throw new Error('Please enter your email and password.');
    }
    if (password.length < 6) {
      throw new Error('Password must be at least 6 characters.');
    }
    await firebaseSignUp(e, password);
  }, []);

  const signOut = useCallback(async () => {
    await firebaseSignOut();
  }, []);

  const value = useMemo(
    () => ({
      ready,
      userId,
      userEmail,
      accountCreatedAt,
      signIn,
      signUp,
      signOut,
    }),
    [ready, userId, userEmail, accountCreatedAt, signIn, signUp, signOut],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAuth(): AuthContextValue {
  const v = useContext(Ctx);
  if (!v) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return v;
}
