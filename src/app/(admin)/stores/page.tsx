"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { authMe } from "@/lib/auth";
import { apiFetch } from "@/lib/api";
import type { AuthUser, StoreDTO } from "@/lib/types";

export default function StoresPage() {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [stores, setStores] = useState<StoreDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");
  const [err, setErr] = useState<string | null>(null);

  // modal create (SUPER_ADMIN)
  const [openCreate, setOpenCreate] = useState(false);
  const [newName, setNewName] = useState("");
  const [newDomains, setNewDomains] = useState("");
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    let mounted = true;

    (async () => {
      try {
        const me = await authMe();
        const list = await apiFetch<StoreDTO[]>("/admin/stores", { method: "GET" });

        if (!mounted) return;
        setUser(me.user);
        setStores(list);
      } catch (e: any) {
        setErr(e?.message || "Falha ao carregar lojas");
      } finally {
        if (mounted) setLoading(false);
      }
    })();

    return () => {
      mounted = false;
    };
  }, []);

  const filtered = useMemo(() => {
    const qq = q.trim().toLowerCase();
    if (!qq) return stores;
    return stores.filter((s) => {
      const text = `${s.name} ${(s.domains || []).join(" ")}`.toLowerCase();
      return text.includes(qq);
    });
  }, [q, stores]);

  async function createStore() {
    setCreating(true);
    setErr(null);
    try {
      const domains = newDomains
        .split(/[\n,]+/g)
        .map((x) => x.trim())
        .filter(Boolean);

      const created = await apiFetch<StoreDTO>("/admin/stores", {
        method: "POST",
        json: { name: newName.trim(), domains },
      });

      setStores((prev) => [created, ...prev]);
      setOpenCreate(false);
      setNewName("");
      setNewDomains("");
    } catch (e: any) {
      setErr(e?.message || "Falha ao criar loja");
    } finally {
      setCreating(false);
    }
  }

  if (loading) {
    return (
      <main className="min-h-[60vh] grid place-items-center">
        <div className="text-sm text-zinc-400">Carregando lojas...</div>
      </main>
    );
  }

  return (
    <section className="space-y-4">
      <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Lojas</h1>
          <p className="text-sm text-zinc-400">
            SUPER_ADMIN vê todas. STORE_ADMIN vê só as próprias lojas.
          </p>
        </div>

        <div className="flex gap-2">
          <input
            className="w-full md:w-72 rounded-xl bg-zinc-900/60 border border-white/10 px-3 py-2 outline-none focus:border-white/20"
            placeholder="Buscar por nome/domínio..."
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />

          {user?.role === "SUPER_ADMIN" ? (
            <button
              onClick={() => setOpenCreate(true)}
              className="rounded-xl bg-white text-zinc-950 font-medium px-4 py-2 hover:bg-zinc-100"
            >
              Nova loja
            </button>
          ) : null}
        </div>
      </div>

      {err ? (
        <div className="rounded-2xl border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-200">
          {err}
        </div>
      ) : null}

      <div className="grid gap-3 md:grid-cols-2">
        {filtered.map((s) => (
          <Link
            key={s.id}
            href={`/stores/${s.id}`}
            className="rounded-2xl border border-white/10 bg-white/5 p-4 hover:bg-white/10 transition"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="text-lg font-semibold">{s.name}</div>
                <div className="mt-1 text-xs text-zinc-400">
                  {(s.domains || []).slice(0, 2).join(" · ") || "Sem domínios"}
                </div>
              </div>

              <span
                className={[
                  "text-xs px-2 py-1 rounded-full border",
                  s.isActive
                    ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-200"
                    : "border-zinc-500/30 bg-zinc-500/10 text-zinc-200",
                ].join(" ")}
              >
                {s.isActive ? "Ativa" : "Inativa"}
              </span>
            </div>

            <div className="mt-3 grid grid-cols-3 gap-2 text-xs text-zinc-300">
              <div className="rounded-xl border border-white/10 bg-zinc-900/40 p-2">
                <div className="text-zinc-400">Taxa</div>
                <div>R$ {(s.deliveryFeeCents / 100).toFixed(2)}</div>
              </div>
              <div className="rounded-xl border border-white/10 bg-zinc-900/40 p-2">
                <div className="text-zinc-400">Mínimo</div>
                <div>R$ {(s.minOrderCents / 100).toFixed(2)}</div>
              </div>
              <div className="rounded-xl border border-white/10 bg-zinc-900/40 p-2">
                <div className="text-zinc-400">Tempo</div>
                <div>{s.etaMin}-{s.etaMax}m</div>
              </div>
            </div>
          </Link>
        ))}
      </div>

      {/* Modal create */}
      {openCreate ? (
        <div className="fixed inset-0 z-50 bg-black/70 grid place-items-center p-4">
          <div className="w-full max-w-lg rounded-2xl border border-white/10 bg-zinc-950 p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="text-lg font-semibold">Criar loja</div>
                <div className="text-sm text-zinc-400">Somente SUPER_ADMIN</div>
              </div>
              <button
                onClick={() => setOpenCreate(false)}
                className="text-zinc-300 hover:text-white"
              >
                ✕
              </button>
            </div>

            <div className="mt-4 space-y-3">
              <div>
                <label className="text-sm text-zinc-300">Nome</label>
                <input
                  className="mt-1 w-full rounded-xl bg-zinc-900/60 border border-white/10 px-3 py-2 outline-none focus:border-white/20"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="Zé Delivery"
                />
              </div>

              <div>
                <label className="text-sm text-zinc-300">Domínios (opcional)</label>
                <textarea
                  className="mt-1 w-full min-h-[90px] rounded-xl bg-zinc-900/60 border border-white/10 px-3 py-2 outline-none focus:border-white/20"
                  value={newDomains}
                  onChange={(e) => setNewDomains(e.target.value)}
                  placeholder="ze-delivery.com.br&#10;www.ze-delivery.com.br"
                />
              </div>

              <div className="flex gap-2 justify-end">
                <button
                  onClick={() => setOpenCreate(false)}
                  className="rounded-xl border border-white/10 bg-white/5 px-4 py-2 hover:bg-white/10"
                >
                  Cancelar
                </button>
                <button
                  disabled={creating || !newName.trim()}
                  onClick={createStore}
                  className="rounded-xl bg-white text-zinc-950 font-medium px-4 py-2 hover:bg-zinc-100 disabled:opacity-60"
                >
                  {creating ? "Criando..." : "Criar"}
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </section>
  );
}