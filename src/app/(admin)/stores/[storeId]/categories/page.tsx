"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useParams } from "next/navigation";
import { apiFetch } from "@/lib/api";
import type { CategoryDTO, StoreDTO } from "@/lib/types";
import CategoryForm from "@/components/forms/CategoryForm";

function getParam(v: string | string[] | undefined) {
  if (!v) return "";
  return Array.isArray(v) ? v[0] : v;
}

function arrayMove<T>(arr: T[], from: number, to: number) {
  const copy = arr.slice();
  const [item] = copy.splice(from, 1);
  copy.splice(to, 0, item);
  return copy;
}

export default function StoreCategoriesPage() {
  const params = useParams<{ storeId: string }>();
  const storeId = getParam(params?.storeId);

  const [store, setStore] = useState<StoreDTO | null>(null);
  const [cats, setCats] = useState<CategoryDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState<string | null>(null);

  const [q, setQ] = useState("");
  const [onlyActive, setOnlyActive] = useState(false);

  const [openModal, setOpenModal] = useState(false);
  const [mode, setMode] = useState<"create" | "edit">("create");
  const [editing, setEditing] = useState<CategoryDTO | null>(null);

  useEffect(() => {
    let mounted = true;

    async function load() {
      if (!storeId) return;

      try {
        const [s, list] = await Promise.all([
          apiFetch<StoreDTO>(`/admin/stores/${storeId}`, { method: "GET" }),
          apiFetch<CategoryDTO[]>(`/admin/stores/${storeId}/categories`, { method: "GET" }),
        ]);

        if (!mounted) return;
        setStore(s);
        setCats(list);
      } catch (e: any) {
        if (!mounted) return;
        setErr(e?.message || "Falha ao carregar categorias");
      } finally {
        if (mounted) setLoading(false);
      }
    }

    load();
    return () => {
      mounted = false;
    };
  }, [storeId]);

  const filtered = useMemo(() => {
    const qq = q.trim().toLowerCase();
    return cats.filter((c) => {
      if (onlyActive && !c.active) return false;
      if (!qq) return true;
      return c.name.toLowerCase().includes(qq);
    });
  }, [cats, q, onlyActive]);

  async function reorder(next: CategoryDTO[]) {
    // backend espera { orderedIds: ["id1","id2"...] }
    const orderedIds = next.map((c) => c.id);

    await apiFetch<{ ok: true }>(`/admin/stores/${storeId}/categories/reorder`, {
      method: "PATCH",
      json: { orderedIds },
    });
  }

  async function move(index: number, dir: -1 | 1) {
    const to = index + dir;
    if (to < 0 || to >= cats.length) return;

    const prev = cats;
    const next = arrayMove(cats, index, to).map((c, i) => ({ ...c, order: i }));

    setCats(next);

    try {
      await reorder(next);
    } catch (e: any) {
      setCats(prev); // rollback
      setErr(e?.message || "Falha ao reordenar");
    }
  }

  async function toggleActive(cat: CategoryDTO) {
    const prev = cats;
    const next = cats.map((c) => (c.id === cat.id ? { ...c, active: !c.active } : c));
    setCats(next);

    try {
      const updated = await apiFetch<CategoryDTO>(
        `/admin/stores/${storeId}/categories/${cat.id}`,
        { method: "PATCH", json: { active: !cat.active } }
      );
      setCats((cur) => cur.map((c) => (c.id === updated.id ? updated : c)));
    } catch (e: any) {
      setCats(prev);
      setErr(e?.message || "Falha ao atualizar status");
    }
  }

  async function remove(cat: CategoryDTO) {
    if (!confirm(`Excluir categoria "${cat.name}"?`)) return;

    setErr(null);
    const prev = cats;
    const next = cats.filter((c) => c.id !== cat.id).map((c, i) => ({ ...c, order: i }));
    setCats(next);

    try {
      await apiFetch<{ ok: true }>(
        `/admin/stores/${storeId}/categories/${cat.id}`,
        { method: "DELETE" }
      );

      // opcional, mas bom: normaliza os orders no backend depois do delete
      await reorder(next);
    } catch (e: any) {
      setCats(prev);
      setErr(e?.message || "Falha ao excluir categoria");
    }
  }

  function openCreate() {
    setMode("create");
    setEditing(null);
    setOpenModal(true);
  }

  function openEdit(cat: CategoryDTO) {
    setMode("edit");
    setEditing(cat);
    setOpenModal(true);
  }

  function onSaved(cat: CategoryDTO) {
    if (mode === "create") {
      const next = [...cats, cat].sort((a, b) => a.order - b.order || a.name.localeCompare(b.name));
      setCats(next);
      // garante ordem consistente depois do create
      reorder(next.map((c, i) => ({ ...c, order: i }))).catch(() => {});
    } else {
      setCats((cur) => cur.map((c) => (c.id === cat.id ? cat : c)));
    }
  }

  if (!storeId) {
    return (
      <section className="space-y-3">
        <Link href="/stores" className="text-sm text-zinc-300 hover:text-white">
          ← Voltar
        </Link>
        <div className="rounded-2xl border border-white/10 bg-white/5 p-4 text-sm text-zinc-300">
          Carregando rota...
        </div>
      </section>
    );
  }

  if (loading) {
    return (
      <main className="min-h-[60vh] grid place-items-center">
        <div className="text-sm text-zinc-400">Carregando categorias...</div>
      </main>
    );
  }

  if (err && !store) {
    return (
      <section className="space-y-3">
        <Link href="/stores" className="text-sm text-zinc-300 hover:text-white">
          ← Voltar para lojas
        </Link>
        <div className="rounded-2xl border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-200">
          {err}
        </div>
      </section>
    );
  }

  return (
    <section className="space-y-4">
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div>
          <Link href="/stores" className="text-sm text-zinc-300 hover:text-white">
            ← Voltar para lojas
          </Link>
          <h1 className="mt-2 text-2xl font-semibold">
            Categorias — {store?.name || storeId}
          </h1>
          <p className="text-sm text-zinc-400">
            Ordenação é por “order”. Use ↑ ↓ para ajustar.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link
            href={`/stores/${storeId}`}
            className="rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm hover:bg-white/10"
          >
            Config
          </Link>
          <Link
            href={`/stores/${storeId}/categories`}
            className="rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm hover:bg-white/10"
          >
            Categorias
          </Link>
          <Link
            href={`/stores/${storeId}/products`}
            className="rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm hover:bg-white/10"
          >
            Produtos
          </Link>
          <Link
            href={`/stores/${storeId}/orders`}
            className="rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm hover:bg-white/10"
          >
            Pedidos
          </Link>
        </div>
      </div>

      {err ? (
        <div className="rounded-2xl border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-200">
          {err}
        </div>
      ) : null}

      <div className="flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
        <div className="flex gap-2 w-full md:w-auto">
          <input
            className="w-full md:w-80 rounded-xl bg-zinc-900/60 border border-white/10 px-3 py-2 outline-none focus:border-white/20"
            placeholder="Buscar categoria..."
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />

          <button
            onClick={openCreate}
            className="rounded-xl bg-white text-zinc-950 font-medium px-4 py-2 hover:bg-zinc-100"
          >
            Nova categoria
          </button>
        </div>

        <label className="flex items-center gap-2 text-sm text-zinc-300 select-none">
          <input
            type="checkbox"
            className="h-4 w-4"
            checked={onlyActive}
            onChange={(e) => setOnlyActive(e.target.checked)}
          />
          Somente ativas
        </label>
      </div>

      <div className="rounded-2xl border border-white/10 bg-white/5 overflow-hidden">
        <div className="grid grid-cols-[70px_1fr_120px_220px] gap-2 px-4 py-3 text-xs text-zinc-400 border-b border-white/10">
          <div>Ordem</div>
          <div>Nome</div>
          <div>Status</div>
          <div className="text-right">Ações</div>
        </div>

        {filtered.length === 0 ? (
          <div className="p-4 text-sm text-zinc-400">Nenhuma categoria.</div>
        ) : (
          filtered.map((c) => {
            const idx = cats.findIndex((x) => x.id === c.id);
            return (
              <div
                key={c.id}
                className="grid grid-cols-[70px_1fr_120px_220px] gap-2 px-4 py-3 border-b border-white/10 last:border-b-0 items-center"
              >
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => move(idx, -1)}
                    className="rounded-lg border border-white/10 bg-zinc-900/40 px-2 py-1 text-xs hover:bg-white/10 disabled:opacity-40"
                    disabled={idx <= 0}
                    title="Subir"
                  >
                    ↑
                  </button>
                  <button
                    onClick={() => move(idx, 1)}
                    className="rounded-lg border border-white/10 bg-zinc-900/40 px-2 py-1 text-xs hover:bg-white/10 disabled:opacity-40"
                    disabled={idx >= cats.length - 1}
                    title="Descer"
                  >
                    ↓
                  </button>
                </div>

                <div className="font-medium">{c.name}</div>

                <button
                  onClick={() => toggleActive(c)}
                  className={[
                    "text-xs px-2 py-1 rounded-full border w-fit",
                    c.active
                      ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-200"
                      : "border-zinc-500/30 bg-zinc-500/10 text-zinc-200",
                  ].join(" ")}
                  title="Clique para alternar"
                >
                  {c.active ? "Ativa" : "Inativa"}
                </button>

                <div className="flex justify-end gap-2">
                  <button
                    onClick={() => openEdit(c)}
                    className="rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm hover:bg-white/10"
                  >
                    Editar
                  </button>
                  <button
                    onClick={() => remove(c)}
                    className="rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-200 hover:bg-red-500/20"
                  >
                    Excluir
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      <CategoryForm
        open={openModal}
        mode={mode}
        storeId={storeId}
        initial={editing}
        nextOrder={cats.length}
        onClose={() => setOpenModal(false)}
        onSaved={onSaved}
      />
    </section>
  );
}