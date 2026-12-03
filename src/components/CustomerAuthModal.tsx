import { useState, type FormEvent } from "react";
import { KeyRound, Loader2, LogIn, Mail, UserPlus, X } from "lucide-react";
import { useFirebaseAuth } from "../context/FirebaseContext";

interface CustomerAuthModalProps {
  open: boolean;
  onClose: () => void;
  initialMode?: "signin" | "signup";
  reasonMessage?: string | null;
}

export function CustomerAuthModal({
  open,
  onClose,
  initialMode = "signin",
  reasonMessage = null,
}: CustomerAuthModalProps) {
  const {
    signInWithGoogle,
    signUpWithEmail,
    signInWithEmail,
    requestPasswordReset,
    authError,
    clearAuthError,
  } = useFirebaseAuth();

  const [mode, setMode] = useState<"signin" | "signup" | "forgot">(initialMode);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [localError, setLocalError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (!open) return null;

  const switchMode = (next: "signin" | "signup" | "forgot") => {
    setMode(next);
    setLocalError(null);
    setNotice(null);
    clearAuthError();
  };

  const handleGoogleLogin = async () => {
    setLocalError(null);
    setNotice(null);
    setSubmitting(true);
    const ok = await signInWithGoogle();
    setSubmitting(false);
    if (ok) {
      onClose();
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    setNotice(null);
    clearAuthError();

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !trimmedEmail.includes("@")) {
      setLocalError("Please enter a valid email address.");
      return;
    }

    if (mode === "forgot") {
      setSubmitting(true);
      const ok = await requestPasswordReset(trimmedEmail);
      setSubmitting(false);
      if (ok) {
        setNotice(
          "Password reset link sent! Check your inbox (and spam folder)."
        );
      }
      return;
    }

    if (password.length < 6) {
      setLocalError("Password must be at least 6 characters.");
      return;
    }

    if (mode === "signup") {
      if (fullName.trim().length < 2) {
        setLocalError("Please enter your full name.");
        return;
      }
      if (password !== confirmPassword) {
        setLocalError("Passwords do not match.");
        return;
      }
      setSubmitting(true);
      const ok = await signUpWithEmail({
        fullName: fullName.trim(),
        email: trimmedEmail,
        password,
      });
      setSubmitting(false);
      if (ok) {
        onClose();
      }
      return;
    }

    setSubmitting(true);
    const ok = await signInWithEmail({ email: trimmedEmail, password });
    setSubmitting(false);
    if (ok) {
      onClose();
    }
  };

  const displayedError = localError || authError;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1E191B]/50 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="Customer Sign In and Sign Up"
    >
      <div className="relative w-full max-w-md overflow-hidden rounded-2xl border border-[#5A1628]/15 bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between border-b border-[#5A1628]/10 bg-[#FAF6F7] px-6 py-4">
          <div>
            <p className="text-[11px] font-semibold tracking-[0.2em] text-[#7A1C32]">
              FAIQORA MED™ ACCOUNT
            </p>
            <h2 className="font-display mt-0.5 text-2xl font-bold text-[#1E191B]">
              {mode === "signin" && "Welcome Back"}
              {mode === "signup" && "Create Your Account"}
              {mode === "forgot" && "Reset Your Password"}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close sign in dialog"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#1E191B]/60 hover:bg-[#F8ECEF] hover:text-[#5A1628]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-6">
          {reasonMessage && (
            <div className="mb-4 rounded-xl border border-[#5A1628]/20 bg-[#F8ECEF]/65 px-3.5 py-2.5 text-xs font-medium text-[#5A1628]">
              {reasonMessage}
            </div>
          )}

          {/* Tabs for Sign In / Sign Up */}
          {mode !== "forgot" && (
            <div
              className="mb-5 grid grid-cols-2 rounded-xl bg-[#F8ECEF] p-1"
              role="tablist"
            >
              <button
                type="button"
                role="tab"
                aria-selected={mode === "signin"}
                onClick={() => switchMode("signin")}
                className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition-colors ${
                  mode === "signin"
                    ? "bg-[#5A1628] text-white"
                    : "text-[#5A1628] hover:bg-white/60"
                }`}
              >
                <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Sign In</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === "signup"}
                onClick={() => switchMode("signup")}
                className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition-colors ${
                  mode === "signup"
                    ? "bg-[#5A1628] text-white"
                    : "text-[#5A1628] hover:bg-white/60"
                }`}
              >
                <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Sign Up</span>
              </button>
            </div>
          )}

          {/* Google Quick Auth */}
          {mode !== "forgot" && (
            <>
              <button
                type="button"
                disabled={submitting}
                onClick={() => void handleGoogleLogin()}
                className="flex w-full items-center justify-center gap-2.5 rounded-xl border border-[#5A1628]/20 bg-white px-4 py-2.5 text-sm font-semibold text-[#1E191B] transition-colors hover:bg-[#F8ECEF] disabled:opacity-60"
              >
                <svg
                  className="h-4 w-4"
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                >
                  <path
                    fill="#EA4335"
                    d="M12 10.2v3.9h5.5c-.2 1.2-1.4 3.6-5.5 3.6-3.3 0-6-2.7-6-6s2.7-6 6-6c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.7 3.1 14.6 2.2 12 2.2 6.6 2.2 2.2 6.6 2.2 12s4.4 9.8 9.8 9.8c5.7 0 9.4-4 9.4-9.6 0-.6-.1-1.1-.2-1.6H12z"
                  />
                </svg>
                <span>Continue with Google</span>
              </button>

              <div className="my-4 flex items-center gap-3 text-[11px] font-medium text-[#1E191B]/45">
                <span className="h-px flex-1 bg-[#5A1628]/12" />
                <span>OR USE EMAIL</span>
                <span className="h-px flex-1 bg-[#5A1628]/12" />
              </div>
            </>
          )}

          <form onSubmit={(e) => void handleSubmit(e)} className="space-y-3.5">
            {mode === "signup" && (
              <div>
                <label
                  htmlFor="auth-full-name"
                  className="mb-1 block text-xs font-semibold text-[#1E191B]"
                >
                  Full Name *
                </label>
                <input
                  id="auth-full-name"
                  type="text"
                  maxLength={80}
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Dr. Ayesha Khan"
                  className="w-full rounded-lg border border-[#5A1628]/20 px-3 py-2 text-sm text-[#1E191B] focus:border-[#5A1628] focus:outline-none"
                />
              </div>
            )}

            <div>
              <label
                htmlFor="auth-email"
                className="mb-1 block text-xs font-semibold text-[#1E191B]"
              >
                Email Address *
              </label>
              <div className="relative">
                <Mail
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5A1628]/50"
                  aria-hidden="true"
                />
                <input
                  id="auth-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full rounded-lg border border-[#5A1628]/20 py-2 pl-9 pr-3 text-sm text-[#1E191B] focus:border-[#5A1628] focus:outline-none"
                />
              </div>
            </div>

            {mode !== "forgot" && (
              <div>
                <div className="mb-1 flex items-center justify-between">
                  <label
                    htmlFor="auth-password"
                    className="block text-xs font-semibold text-[#1E191B]"
                  >
                    Password *
                  </label>
                  {mode === "signin" && (
                    <button
                      type="button"
                      onClick={() => switchMode("forgot")}
                      className="text-[11px] font-medium text-[#7A1C32] hover:underline"
                    >
                      Forgot password?
                    </button>
                  )}
                </div>
                <div className="relative">
                  <KeyRound
                    className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5A1628]/50"
                    aria-hidden="true"
                  />
                  <input
                    id="auth-password"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimum 6 characters"
                    className="w-full rounded-lg border border-[#5A1628]/20 py-2 pl-9 pr-3 text-sm text-[#1E191B] focus:border-[#5A1628] focus:outline-none"
                  />
                </div>
              </div>
            )}

            {mode === "signup" && (
              <div>
                <label
                  htmlFor="auth-confirm-password"
                  className="mb-1 block text-xs font-semibold text-[#1E191B]"
                >
                  Confirm Password *
                </label>
                <input
                  id="auth-confirm-password"
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter password"
                  className="w-full rounded-lg border border-[#5A1628]/20 px-3 py-2 text-sm text-[#1E191B] focus:border-[#5A1628] focus:outline-none"
                />
              </div>
            )}

            {displayedError && (
              <div className="rounded-lg border border-[#B91C1C]/25 bg-[#FEF2F2] p-3 text-xs text-[#991B1B]">
                {displayedError}
              </div>
            )}

            {notice && (
              <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs font-medium text-emerald-800">
                {notice}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#5A1628] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#7A1C32] disabled:opacity-60"
            >
              {submitting && (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              )}
              <span>
                {mode === "signin" && "Sign In"}
                {mode === "signup" && "Create Account"}
                {mode === "forgot" && "Send Reset Email"}
              </span>
            </button>

            {mode === "forgot" && (
              <button
                type="button"
                onClick={() => switchMode("signin")}
                className="w-full text-center text-xs font-medium text-[#5A1628] hover:underline"
              >
                Back to Sign In
              </button>
            )}
          </form>
        </div>
      </div>
    </div>
  );
}
