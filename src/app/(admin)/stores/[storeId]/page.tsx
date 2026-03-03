"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { apiFetch } from "@/lib/api";
import type { StoreDTO } from "@/lib/types";
import StoreForm from "@/components/forms/StoreForm";
import PixGoForm from "@/components/forms/PixGoForm";

function getParam(v: string | string[] | undefined) {
  if (!v) return "";
  return Array.isArray(v) ? v[0] : v;
}

export default function StoreConfigPage() {
  const params = useParams<{ storeId: string }>();
  const storeId = getParam(params?.storeId);

  const [store, setStore] = useState<StoreDTO | null>(null);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState<string | null>(null);

  const [tab, setTab] = useState<"config" | "pixgo">("config");

  useEffect(() => {
    let mounted = true;

    async function load() {
      if (!storeId) return;

      try {
        const s = await apiFetch<StoreDTO>(`/admin/stores/${storeId}`, { method: "GET" });
        if (!mounted) return;
        setStore(s);
      } catch (e: any) {
        if (!mounted) return;
        setErr(e?.message || "Falha ao carregar loja");
      } finally {
        if (mounted) setLoading(false);
      }
    }

    load();
    return () => {
      mounted = false;
    };
  }, [storeId]);

  if (!storeId) {
    return (
      <section className="space-y-3">
        <Link href="/stores" className="text-sm text-zinc-300 hover:text-white">← Voltar</Link>
        <div className="rounded-2xl border border-white/10 bg-white/5 p-4 text-sm text-zinc-300">
          Carregando rota da loja...
        </div>
      </section>
    );
  }

  if (loading) {
    return (
      <main className="min-h-[50vh] grid place-items-center">
        <div className="text-sm text-zinc-400">Carregando loja...</div>
      </main>
    );
  }

  if (err || !store) {
    return (
      <section className="space-y-3">
        <Link href="/stores" className="text-sm text-zinc-300 hover:text-white">← Voltar</Link>
        <div className="rounded-2xl border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-200">
          {err || "Loja não encontrada"}
        </div>
      </section>
    );
  }

  return (
    <section className="space-y-4">
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div>
          <Link href="/stores" className="text-sm text-zinc-300 hover:text-white">← Voltar para lojas</Link>
          <h1 className="mt-2 text-2xl font-semibold">{store.name}</h1>
          <p className="text-sm text-zinc-400">ID: {store.id}</p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link href={`/stores/${store.id}`} className="rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm hover:bg-white/10">Config</Link>
          <Link href={`/stores/${store.id}/categories`} className="rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm hover:bg-white/10">Categorias</Link>
          <Link href={`/stores/${store.id}/products`} className="rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm hover:bg-white/10">Produtos</Link>
          <Link href={`/stores/${store.id}/orders`} className="rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm hover:bg-white/10">Pedidos</Link>
        </div>
      </div>

      {/* Tabs internas: Config / PixGo */}
      <div className="flex gap-2">
        <button
          onClick={() => setTab("config")}
          className={[
            "rounded-xl px-3 py-2 text-sm border",
            tab === "config" ? "bg-white text-zinc-950 border-white" : "bg-white/5 text-zinc-200 border-white/10 hover:bg-white/10",
          ].join(" ")}
        >
          Configurações
        </button>

        <button
          onClick={() => setTab("pixgo")}
          className={[
            "rounded-xl px-3 py-2 text-sm border",
            tab === "pixgo" ? "bg-white text-zinc-950 border-white" : "bg-white/5 text-zinc-200 border-white/10 hover:bg-white/10",
          ].join(" ")}
        >
          Integrações → PixGo
        </button>
      </div>

      {tab === "config" ? (
        <StoreForm store={store} onSaved={setStore} />
      ) : (
        <PixGoForm storeId={store.id} />
      )}
    </section>
  );
}