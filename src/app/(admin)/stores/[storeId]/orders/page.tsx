"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useParams } from "next/navigation";
import { apiFetch } from "@/lib/api";
import type { OrderAdminDTO, OrderListItemDTO, StoreDTO } from "@/lib/types";

function getParam(v: string | string[] | undefined) {
  if (!v) return "";
  return Array.isArray(v) ? v[0] : v;
}

function moneyBRL(cents: number) {
  const v = (Number(cents || 0) / 100).toFixed(2).replace(".", ",");
  return `R$ ${v}`;
}

function fmtDate(s: string) {
  const d = new Date(s);
  return d.toLocaleString("pt-BR");
}

type Toast = { type: "ok" | "err"; text: string } | null;

export default function StoreOrdersPage() {
  const params = useParams<{ storeId: string }>();
  const storeId = getParam(params?.storeId);

  const [store, setStore] = useState<StoreDTO | null>(null);
  const [items, setItems] = useState<OrderListItemDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState<string | null>(null);

  const [tab, setTab] = useState<
    "ALL" | "AWAITING_PAYMENT" | "CONFIRMED" | "PREPARING" | "OUT_FOR_DELIVERY" | "DELIVERED" | "CANCELED"
  >("ALL");

  const [q, setQ] = useState("");
  const [toast, setToast] = useState<Toast>(null);

  // modal detalhe
  const [open, setOpen] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [detail, setDetail] = useState<OrderAdminDTO | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);

  function showToast(t: Toast) {
    setToast(t);
    if (!t) return;
    window.setTimeout(() => setToast(null), 2500);
  }

  async function loadList() {
    if (!storeId) return;
    setErr(null);

    try {
      const s = await apiFetch<StoreDTO>(`/admin/stores/${storeId}`, { method: "GET" });
      setStore(s);

      const qs = new URLSearchParams();
      if (tab !== "ALL") qs.set("status", tab);

      const url = `/admin/stores/${storeId}/orders${qs.toString() ? `?${qs.toString()}` : ""}`;
      const list = await apiFetch<OrderListItemDTO[]>(url, { method: "GET" });
      setItems(list);
    } catch (e: any) {
      setErr(e?.message || "Falha ao carregar pedidos");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadList();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [storeId, tab]);

  const filtered = useMemo(() => {
    const qq = q.trim().toLowerCase();
    if (!qq) return items;
    return items.filter((o) => {
      const idShort = o.id.slice(-6);
      const text = `${idShort} ${o.customer?.name || ""} ${o.customer?.phone || ""}`.toLowerCase();
      return text.includes(qq);
    });
  }, [q, items]);

  async function openDetail(orderId: string) {
    setOpen(true);
    setSelectedId(orderId);
    setDetail(null);
    setLoadingDetail(true);

    try {
      const d = await apiFetch<OrderAdminDTO>(`/admin/orders/${orderId}`, { method: "GET" });
      setDetail(d);
    } catch (e: any) {
      showToast({ type: "err", text: e?.message || "Falha ao carregar pedido" });
      setOpen(false);
    } finally {
      setLoadingDetail(false);
    }
  }

  async function setStatus(orderId: string, status: "CONFIRMED" | "PREPARING" | "OUT_FOR_DELIVERY" | "DELIVERED" | "CANCELED") {
    try {
      await apiFetch<{ id: string; status: string }>(`/admin/orders/${orderId}/status`, {
        method: "PATCH",
        json: { status },
      });

      showToast({ type: "ok", text: "Status atualizado ✅" });

      // atualiza modal
      setDetail((cur) => (cur && cur.id === orderId ? { ...cur, status } as any : cur));

      // atualiza lista (rápido)
      setItems((cur) => cur.map((o) => (o.id === orderId ? { ...o, status } : o)));

      // se a tab não for ALL e mudou pra fora da tab, recarrega
      if (tab !== "ALL" && tab !== status) loadList();
    } catch (e: any) {
      showToast({ type: "err", text: e?.message || "Falha ao atualizar status" });
    }
  }

  async function copy(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      showToast({ type: "ok", text: "Copiado ✅" });
    } catch {
      showToast({ type: "err", text: "Não foi possível copiar" });
    }
  }

  const tabs = [
    { key: "ALL", label: "Todos" },
    { key: "AWAITING_PAYMENT", label: "Aguardando" },
    { key: "CONFIRMED", label: "Confirmados" },
    { key: "PREPARING", label: "Preparando" },
    { key: "OUT_FOR_DELIVERY", label: "Saiu p/ entrega" },
    { key: "DELIVERED", label: "Entregues" },
    { key: "CANCELED", label: "Cancelados" },
  ] as const;

  if (!storeId) {
    return (
      <section className="space-y-3">
        <Link href="/orders" className="text-sm text-zinc-300 hover:text-white">← Voltar</Link>
        <div className="rounded-2xl border border-white/10 bg-white/5 p-4 text-sm text-zinc-300">Carregando rota...</div>
      </section>
    );
  }

  if (loading) {
    return (
      <main className="min-h-[60vh] grid place-items-center">
        <div className="text-sm text-zinc-400">Carregando pedidos...</div>
      </main>
    );
  }

  return (
    <section className="space-y-4">
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div>
          <Link href="/orders" className="text-sm text-zinc-300 hover:text-white">← Voltar</Link>
          <h1 className="mt-2 text-2xl font-semibold">Pedidos — {store?.name || storeId}</h1>
          <p className="text-sm text-zinc-400">Tabs por status + detalhe + ações</p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link href={`/stores/${storeId}`} className="rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm hover:bg-white/10">Config</Link>
          <Link href={`/stores/${storeId}/categories`} className="rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm hover:bg-white/10">Categorias</Link>
          <Link href={`/stores/${storeId}/products`} className="rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm hover:bg-white/10">Produtos</Link>
          <Link href={`/stores/${storeId}/orders`} className="rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm hover:bg-white/10">Pedidos</Link>
        </div>
      </div>

      {err ? (
        <div className="rounded-2xl border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-200">{err}</div>
      ) : null}

      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        {tabs.map((t) => {
          const active = tab === t.key;
          return (
            <button
              key={t.key}
              onClick={() => setTab(t.key)}
              className={[
                "rounded-xl px-3 py-2 text-sm border",
                active ? "bg-white text-zinc-950 border-white" : "bg-white/5 text-zinc-200 border-white/10 hover:bg-white/10"
              ].join(" ")}
            >
              {t.label}
            </button>
          );
        })}
      </div>

      {/* Search */}
      <div className="flex gap-2">
        <input
          className="w-full md:w-96 rounded-xl bg-zinc-900/60 border border-white/10 px-3 py-2 outline-none focus:border-white/20"
          placeholder="Buscar por #id, nome, telefone..."
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
        <button
          onClick={loadList}
          className="rounded-xl border border-white/10 bg-white/5 px-4 py-2 hover:bg-white/10"
        >
          Atualizar
        </button>
      </div>

      {/* List */}
      <div className="rounded-2xl border border-white/10 bg-white/5 overflow-hidden">
        <div className="grid grid-cols-[110px_1fr_140px_140px_160px] gap-2 px-4 py-3 text-xs text-zinc-400 border-b border-white/10">
          <div>ID</div>
          <div>Cliente</div>
          <div>Total</div>
          <div>Pagamento</div>
          <div className="text-right">Ações</div>
        </div>

        {filtered.length === 0 ? (
          <div className="p-4 text-sm text-zinc-400">Nenhum pedido.</div>
        ) : (
          filtered.map((o) => (
            <div
              key={o.id}
              className="grid grid-cols-[110px_1fr_140px_140px_160px] gap-2 px-4 py-3 border-b border-white/10 last:border-b-0 items-center"
            >
              <div className="text-sm font-semibold">#{o.id.slice(-6)}</div>

              <div className="min-w-0">
                <div className="font-medium truncate">{o.customer?.name || "—"}</div>
                <div className="text-xs text-zinc-400 truncate">{o.customer?.phone || ""} • {fmtDate(o.createdAt)}</div>
              </div>

              <div className="text-sm font-semibold">{moneyBRL(o.totals?.totalCents || 0)}</div>

              <div className="text-xs">
                {o.payment ? (
                  <span className="rounded-full border border-white/10 bg-zinc-900/40 px-2 py-1">
                    {o.payment.status}
                  </span>
                ) : (
                  <span className="text-zinc-400">—</span>
                )}
              </div>

              <div className="flex justify-end gap-2">
                <button
                  onClick={() => openDetail(o.id)}
                  className="rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm hover:bg-white/10"
                >
                  Ver
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Modal detalhe */}
      {open ? (
        <div className="fixed inset-0 z-50 bg-black/70 grid place-items-center p-4">
          <div className="w-full max-w-4xl rounded-2xl border border-white/10 bg-zinc-950 p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="text-lg font-semibold">Pedido {selectedId ? `#${selectedId.slice(-6)}` : ""}</div>
                <div className="text-sm text-zinc-400">
                  {detail ? `Status: ${detail.status}` : "Carregando..."}
                </div>
              </div>
              <button onClick={() => setOpen(false)} className="text-zinc-300 hover:text-white">✕</button>
            </div>

            {loadingDetail || !detail ? (
              <div className="mt-4 text-sm text-zinc-400">Carregando detalhes...</div>
            ) : (
              <div className="mt-4 grid gap-4 md:grid-cols-2">
                {/* Cliente + endereço */}
                <div className="space-y-3">
                  <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
                    <div className="text-sm font-semibold">Cliente</div>
                    <div className="mt-1 text-sm">{detail.customer?.name || "—"}</div>
                    <div className="text-xs text-zinc-400">{detail.customer?.phone || ""}</div>
                    <div className="text-xs text-zinc-500">{detail.customer?.doc || ""}</div>
                  </div>

                  <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
                    <div className="text-sm font-semibold">Endereço</div>
                    <div className="mt-1 text-sm text-zinc-200">
                      {detail.address?.street || ""}, {detail.address?.number || ""}
                    </div>
                    <div className="text-xs text-zinc-400">
                      {detail.address?.district || ""} • {detail.address?.city || ""}-{detail.address?.uf || ""}
                    </div>
                    <div className="text-xs text-zinc-500">
                      CEP {detail.address?.zip || ""} {detail.address?.complement ? `• ${detail.address.complement}` : ""}
                    </div>
                  </div>

                  <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
                    <div className="text-sm font-semibold">Totais</div>
                    <div className="mt-2 text-sm flex justify-between">
                      <span className="text-zinc-400">Itens</span>
                      <span>{moneyBRL(detail.totals?.itemsTotalCents || 0)}</span>
                    </div>
                    <div className="mt-1 text-sm flex justify-between">
                      <span className="text-zinc-400">Entrega</span>
                      <span>{moneyBRL(detail.totals?.deliveryFeeCents || 0)}</span>
                    </div>
                    <div className="mt-2 text-sm flex justify-between font-semibold">
                      <span>Total</span>
                      <span>{moneyBRL(detail.totals?.totalCents || 0)}</span>
                    </div>
                    <div className="mt-2 text-xs text-zinc-500">
                      Criado: {fmtDate(detail.createdAt)}
                    </div>
                  </div>
                </div>

                {/* Itens + pagamento + ações */}
                <div className="space-y-3">
                  <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
                    <div className="text-sm font-semibold">Itens</div>
                    <div className="mt-2 space-y-2">
                      {detail.items.map((it) => (
                        <div key={it.productId} className="flex justify-between gap-3 text-sm">
                          <div className="min-w-0">
                            <div className="font-medium truncate">{it.qty}x {it.nameSnapshot}</div>
                            {it.notes ? <div className="text-xs text-zinc-500 truncate">Obs: {it.notes}</div> : null}
                          </div>
                          <div className="font-semibold whitespace-nowrap">
                            {moneyBRL(it.priceCentsSnapshot * it.qty)}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
                    <div className="text-sm font-semibold">Pagamento</div>

                    {!detail.payment ? (
                      <div className="mt-2 text-sm text-zinc-400">Sem pagamento registrado.</div>
                    ) : (
                      <div className="mt-2 space-y-2">
                        <div className="text-sm">
                          <span className="text-zinc-400">Provider:</span> {detail.payment.provider}
                        </div>
                        <div className="text-sm">
                          <span className="text-zinc-400">Status:</span> {detail.payment.status}
                        </div>
                        {detail.payment.expiresAt ? (
                          <div className="text-xs text-zinc-500">
                            Expira: {fmtDate(detail.payment.expiresAt)}
                          </div>
                        ) : null}

                        {detail.payment.qrImageUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={detail.payment.qrImageUrl} alt="QR" className="mt-2 h-40 w-40 rounded-xl border border-white/10 object-cover" />
                        ) : null}

                        {detail.payment.qrCode ? (
                          <div className="mt-2">
                            <div className="text-xs text-zinc-400">Pix copia e cola</div>
                            <div className="mt-1 rounded-xl border border-white/10 bg-zinc-900/40 p-2 text-xs break-all">
                              {detail.payment.qrCode}
                            </div>
                            <button
                              onClick={() => copy(detail.payment!.qrCode)}
                              className="mt-2 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm hover:bg-white/10"
                            >
                              Copiar Pix
                            </button>
                          </div>
                        ) : null}
                      </div>
                    )}
                  </div>

                  <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
                    <div className="text-sm font-semibold">Ações de status</div>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <button onClick={() => setStatus(detail.id, "CONFIRMED")} className="rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm hover:bg-white/10">
                        Confirmar
                      </button>
                      <button onClick={() => setStatus(detail.id, "PREPARING")} className="rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm hover:bg-white/10">
                        Preparando
                      </button>
                      <button onClick={() => setStatus(detail.id, "OUT_FOR_DELIVERY")} className="rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm hover:bg-white/10">
                        Saiu p/ entrega
                      </button>
                      <button onClick={() => setStatus(detail.id, "DELIVERED")} className="rounded-xl bg-white text-zinc-950 font-medium px-3 py-2 hover:bg-zinc-100">
                        Entregue
                      </button>
                      <button onClick={() => setStatus(detail.id, "CANCELED")} className="rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-200 hover:bg-red-500/20">
                        Cancelar
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      ) : null}

      {/* Toast */}
      {toast ? (
        <div className="fixed bottom-4 right-4 z-[60]">
          <div
            className={[
              "rounded-xl border px-4 py-3 text-sm shadow-lg",
              toast.type === "ok"
                ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-200"
                : "border-red-500/30 bg-red-500/10 text-red-200",
            ].join(" ")}
          >
            {toast.text}
          </div>
        </div>
      ) : null}
    </section>
  );
}