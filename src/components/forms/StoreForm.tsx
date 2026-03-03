"use client";

import { useMemo, useState } from "react";
import type { StoreDTO } from "@/lib/types";
import { apiFetch } from "@/lib/api";

type PresignData = {
  method: "PUT" | "POST";
  uploadUrl: string;
  publicUrl: string;
  headers?: Record<string, string>;
};

function parseMoneyToCents(input: string) {
  const raw = (input || "").replace(/[^\d,.-]/g, "").trim();
  if (!raw) return 0;
  const noThousands = raw.replace(/\.(?=\d{3}(\D|$))/g, "");
  const normalized = noThousands.replace(",", ".");
  const n = Number(normalized);
  return Number.isFinite(n) ? Math.round(n * 100) : 0;
}

function centsToMoneyInput(cents: number) {
  const n = Number(cents || 0) / 100;
  return n.toFixed(2);
}

function domainsToText(domains: string[]) {
  return (domains || []).join("\n");
}

function textToDomains(text: string) {
  return (text || "")
    .split(/[\n,]+/g)
    .map((s) => s.trim())
    .filter(Boolean);
}

export default function StoreForm({
  store,
  onSaved,
}: {
  store: StoreDTO;
  onSaved: (next: StoreDTO) => void;
}) {
  const [name, setName] = useState(store.name);
  const [domainsText, setDomainsText] = useState(domainsToText(store.domains));
  const [logoUrl, setLogoUrl] = useState(store.logoUrl || "");
  const [bannerUrl, setBannerUrl] = useState(store.bannerUrl || "");
  const [deliveryFee, setDeliveryFee] = useState(centsToMoneyInput(store.deliveryFeeCents));
  const [minOrder, setMinOrder] = useState(centsToMoneyInput(store.minOrderCents));
  const [etaMin, setEtaMin] = useState(String(store.etaMin ?? 30));
  const [etaMax, setEtaMax] = useState(String(store.etaMax ?? 60));
  const [isActive, setIsActive] = useState(!!store.isActive);

  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState<null | "logo" | "banner">(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const domains = useMemo(() => textToDomains(domainsText), [domainsText]);

  async function save() {
    setErr(null);
    setMsg(null);
    setSaving(true);

    try {
      const patch = {
        name,
        domains,
        logoUrl,
        bannerUrl,
        deliveryFeeCents: parseMoneyToCents(deliveryFee),
        minOrderCents: parseMoneyToCents(minOrder),
        etaMin: Number(etaMin || 0),
        etaMax: Number(etaMax || 0),
        isActive,
      };

      const updated = await apiFetch<StoreDTO>(`/admin/stores/${store.id}`, {
        method: "PATCH",
        json: patch,
      });

      onSaved(updated);
      setMsg("Configurações salvas ✅");
    } catch (e: any) {
      setErr(e?.message || "Falha ao salvar");
    } finally {
      setSaving(false);
    }
  }

  async function presign(file: File, kind: "logo" | "banner") {
    // pasta separada só pra branding da loja
    const folder = `stores/${store.id}/branding`;
    return apiFetch<PresignData>("/admin/uploads/presign", {
      method: "POST",
      json: {
        filename: `${kind}-${file.name}`,
        contentType: file.type || "application/octet-stream",
        folder,
      },
    });
  }

  async function uploadBranding(file: File, kind: "logo" | "banner") {
    setErr(null);
    setMsg(null);
    setUploading(kind);

    try {
      const ps = await presign(file, kind);

      // fallback se por algum motivo ainda estiver em stub
      const isStub = !ps.uploadUrl || ps.uploadUrl.includes("storage-provider");

      if (!isStub) {
        const headers = ps.headers || { "Content-Type": file.type || "application/octet-stream" };

        const r = await fetch(ps.uploadUrl, {
          method: ps.method || "PUT",
          headers,
          body: file,
        });

        if (!r.ok) {
          throw new Error(`Upload falhou (${r.status})`);
        }
      }

      // ✅ URL pública que vai pro storefront
      if (kind === "logo") setLogoUrl(ps.publicUrl);
      else setBannerUrl(ps.publicUrl);

      setMsg(`${kind === "logo" ? "Logo" : "Banner"} enviado ✅ (agora é só salvar a loja)`);
    } catch (e: any) {
      setErr(e?.message || `Falha ao enviar ${kind}`);
    } finally {
      setUploading(null);
    }
  }

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
        <h2 className="text-lg font-semibold">Configurações da loja</h2>
        <p className="mt-1 text-sm text-zinc-400">
          Taxa/mínimo em R$ no painel, em centavos no backend.
        </p>
      </div>

      {err ? (
        <div className="rounded-2xl border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-200">
          {err}
        </div>
      ) : null}
      {msg ? (
        <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-sm text-emerald-200">
          {msg}
        </div>
      ) : null}

      <div className="grid gap-4 md:grid-cols-2">
        {/* Left */}
        <div className="rounded-2xl border border-white/10 bg-white/5 p-4 space-y-3">
          <div>
            <label className="text-sm text-zinc-300">Nome</label>
            <input
              className="mt-1 w-full rounded-xl bg-zinc-900/60 border border-white/10 px-3 py-2 outline-none focus:border-white/20"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>

          <div>
            <label className="text-sm text-zinc-300">Domínios (1 por linha)</label>
            <textarea
              className="mt-1 w-full min-h-[120px] rounded-xl bg-zinc-900/60 border border-white/10 px-3 py-2 outline-none focus:border-white/20"
              value={domainsText}
              onChange={(e) => setDomainsText(e.target.value)}
              placeholder="ze-delivery.com.br&#10;www.ze-delivery.com.br"
            />
          </div>

          <div className="flex items-center justify-between rounded-xl border border-white/10 bg-zinc-900/40 px-3 py-2">
            <div>
              <div className="text-sm">Loja ativa</div>
              <div className="text-xs text-zinc-400">Se desativar, não aparece no público</div>
            </div>
            <input
              type="checkbox"
              className="h-5 w-5"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
            />
          </div>
        </div>

        {/* Right */}
        <div className="rounded-2xl border border-white/10 bg-white/5 p-4 space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-sm text-zinc-300">Taxa entrega (R$)</label>
              <input
                className="mt-1 w-full rounded-xl bg-zinc-900/60 border border-white/10 px-3 py-2 outline-none focus:border-white/20"
                value={deliveryFee}
                onChange={(e) => setDeliveryFee(e.target.value)}
                inputMode="decimal"
              />
            </div>

            <div>
              <label className="text-sm text-zinc-300">Pedido mínimo (R$)</label>
              <input
                className="mt-1 w-full rounded-xl bg-zinc-900/60 border border-white/10 px-3 py-2 outline-none focus:border-white/20"
                value={minOrder}
                onChange={(e) => setMinOrder(e.target.value)}
                inputMode="decimal"
              />
            </div>

            <div>
              <label className="text-sm text-zinc-300">Tempo min (min)</label>
              <input
                className="mt-1 w-full rounded-xl bg-zinc-900/60 border border-white/10 px-3 py-2 outline-none focus:border-white/20"
                value={etaMin}
                onChange={(e) => setEtaMin(e.target.value)}
                inputMode="numeric"
              />
            </div>

            <div>
              <label className="text-sm text-zinc-300">Tempo max (min)</label>
              <input
                className="mt-1 w-full rounded-xl bg-zinc-900/60 border border-white/10 px-3 py-2 outline-none focus:border-white/20"
                value={etaMax}
                onChange={(e) => setEtaMax(e.target.value)}
                inputMode="numeric"
              />
            </div>
          </div>

          {/* Logo */}
          <div className="rounded-2xl border border-white/10 bg-zinc-900/30 p-3 space-y-3">
            <div className="text-sm font-medium">Logo</div>

            {logoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={logoUrl}
                alt="Logo"
                className="h-16 w-16 rounded-xl object-cover border border-white/10"
              />
            ) : (
              <div className="text-xs text-zinc-400">Sem logo</div>
            )}

            <label className="text-xs text-zinc-400">URL do logo (opcional)</label>
            <input
              className="mt-1 w-full rounded-xl bg-zinc-900/60 border border-white/10 px-3 py-2 outline-none focus:border-white/20"
              value={logoUrl}
              onChange={(e) => setLogoUrl(e.target.value)}
              placeholder="https://..."
            />

            <input
              type="file"
              accept="image/*"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) uploadBranding(f, "logo");
              }}
              className="text-xs text-zinc-300"
            />

            {uploading === "logo" ? (
              <div className="text-xs text-zinc-400">Enviando logo...</div>
            ) : null}
          </div>

          {/* Banner */}
          <div className="rounded-2xl border border-white/10 bg-zinc-900/30 p-3 space-y-3">
            <div className="text-sm font-medium">Banner</div>

            {bannerUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={bannerUrl}
                alt="Banner"
                className="h-24 w-full rounded-xl object-cover border border-white/10"
              />
            ) : (
              <div className="text-xs text-zinc-400">Sem banner</div>
            )}

            <label className="text-xs text-zinc-400">URL do banner (opcional)</label>
            <input
              className="mt-1 w-full rounded-xl bg-zinc-900/60 border border-white/10 px-3 py-2 outline-none focus:border-white/20"
              value={bannerUrl}
              onChange={(e) => setBannerUrl(e.target.value)}
              placeholder="https://..."
            />

            <input
              type="file"
              accept="image/*"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) uploadBranding(f, "banner");
              }}
              className="text-xs text-zinc-300"
            />

            {uploading === "banner" ? (
              <div className="text-xs text-zinc-400">Enviando banner...</div>
            ) : null}
          </div>
        </div>
      </div>

      <button
        onClick={save}
        disabled={saving}
        className="rounded-xl bg-white text-zinc-950 font-medium px-4 py-2 hover:bg-zinc-100 disabled:opacity-60"
      >
        {saving ? "Salvando..." : "Salvar alterações"}
      </button>
    </div>
  );
}