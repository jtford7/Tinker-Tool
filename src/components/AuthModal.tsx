import { useState } from "react";
import type { useAuth } from "../hooks/useAuth";
import { useEscapeKey } from "../hooks/useEscapeKey";

interface AuthModalProps {
  auth: ReturnType<typeof useAuth>;
  onClose: () => void;
}

/** Sign in / sign up, toggled from the same form — a golfer without an account yet doesn't need to
 *  find a separate "create account" page. Signing in (or up) doesn't lose anything: guest data on
 *  this browser gets copied into the new account once (see useSavedSessions), it's never wiped. */
export function AuthModal({ auth, onClose }: AuthModalProps) {
  const [mode, setMode] = useState<"sign-in" | "sign-up">("sign-in");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  useEscapeKey(onClose);

  async function handleSubmit() {
    setError(null);
    setInfo(null);
    setSubmitting(true);
    try {
      if (mode === "sign-in") {
        const err = await auth.signIn(email, password);
        if (err) {
          setError(err);
        } else {
          onClose();
        }
      } else {
        const err = await auth.signUp(email, password);
        if (err) {
          setError(err);
        } else {
          setInfo("Check your email to confirm your account, then sign in.");
        }
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="auth-modal-heading"
        className="w-full max-w-[400px] rounded-lg bg-[#faf9f6] p-6 sm:p-8"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-1 font-mono text-xs font-semibold uppercase tracking-wide text-[#1e4d36]">
          {mode === "sign-in" ? "Welcome back" : "Create an account"}
        </div>
        <h2 id="auth-modal-heading" className="mb-6 text-[22px] font-bold leading-tight tracking-tight text-[#1c1b18]">
          {mode === "sign-in" ? "Sign in" : "Sign up"} to save your sessions
        </h2>

        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            handleSubmit();
          }}
        >
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#1c1b18]">Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded border border-[#e5e2dc] bg-white px-3 py-2 text-sm text-[#1c1b18] focus:border-[#1e4d36] focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#1c1b18]">Password</label>
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded border border-[#e5e2dc] bg-white px-3 py-2 text-sm text-[#1c1b18] focus:border-[#1e4d36] focus:outline-none"
            />
          </div>

          {error && (
            <p className="rounded border border-red-300 bg-red-50 px-2 py-1.5 text-xs text-red-700">{error}</p>
          )}
          {info && (
            <p className="rounded border border-[rgba(30,77,54,0.35)] bg-[rgba(30,77,54,0.08)] px-2 py-1.5 text-xs text-[#1e4d36]">
              {info}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50"
            style={{ background: "var(--cat-driver)" }}
          >
            {submitting ? "…" : mode === "sign-in" ? "Sign in" : "Sign up"}
          </button>
        </form>

        <p className="mt-4 text-center text-xs text-[rgba(28,27,24,0.55)]">
          {mode === "sign-in" ? "New here?" : "Already have an account?"}{" "}
          <button
            type="button"
            onClick={() => {
              setMode(mode === "sign-in" ? "sign-up" : "sign-in");
              setError(null);
              setInfo(null);
            }}
            className="font-semibold text-[#1e4d36] underline underline-offset-[3px]"
          >
            {mode === "sign-in" ? "Sign up" : "Sign in"}
          </button>
        </p>

        <button
          type="button"
          onClick={onClose}
          className="mt-6 w-full text-center text-xs text-[rgba(28,27,24,0.5)] underline underline-offset-[3px]"
        >
          Continue as guest
        </button>
      </div>
    </div>
  );
}
