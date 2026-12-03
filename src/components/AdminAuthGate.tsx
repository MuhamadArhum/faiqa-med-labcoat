import { ArrowLeft, Lock, LogOut, ShieldAlert, ShieldCheck } from "lucide-react";
import {
  BOOTSTRAPPED_ADMIN_EMAIL,
  useFirebaseAuth,
} from "../context/FirebaseContext";

interface AdminAuthGateProps {
  onBackToStorefront: () => void;
}

export function AdminAuthGate({ onBackToStorefront }: AdminAuthGateProps) {
  const {
    user,
    authLoading,
    adminCheckDone,
    authError,
    signInWithGoogle,
    signOutUser,
  } = useFirebaseAuth();

  if (authLoading || (user && !adminCheckDone)) {
    return (
      <div className="mx-auto flex min-h-[65vh] max-w-md flex-col items-center justify-center px-4 py-12 text-center">
        <div className="h-10 w-10 animate-spin rounded-full border-2 border-[#5A1628]/20 border-t-[#5A1628]" />
        <p className="mt-4 text-sm font-medium text-[#5A1628]">
          Verifying Admin Credentials...
        </p>
      </div>
    );
  }

  if (user) {
    return (
      <div className="mx-auto flex min-h-[70vh] max-w-lg items-center justify-center px-4 py-12">
        <div className="w-full rounded-2xl border border-[#5A1628]/15 bg-white p-8 text-center shadow-sm">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#FEF2F2] text-[#991B1B]">
            <ShieldAlert className="h-7 w-7" aria-hidden="true" />
          </div>
          <p className="mt-4 text-[11px] font-semibold tracking-[0.2em] text-[#7A1C32]">
            ACCESS RESTRICTED
          </p>
          <h1 className="font-display mt-1 text-3xl font-bold text-[#1E191B]">
            Admin Account Required
          </h1>
          <p className="mt-2 text-xs leading-relaxed text-[#1E191B]/70">
            You are signed in as{" "}
            <strong className="text-[#1E191B]">{user.email}</strong>, which is
            not authorized to access FAIQORA MED™ customer orders and inventory.
          </p>
          <p className="mt-1.5 text-[11px] text-[#1E191B]/55">
            Sign in with the store owner Google account (
            <span className="font-medium text-[#5A1628]">
              {BOOTSTRAPPED_ADMIN_EMAIL}
            </span>
            ) or request an Admin UID invite.
          </p>

          {authError && (
            <div className="mt-4 rounded-xl border border-[#B91C1C]/20 bg-[#FEF2F2] p-3 text-left text-xs text-[#991B1B]">
              {authError}
            </div>
          )}

          <div className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
            <button
              type="button"
              onClick={() => void signOutUser()}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#5A1628] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#7A1C32]"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Sign Out &amp; Switch Account</span>
            </button>
            <button
              type="button"
              onClick={onBackToStorefront}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#5A1628]/20 bg-white px-5 py-2.5 text-xs font-semibold text-[#5A1628] hover:bg-[#F8ECEF]"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Back to Storefront</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto flex min-h-[70vh] max-w-lg items-center justify-center px-4 py-12">
      <div className="w-full rounded-2xl border border-[#5A1628]/15 bg-white p-8 shadow-sm">
        <div className="text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#F8ECEF] text-[#5A1628]">
            <Lock className="h-6 w-6" aria-hidden="true" />
          </div>
          <p className="mt-4 text-[11px] font-semibold tracking-[0.2em] text-[#7A1C32]">
            FAIQORA MED™ ATELIER
          </p>
          <h1 className="font-display mt-1 text-3xl font-bold text-[#1E191B]">
            Admin Panel Sign In
          </h1>
          <p className="mt-2 text-xs leading-relaxed text-[#1E191B]/70">
            Customer orders, delivery addresses, and catalog pricing are
            protected by Firebase Authentication and Firestore Security Rules.
          </p>
        </div>

        <div className="mt-6 rounded-xl border border-[#5A1628]/12 bg-[#FAF6F7] p-4 text-xs text-[#1E191B]/75">
          <div className="flex items-start gap-2.5">
            <ShieldCheck
              className="mt-0.5 h-4 w-4 shrink-0 text-[#5A1628]"
              aria-hidden="true"
            />
            <div>
              <p className="font-semibold text-[#5A1628]">
                Authorized Store Owner
              </p>
              <p className="mt-0.5">
                Sign in with{" "}
                <span className="font-mono-num font-medium text-[#1E191B]">
                  {BOOTSTRAPPED_ADMIN_EMAIL}
                </span>{" "}
                to manage live orders, print slips, and edit inventory.
              </p>
            </div>
          </div>
        </div>

        {authError && (
          <div className="mt-4 rounded-xl border border-[#B91C1C]/20 bg-[#FEF2F2] p-3 text-xs text-[#991B1B]">
            {authError}
          </div>
        )}

        <div className="mt-6 space-y-2.5">
          <button
            type="button"
            onClick={() => void signInWithGoogle()}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#5A1628] px-5 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#7A1C32]"
          >
            <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="currentColor"
                d="M21.35 11.1h-9.17v2.73h6.51c-.33 3.81-3.5 5.44-6.5 5.44C8.36 19.27 5 16.25 5 12c0-4.1 3.2-7.27 7.2-7.27c3.09 0 4.9 1.97 4.9 1.97L19 4.72S16.56 2 12.1 2C6.42 2 2.03 6.8 2.03 12c0 5.05 4.13 10 10.22 10c5.35 0 9.25-3.67 9.25-9.09c0-1.15-.15-1.81-.15-1.81"
              />
            </svg>
            <span>Sign in with Google</span>
          </button>

          <button
            type="button"
            onClick={onBackToStorefront}
            className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-[#5A1628]/20 bg-white px-5 py-2.5 text-xs font-semibold text-[#5A1628] hover:bg-[#F8ECEF]"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Return to Storefront</span>
          </button>
        </div>
      </div>
    </div>
  );
}
