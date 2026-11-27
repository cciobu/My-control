"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [fullName, setFullName] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [loading, setLoading] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    setMessage("");
    setLoading(true);
    const supabase = createClient();
    if (!supabase) {
      setError("Configurați mai întâi variabilele Supabase din fișierul .env.local.");
      setLoading(false);
      return;
    }
    if (mode === "signup") {
      const { data, error: authError } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: { full_name: fullName.trim() },
          emailRedirectTo: `${window.location.origin}/login`,
        },
      });
      setLoading(false);
      if (authError) setError(authError.message);
      else if (data.session) router.push("/dashboard");
      else setMessage("Contul a fost creat. Verifică emailul pentru confirmare, apoi autentifică-te.");
      return;
    }
    const { error: authError } = await supabase.auth.signInWithPassword({ email, password });
    setLoading(false);
    if (authError) setError(authError.message);
    else router.push("/dashboard");
  }

  return (
    <main className="login-page">
      <form className="login-card" onSubmit={submit}>
        <div className="brand-mark">MC</div>
        <h1>MY CONTROL</h1>
        <p>{mode === "login" ? "Autentificare securizată" : "Creează un cont MY CONTROL"}</p>
        {mode === "signup" && <label>Nume complet<input autoComplete="name" value={fullName} onChange={(event) => setFullName(event.target.value)} required /></label>}
        <label>Email<input type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} required /></label>
        <label>Parolă<input type="password" autoComplete={mode === "login" ? "current-password" : "new-password"} minLength={6} value={password} onChange={(event) => setPassword(event.target.value)} required /></label>
        {error && <div className="form-error">{error}</div>}
        {message && <div className="storage-notice" role="status">{message}</div>}
        <button className="button primary" disabled={loading}>{loading ? (mode === "login" ? "Se autentifică..." : "Se creează contul...") : (mode === "login" ? "Intră în cont" : "Creează cont")}</button>
        <button type="button" className="button secondary" onClick={() => { setMode(mode === "login" ? "signup" : "login"); setError(""); setMessage(""); }}>
          {mode === "login" ? "Nu ai cont? Creează unul" : "Ai deja cont? Autentifică-te"}
        </button>
      </form>
    </main>
  );
}
