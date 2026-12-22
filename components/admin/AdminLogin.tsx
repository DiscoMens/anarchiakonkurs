"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export default function AdminLogin({ configured }: { configured: boolean }) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const password = String(new FormData(e.currentTarget).get("password") ?? "");
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Nie udało się zalogować.");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Nie udało się zalogować.");
      setLoading(false);
    }
  }

  return (
    <form className="admin-login" onSubmit={onSubmit}>
      <h1 className="admin-login__title">Panel administratora</h1>
      {!configured && (
        <div className="alert alert--err">
          Panel jest wyłączony. Dodaj w pliku <code>.env.local</code> linię <code>ADMIN_PASSWORD=...</code> (min. 8
          znaków) i uruchom serwer ponownie.
        </div>
      )}
      <div className="field">
        <label htmlFor="password">Hasło</label>
        <input id="password" name="password" type="password" required autoComplete="current-password" autoFocus />
      </div>
      {error && <div className="alert alert--err">{error}</div>}
      <div>
        <button className="btn btn--red" type="submit" disabled={loading || !configured}>
          {loading ? "Logowanie..." : "Zaloguj"}
        </button>
      </div>
    </form>
  );
}
