import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { onAuthStateChanged, type User } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import {
  auth,
  db,
  loginUserWithEmail,
  registerUserWithEmail,
  resendCurrentUserVerification,
  sendPasswordReset,
  signInWithGooglePopup,
  signOutFirebase,
} from "../firebase";

export const BOOTSTRAPPED_ADMIN_EMAIL = "muhamadarhum425@gmail.com";

function mapFirebaseAuthError(error: unknown): string {
  const err = error as { code?: string; message?: string };
  switch (err.code) {
    case "auth/popup-closed-by-user":
      return "Sign-in popup was closed before completing login.";
    case "auth/unauthorized-domain":
      return `This domain (${window.location.hostname}) is not authorized in Firebase Authentication yet. Add it under Firebase Console → Authentication → Settings → Authorized domains.`;
    case "auth/operation-not-allowed":
      return "Email/Password sign-in is not enabled in Firebase Console yet. Enable Email/Password under Authentication → Sign-in method, or use Continue with Google.";
    case "auth/email-already-in-use":
      return "An account already exists with this email. Please Sign In instead.";
    case "auth/invalid-credential":
    case "auth/wrong-password":
    case "auth/user-not-found":
      return "Incorrect email or password. Please check your credentials.";
    case "auth/weak-password":
      return "Password must be at least 6 characters long.";
    case "auth/invalid-email":
      return "Please enter a valid email address.";
    case "auth/too-many-requests":
      return "Too many attempts. Please wait a minute before trying again.";
    default:
      return err.message || "Authentication failed. Please try again.";
  }
}

interface FirebaseContextValue {
  user: User | null;
  authLoading: boolean;
  isAdmin: boolean;
  adminCheckDone: boolean;
  authError: string | null;
  signInWithGoogle: () => Promise<boolean>;
  signUpWithEmail: (input: {
    fullName: string;
    email: string;
    password: string;
  }) => Promise<boolean>;
  signInWithEmail: (input: {
    email: string;
    password: string;
  }) => Promise<boolean>;
  requestPasswordReset: (email: string) => Promise<boolean>;
  resendVerificationEmail: () => Promise<boolean>;
  refreshAuthUser: () => Promise<boolean>;
  signOutUser: () => Promise<void>;
  clearAuthError: () => void;
}

const FirebaseContext = createContext<FirebaseContextValue | undefined>(
  undefined
);

export function FirebaseProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);
  const [adminCheckDone, setAdminCheckDone] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const evaluateAdminStatus = async (nextUser: User | null) => {
    if (!nextUser) {
      setIsAdmin(false);
      setAdminCheckDone(true);
      return;
    }

    if (
      nextUser.emailVerified &&
      nextUser.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase()
    ) {
      setIsAdmin(true);
      setAdminCheckDone(true);
      return;
    }

    if (!nextUser.emailVerified) {
      setIsAdmin(false);
      setAdminCheckDone(true);
      return;
    }

    setAdminCheckDone(false);
    try {
      const adminSnap = await getDoc(doc(db, "admins", nextUser.uid));
      setIsAdmin(adminSnap.exists());
    } catch {
      setIsAdmin(false);
    } finally {
      setAdminCheckDone(true);
    }
  };

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthLoading(false);
      await evaluateAdminStatus(nextUser);
    });

    return () => unsubscribe();
  }, []);

  const signInWithGoogle = async (): Promise<boolean> => {
    setAuthError(null);
    try {
      await signInWithGooglePopup();
      return true;
    } catch (error) {
      setAuthError(mapFirebaseAuthError(error));
      return false;
    }
  };

  const signUpWithEmail = async ({
    fullName,
    email,
    password,
  }: {
    fullName: string;
    email: string;
    password: string;
  }): Promise<boolean> => {
    setAuthError(null);
    try {
      const cred = await registerUserWithEmail(fullName, email.trim(), password);
      await cred.user.reload();
      setUser(auth.currentUser);
      return true;
    } catch (error) {
      setAuthError(mapFirebaseAuthError(error));
      return false;
    }
  };

  const signInWithEmail = async ({
    email,
    password,
  }: {
    email: string;
    password: string;
  }): Promise<boolean> => {
    setAuthError(null);
    try {
      await loginUserWithEmail(email.trim(), password);
      return true;
    } catch (error) {
      setAuthError(mapFirebaseAuthError(error));
      return false;
    }
  };

  const requestPasswordReset = async (email: string): Promise<boolean> => {
    setAuthError(null);
    try {
      await sendPasswordReset(email.trim());
      return true;
    } catch (error) {
      setAuthError(mapFirebaseAuthError(error));
      return false;
    }
  };

  const resendVerificationEmail = async (): Promise<boolean> => {
    setAuthError(null);
    try {
      await resendCurrentUserVerification();
      return true;
    } catch (error) {
      setAuthError(mapFirebaseAuthError(error));
      return false;
    }
  };

  const refreshAuthUser = async (): Promise<boolean> => {
    if (!auth.currentUser) return false;
    try {
      await auth.currentUser.reload();
      const reloaded = auth.currentUser;
      setUser(reloaded ? ({ ...reloaded } as User) : null);
      await evaluateAdminStatus(reloaded);
      return Boolean(reloaded?.emailVerified);
    } catch {
      return false;
    }
  };

  const signOutUser = async () => {
    setAuthError(null);
    await signOutFirebase();
  };

  return (
    <FirebaseContext.Provider
      value={{
        user,
        authLoading,
        isAdmin,
        adminCheckDone,
        authError,
        signInWithGoogle,
        signUpWithEmail,
        signInWithEmail,
        requestPasswordReset,
        resendVerificationEmail,
        refreshAuthUser,
        signOutUser,
        clearAuthError: () => setAuthError(null),
      }}
    >
      {children}
    </FirebaseContext.Provider>
  );
}

export function useFirebaseAuth() {
  const ctx = useContext(FirebaseContext);
  if (!ctx) {
    throw new Error("useFirebaseAuth must be used inside FirebaseProvider");
  }
  return ctx;
}
