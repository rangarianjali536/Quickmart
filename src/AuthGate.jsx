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
  const [showProfile, setShowProfile] = useState(false);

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
      setMessage("Email confirm karo, phir login karo.");

    setBusy(false);
  }

  if (loading) return <p className="p-10 text-center">Loading...</p>;

  if (session) {
    const user = session.user;
    const date = (value) => new Date(value).toLocaleString("en-IN");

    return (
      <>
        {children}

        <button
          onClick={() => setShowProfile(!showProfile)}
          className="fixed bottom-4 left-4 z-50 rounded-full bg-green-700 px-5 py-3 font-bold text-white shadow-lg"
        >
          👤 Profile
        </button>

        {showProfile && (
          <div className="fixed bottom-20 left-4 z-50 w-72 rounded-2xl border bg-white p-4 text-sm text-black shadow-xl">
            <h2 className="mb-2 text-lg font-bold">Meri Profile</h2>
            <p className="mb-1 break-all"><b>Email:</b> {user.email}</p>
            <p className="mb-1"><b>Account bana:</b> {date(user.created_at)}</p>
            <p className="mb-3"><b>Last login:</b> {date(user.last_sign_in_at)}</p>
            <button
              onClick={() => { setShowProfile(false); supabase.auth.signOut(); }}
              className="w-full rounded-lg bg-red-600 py-2 font-bold text-white"
            >
              Logout
            </button>
          </div>
        )}
      </>
    );
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-green-50 p-4">
      <form onSubmit={handleSubmit} className="w-full max-w-sm rounded-2xl bg-white p-6 text-black shadow-lg">
        <h1 className="mb-1 text-3xl font-extrabold text-green-700">QuickMart</h1>
        <p className="mb-4">{isSignup ? "Naya account banao" : "Login karo"}</p>

        <input type="email" required placeholder="Email" value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="mb-3 w-full rounded-lg border p-3" />

        <input type="password" required minLength={6} placeholder="Password (kam se kam 6)"
          value={password} onChange={(e) => setPassword(e.target.value)}
          className="mb-3 w-full rounded-lg border p-3" />

        {message && <p className="mb-3 text-sm text-red-600">{message}</p>}

        <button disabled={busy} className="w-full rounded-lg bg-green-700 p-3 font-bold text-white">
          {busy ? "Ruko..." : isSignup ? "Sign Up" : "Login"}
        </button>

        <button type="button" onClick={() => { setIsSignup(!isSignup); setMessage(""); }}
          className="mt-3 w-full text-sm text-green-700 underline">
          {isSignup ? "Account hai? Login karo" : "Naye ho? Sign Up karo"}
        </button>
      </form>
    </div>
  );
}