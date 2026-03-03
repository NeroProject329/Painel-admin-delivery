"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ApiError } from "@/lib/api";
import { authLogin } from "@/lib/auth";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    setLoading(true);

    try {
      await authLogin(email, password);

      // ✅ cookie wl_token setado pelo backend
      // rota "/" está dentro do grupo (admin)
      router.replace("/");
    } catch (e) {
      setErr(e instanceof ApiError ? e.message : "Falha no login");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen grid place-items-center bg-zinc-950 text-zinc-50 px-4">
      <div className="w-full max-w-md rounded-2xl border border-white/10 bg-white/5 p-6">
        <h1 className="text-xl font-semibold">Entrar no painel</h1>
        <p className="mt-1 text-sm text-zinc-400">
          Use seu e-mail e senha do admin.
        </p>

        <form onSubmit={onSubmit} className="mt-6 space-y-3">
          <div>
            <label className="text-sm text-zinc-300">E-mail</label>
            <input
              className="mt-1 w-full rounded-xl bg-zinc-900/60 border border-white/10 px-3 py-2 outline-none focus:border-white/20"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              type="email"
              autoComplete="email"
              placeholder="admin@empresa.com"
              required
            />
          </div>

          <div>
            <label className="text-sm text-zinc-300">Senha</label>
            <input
              className="mt-1 w-full rounded-xl bg-zinc-900/60 border border-white/10 px-3 py-2 outline-none focus:border-white/20"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              type="password"
              autoComplete="current-password"
              placeholder="••••••••"
              required
            />
          </div>

          {err ? (
            <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-200">
              {err}
            </div>
          ) : null}

          <button
            disabled={loading}
            className="w-full rounded-xl bg-white text-zinc-950 font-medium py-2 hover:bg-zinc-100 disabled:opacity-60"
          >
            {loading ? "Entrando..." : "Entrar"}
          </button>
        </form>
      </div>
    </main>
  );
}