"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { authMe } from "@/lib/auth";
import { apiFetch } from "@/lib/api";
import type { AuthUser, StoreDTO } from "@/lib/types";

export default function CategoriesChooserPage() {
  const router = useRouter();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [stores, setStores] = useState<StoreDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;

    (async () => {
      try {
        const me = await authMe();
        if (!mounted) return;
        setUser(me.user);

        // SUPER_ADMIN: precisa buscar todas as stores
        if (me.user.role === "SUPER_ADMIN") {
          const all = await apiFetch<StoreDTO[]>("/admin/stores", { method: "GET" });
          if (!mounted) return;
          setStores(all);

          if (all.length === 1) router.replace(`/stores/${all[0].id}/categories`);
        } else {
          // STORE_ADMIN: /me já vem com stores básicas, mas aqui queremos StoreDTO completo?
          // Pra M2 basta id+name; então montamos uma lista simples.
          const basic = me.user.stores.map((s) => ({
            id: s.id,
            name: s.name,
            domains: [],
            logoUrl: "",
            bannerUrl: "",
            deliveryFeeCents: 0,
            minOrderCents: 0,
            etaMin: 0,
            etaMax: 0,
            isActive: true,
          })) as StoreDTO[];

          setStores(basic);

          if (basic.length === 1) router.replace(`/stores/${basic[0].id}/categories`);
        }
      } catch (e: any) {
        setErr(e?.message || "Falha ao carregar lojas");
      } finally {
        if (mounted) setLoading(false);
      }
    })();

    return () => {
      mounted = false;
    };
  }, [router]);

  const filtered = useMemo(() => {
    const qq = q.trim().toLowerCase();
    if (!qq) return stores;
    return stores.filter((s) => s.name.toLowerCase().includes(qq));
  }, [q, stores]);

  if (loading) {
    return (
      <main className="min-h-[60vh] grid place-items-center">
        <div className="text-sm text-zinc-400">Carregando...</div>
      </main>
    );
  }

  return (
    <section className="space-y-4">
      <div className="flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Categorias</h1>
          <p className="text-sm text-zinc-400">
            Escolha uma loja para gerenciar as categorias.
          </p>
        </div>

        <input
          className="w-full md:w-72 rounded-xl bg-zinc-900/60 border border-white/10 px-3 py-2 outline-none focus:border-white/20"
          placeholder="Buscar loja..."
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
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
            href={`/stores/${s.id}/categories`}
            className="rounded-2xl border border-white/10 bg-white/5 p-4 hover:bg-white/10 transition"
          >
            <div className="text-lg font-semibold">{s.name}</div>
            <div className="mt-1 text-xs text-zinc-400">
              Clique para abrir categorias
            </div>
          </Link>
        ))}
      </div>

      {user?.role === "SUPER_ADMIN" && stores.length === 0 ? (
        <div className="text-sm text-zinc-400">
          Nenhuma loja cadastrada ainda. Crie em{" "}
          <Link href="/stores" className="underline text-zinc-200">
            Lojas
          </Link>
          .
        </div>
      ) : null}
    </section>
  );
}