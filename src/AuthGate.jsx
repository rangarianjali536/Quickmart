import { useEffect, useState } from "react";
import { supabase } from "./supabaseClient";

export default function AuthGate({ children }) {
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isSignup, setIsSignup] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession);
      setLoading(false);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  async function handleSubmit(e) {
    e.preventDefault();
    setBusy(true);
    setMessage("");

    const { data, error } = isSignup
      ? await supabase.auth.signUp({ email, password })
      : await supabase.auth.signInWithPassword({ email, password });

    if (error) setMessage(error.message);
    else if (isSignup && !data.session)
      setMessage("Please confirm your email, then log in.");

    setBusy(false);
  }

  // Opens the Account page using the header button
  function openAccount() {
    [...document.querySelectorAll("header button")]
      .find((b) => b.textContent.trim() === "Account")
      ?.click();
  }

  if (loading) return <p className="p-10 text-center">Loading...</p>;

  if (session) {
    return (
      <>
        {children}
        <button
          onClick={openAccount}
          className="fixed bottom-4 left-4 z-10 rounded-full bg-green-700 px-5 py-3 font-bold text-white shadow-lg"
        >
          👤 Profile
        </button>
      </>
    );
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-green-50 p-4">
      <form onSubmit={handleSubmit} className="w-full max-w-sm rounded-2xl bg-white p-6 text-black shadow-lg">
        <h1 className="mb-1 text-3xl font-extrabold text-green-700">QuickMart</h1>
        <p className="mb-4">{isSignup ? "Create a new account" : "Log in to continue"}</p>

        <input type="email" required placeholder="Email" value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="mb-3 w-full rounded-lg border p-3" />

        <input type="password" required minLength={6} placeholder="Password (at least 6 characters)"
          value={password} onChange={(e) => setPassword(e.target.value)}
          className="mb-3 w-full rounded-lg border p-3" />

        {message && <p className="mb-3 text-sm text-red-600">{message}</p>}

        <button disabled={busy} className="w-full rounded-lg bg-green-700 p-3 font-bold text-white">
          {busy ? "Please wait..." : isSignup ? "Sign Up" : "Login"}
        </button>

        <button type="button" onClick={() => { setIsSignup(!isSignup); setMessage(""); }}
          className="mt-3 w-full text-sm text-green-700 underline">
          {isSignup ? "Have an account? Login" : "New here? Sign Up"}
        </button>
      </form>
    </div>
  );
}