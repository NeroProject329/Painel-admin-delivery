"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useParams } from "next/navigation";
import { apiFetch } from "@/lib/api";
import type { CategoryDTO, ProductDTO, StoreDTO } from "@/lib/types";
import ProductForm from "@/components/forms/ProductForm";

function getParam(v: string | string[] | undefined) {
  if (!v) return "";
  return Array.isArray(v) ? v[0] : v;
}

function moneyBRL(cents: number) {
  const v = (Number(cents || 0) / 100).toFixed(2).replace(".", ",");
  return `R$ ${v}`;
}

export default function StoreProductsPage() {
  const params = useParams<{ storeId: string }>();
  const storeId = getParam(params?.storeId);

  const [store, setStore] = useState<StoreDTO | null>(null);
  const [cats, setCats] = useState<CategoryDTO[]>([]);
  const [items, setItems] = useState<ProductDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState<string | null>(null);

  const [q, setQ] = useState("");
  const [activeFilter, setActiveFilter] = useState<"all" | "active" | "inactive">("all");
  const [categoryFilter, setCategoryFilter] = useState<string>(""); // id

  const [openModal, setOpenModal] = useState(false);
  const [mode, setMode] = useState<"create" | "edit">("create");
  const [editing, setEditing] = useState<ProductDTO | null>(null);

  async function loadAll() {
    if (!storeId) return;
    setErr(null);

    try {
      const [s, c] = await Promise.all([
        apiFetch<StoreDTO>(`/admin/stores/${storeId}`, { method: "GET" }),
        apiFetch<CategoryDTO[]>(`/admin/stores/${storeId}/categories`, { method: "GET" }),
      ]);

      setStore(s);
      setCats(c);

      await loadProducts(storeId, q, activeFilter, categoryFilter);
    } catch (e: any) {
      setErr(e?.message || "Falha ao carregar produtos");
    } finally {
      setLoading(false);
    }
  }

  async function loadProducts(
    sid: string,
    qq: string,
    af: "all" | "active" | "inactive",
    catId: string
  ) {
    const qs = new URLSearchParams();

    if (qq.trim()) qs.set("q", qq.trim());
    if (af !== "all") qs.set("active", af === "active" ? "true" : "false");
    if (catId) qs.set("categoryId", catId);

    const url = `/admin/stores/${sid}/products${qs.toString() ? `?${qs.toString()}` : ""}`;
    const list = await apiFetch<ProductDTO[]>(url, { method: "GET" });
    setItems(list);
  }

  useEffect(() => {
    loadAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [storeId]);

  async function applyFilters() {
    if (!storeId) return;
    setErr(null);
    try {
      await loadProducts(storeId, q, activeFilter, categoryFilter);
    } catch (e: any) {
      setErr(e?.message || "Falha ao filtrar produtos");
    }
  }

  function openCreate() {
    setMode("create");
    setEditing(null);
    setOpenModal(true);
  }

  function openEdit(p: ProductDTO) {
    setMode("edit");
    setEditing(p);
    setOpenModal(true);
  }

  function onSaved(p: ProductDTO) {
    if (mode === "create") {
      setItems((prev) => [p, ...prev]);
    } else {
      setItems((prev) => prev.map((x) => (x.id === p.id ? p : x)));
    }
  }

  async function remove(p: ProductDTO) {
    if (!confirm(`Excluir produto "${p.name}"?`)) return;
    setErr(null);

    const prev = items;
    setItems((cur) => cur.filter((x) => x.id !== p.id));

    try {
      await apiFetch<{ ok: true }>(`/admin/stores/${storeId}/products/${p.id}`, {
        method: "DELETE",
      });
    } catch (e: any) {
      setItems(prev);
      setErr(e?.message || "Falha ao excluir produto");
    }
  }

  const catNameById = useMemo(() => {
    const map = new Map<string, string>();
    cats.forEach((c) => map.set(c.id, c.name));
    return map;
  }, [cats]);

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
        <div className="text-sm text-zinc-400">Carregando produtos...</div>
      </main>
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
            Produtos — {store?.name || storeId}
          </h1>
          <p className="text-sm text-zinc-400">
            CRUD + imagens + preview do card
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
        <div className="flex flex-col md:flex-row gap-2 w-full">
          <input
            className="w-full md:w-80 rounded-xl bg-zinc-900/60 border border-white/10 px-3 py-2 outline-none focus:border-white/20"
            placeholder="Buscar (nome/descrição)..."
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />

          <select
            className="w-full md:w-52 rounded-xl bg-zinc-900/60 border border-white/10 px-3 py-2 outline-none focus:border-white/20"
            value={activeFilter}
            onChange={(e) => setActiveFilter(e.target.value as any)}
          >
            <option value="all">Todos</option>
            <option value="active">Somente ativos</option>
            <option value="inactive">Somente inativos</option>
          </select>

          <select
            className="w-full md:w-60 rounded-xl bg-zinc-900/60 border border-white/10 px-3 py-2 outline-none focus:border-white/20"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
          >
            <option value="">Todas categorias</option>
            {cats
              .slice()
              .sort((a, b) => a.order - b.order)
              .map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} {c.active ? "" : "(inativa)"}
                </option>
              ))}
          </select>

          <button
            onClick={applyFilters}
            className="rounded-xl border border-white/10 bg-white/5 px-4 py-2 hover:bg-white/10"
          >
            Filtrar
          </button>
        </div>

        <button
          onClick={openCreate}
          className="rounded-xl bg-white text-zinc-950 font-medium px-4 py-2 hover:bg-zinc-100"
        >
          Novo produto
        </button>
      </div>

      <div className="rounded-2xl border border-white/10 bg-white/5 overflow-hidden">
        <div className="grid grid-cols-[70px_1fr_140px_120px_220px] gap-2 px-4 py-3 text-xs text-zinc-400 border-b border-white/10">
          <div>Foto</div>
          <div>Produto</div>
          <div>Categoria</div>
          <div>Preço</div>
          <div className="text-right">Ações</div>
        </div>

        {items.length === 0 ? (
          <div className="p-4 text-sm text-zinc-400">Nenhum produto.</div>
        ) : (
          items.map((p) => {
            const img = (p.images || [])[0];
            const catName = p.categoryId ? catNameById.get(p.categoryId) : "—";
            return (
              <div
                key={p.id}
                className="grid grid-cols-[70px_1fr_140px_120px_220px] gap-2 px-4 py-3 border-b border-white/10 last:border-b-0 items-center"
              >
                <div className="h-12 w-12 rounded-xl border border-white/10 bg-zinc-900/40 overflow-hidden flex items-center justify-center">
                  {img ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={img} alt="" className="h-full w-full object-cover" />
                  ) : (
                    <span className="text-[10px] text-zinc-500">—</span>
                  )}
                </div>

                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <div className="font-semibold truncate">{p.name}</div>

                    {p.featured ? (
                      <span className="text-[10px] px-2 py-1 rounded-full border border-amber-500/30 bg-amber-500/10 text-amber-200">
                        Destaque
                      </span>
                    ) : null}

                    <span
                      className={[
                        "text-[10px] px-2 py-1 rounded-full border",
                        p.active
                          ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-200"
                          : "border-zinc-500/30 bg-zinc-500/10 text-zinc-200",
                      ].join(" ")}
                    >
                      {p.active ? "Ativo" : "Inativo"}
                    </span>
                  </div>
                  <div className="text-xs text-zinc-400 truncate">
                    {p.sizeLabel ? `${p.sizeLabel} • ` : ""}{p.description || ""}
                  </div>
                </div>

                <div className="text-sm text-zinc-200 truncate">{catName || "—"}</div>

                <div className="text-sm">
                  <div className="font-semibold">{moneyBRL(p.priceCents)}</div>
                  {p.compareAtCents ? (
                    <div className="text-xs text-zinc-400 line-through">
                      {moneyBRL(p.compareAtCents)}
                    </div>
                  ) : null}
                </div>

                <div className="flex justify-end gap-2">
                  <button
                    onClick={() => openEdit(p)}
                    className="rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm hover:bg-white/10"
                  >
                    Editar
                  </button>
                  <button
                    onClick={() => remove(p)}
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

      <ProductForm
        open={openModal}
        mode={mode}
        storeId={storeId}
        categories={cats}
        initial={editing}
        onClose={() => setOpenModal(false)}
        onSaved={onSaved}
      />
    </section>
  );
}