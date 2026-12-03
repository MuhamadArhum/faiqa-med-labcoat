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
  signInWithGooglePopup,
  signOutFirebase,
} from "../firebase";

export const BOOTSTRAPPED_ADMIN_EMAIL = "muhamadarhum425@gmail.com";

interface FirebaseContextValue {
  user: User | null;
  authLoading: boolean;
  isAdmin: boolean;
  adminCheckDone: boolean;
  authError: string | null;
  signInWithGoogle: () => Promise<void>;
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

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthLoading(false);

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
    });

    return () => unsubscribe();
  }, []);

  const signInWithGoogle = async () => {
    setAuthError(null);
    try {
      await signInWithGooglePopup();
    } catch (error) {
      const err = error as { code?: string; message?: string };
      if (err.code === "auth/popup-closed-by-user") {
        setAuthError("Sign-in popup was closed before completing login.");
      } else if (err.code === "auth/unauthorized-domain") {
        setAuthError(
          `This domain (${window.location.hostname}) is not authorized in Firebase Authentication yet. Add it under Firebase Console → Authentication → Settings → Authorized domains.`
        );
      } else {
        setAuthError(err.message || "Google sign-in failed. Please try again.");
      }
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
