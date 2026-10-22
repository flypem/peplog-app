import React, { useState } from "react";
import { supabase } from "./lib/supabaseClient";
import { Mail } from "lucide-react";

// Returns the age in whole years for a YYYY-MM-DD string, or null if invalid.
// Compares date parts directly so time zones can't shift the result.
function ageFromDob(dob) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dob || "");
  if (!m) return null;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const now = new Date();
  let age = now.getFullYear() - y;
  const hadBirthday =
    now.getMonth() + 1 > mo || (now.getMonth() + 1 === mo && now.getDate() >= d);
  if (!hadBirthday) age -= 1;
  return age;
}

const inputStyle = { border: "1px solid #DEDBD2", outline: "none" };
const inputClass = "w-full px-3 py-3 rounded-xl text-sm";

export default function Auth({ onBack } = {}) {
  const [mode, setMode] = useState("signin"); // "signin" | "signup"
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [dob, setDob] = useState("");
  const [is18, setIs18] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  function switchMode(next) {
    setMode(next);
    setError("");
  }

  async function submit(e) {
    e.preventDefault();
    setError("");

    if (mode === "signup") {
      if (!name.trim()) return setError("Please enter your name.");
      const age = ageFromDob(dob);
      if (age === null || age < 0 || age > 120) return setError("Please enter a valid birth date.");
      if (!is18) return setError("Please confirm that you are 18 or older.");
      if (age < 18) return setError("You must be 18 or older to use Flyptide.");
    }

    setLoading(true);
    const options =
      mode === "signup"
        ? {
            emailRedirectTo: window.location.origin,
            data: {
              full_name: name.trim(),
              birth_date: dob,
              age_confirmed_at: new Date().toISOString(),
            },
          }
        : {
            emailRedirectTo: window.location.origin,
            shouldCreateUser: false, // sign in must never create an account
          };

    const { error } = await supabase.auth.signInWithOtp({ email, options });
    setLoading(false);

    if (error) {
      if (mode === "signin" && /signups? not allowed|not found/i.test(error.message)) {
        setError("No account found for that email. Tap \"Create account\" to sign up.");
      } else {
        setError(error.message);
      }
    } else {
      setSent(true);
    }
  }

  const tabStyle = (active) => ({
    background: active ? "#127D77" : "transparent",
    color: active ? "#fff" : "#6B7680",
    border: active ? "1px solid #127D77" : "1px solid #DEDBD2",
  });

  return (
    <div className="min-h-screen flex items-center justify-center px-6" style={{ background: "#FAFAF8" }}>
      <div className="w-full max-w-sm">
        {onBack && (
          <button
            onClick={onBack}
            className="text-xs mb-4"
            style={{ color: "#8A9299" }}
          >
            ← Back
          </button>
        )}
        <div className="flex items-center gap-2 mb-6 justify-center">
          <img src="/logo-mark.png" alt="Flyptide" width={32} height={32} />
          <h1 className="text-xl font-semibold" style={{ color: "#1C2B33" }}>Flyptide</h1>
        </div>

        {sent ? (
          <div className="text-center text-sm" style={{ color: "#6B7680" }}>
            <Mail size={28} className="mx-auto mb-3" color="#127D77" />
            Check <strong>{email}</strong> for a sign-in link.
          </div>
        ) : (
          <>
            <div className="flex gap-2 mb-4">
              <button
                type="button"
                onClick={() => switchMode("signin")}
                className="flex-1 py-2 rounded-xl text-sm font-medium"
                style={tabStyle(mode === "signin")}
              >
                Sign in
              </button>
              <button
                type="button"
                onClick={() => switchMode("signup")}
                className="flex-1 py-2 rounded-xl text-sm font-medium"
                style={tabStyle(mode === "signup")}
              >
                Create account
              </button>
            </div>

            <form onSubmit={submit} className="space-y-3">
              {mode === "signup" && (
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Your name"
                  autoComplete="name"
                  className={inputClass}
                  style={inputStyle}
                />
              )}
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className={inputClass}
                style={inputStyle}
              />
              {mode === "signup" && (
                <>
                  <label className="block text-[11px]" style={{ color: "#8A9299" }}>
                    Birth date
                    <input
                      type="date"
                      required
                      value={dob}
                      onChange={(e) => setDob(e.target.value)}
                      max={new Date().toISOString().slice(0, 10)}
                      className={inputClass + " mt-1"}
                      style={inputStyle}
                    />
                  </label>
                  <label className="flex items-start gap-2 text-xs" style={{ color: "#6B7680" }}>
                    <input
                      type="checkbox"
                      checked={is18}
                      onChange={(e) => setIs18(e.target.checked)}
                      className="mt-0.5"
                    />
                    <span>I am 18 years of age or older.</span>
                  </label>
                </>
              )}
              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 rounded-xl font-medium text-white text-sm"
                style={{ background: "#127D77" }}
              >
                {loading
                  ? "Sending…"
                  : mode === "signup"
                  ? "Create account"
                  : "Send sign-in link"}
              </button>
              {error && <p className="text-xs text-center" style={{ color: "#B54444" }}>{error}</p>}
              <p className="text-[11px] text-center" style={{ color: "#8A9299" }}>
                No password needed — we'll email you a one-time link.
              </p>
              <p className="text-[10px] text-center" style={{ color: "#B7BEC4" }}>
                By continuing you agree to our{" "}
                <a href="/terms" className="underline">Terms</a> and{" "}
                <a href="/privacy" className="underline">Privacy Policy</a>.
              </p>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
