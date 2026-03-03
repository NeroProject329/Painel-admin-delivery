"use client";

import { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";

type PixGoConfig = {
  storeId: string;
  isEnabled: boolean;
  baseUrl: string;
  hasApiKey: boolean;
  apiKeyUpdatedAt: string | null;
};

type Toast = { type: "ok" | "err"; text: string } | null;

export default function PixGoForm({ storeId }: { storeId: string }) {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [isEnabled, setIsEnabled] = useState(false);
  const [baseUrl, setBaseUrl] = useState("https://pixgo.org/api/v1");
  const [hasApiKey, setHasApiKey] = useState(false);
  const [apiKeyUpdatedAt, setApiKeyUpdatedAt] = useState<string | null>(null);

  const [apiKey, setApiKey] = useState("");
  const [showKey, setShowKey] = useState(false);

  const [toast, setToast] = useState<Toast>(null);

  function showToast(t: Toast) {
    setToast(t);
    if (!t) return;
    window.setTimeout(() => setToast(null), 2500);
  }

  async function load() {
    setLoading(true);
    try {
      const cfg = await apiFetch<PixGoConfig>(`/admin/stores/${storeId}/integrations/pixgo`, { method: "GET" });
      setIsEnabled(!!cfg.isEnabled);
      setBaseUrl(cfg.baseUrl || "https://pixgo.org/api/v1");
      setHasApiKey(!!cfg.hasApiKey);
      setApiKeyUpdatedAt(cfg.apiKeyUpdatedAt || null);
    } catch (e: any) {
      showToast({ type: "err", text: e?.message || "Falha ao carregar PixGo" });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (!storeId) return;
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [storeId]);

  async function save() {
    setSaving(true);
    try {
      const payload: any = { isEnabled, baseUrl: (baseUrl || "").trim() || "https://pixgo.org/api/v1" };

      // ✅ só envia apiKey se você digitou uma nova
      const key = apiKey.trim();
      if (key) payload.apiKey = key;

      const next = await apiFetch<PixGoConfig>(`/admin/stores/${storeId}/integrations/pixgo`, {
        method: "PATCH",
        json: payload,
      });

      setHasApiKey(!!next.hasApiKey);
      setApiKeyUpdatedAt(next.apiKeyUpdatedAt || null);
      setApiKey("");

      // UX: chave muda muito → feedback claro
      showToast({ type: "ok", text: key ? "Chave atualizada ✅" : "Integração atualizada ✅" });
    } catch (e: any) {
      showToast({ type: "err", text: e?.message || "Falha ao salvar PixGo" });
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="rounded-2xl border border-white/10 bg-white/5 p-4 text-sm text-zinc-400">
        Carregando PixGo...
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {!hasApiKey ? (
        <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-3 text-sm text-amber-200">
          ⚠️ Sem chave configurada
        </div>
      ) : null}

      <div className="rounded-2xl border border-white/10 bg-white/5 p-4 space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="text-lg font-semibold">Integrações → PixGo</div>
            <div className="text-sm text-zinc-400">
              A chave troca com frequência — aqui é pra atualizar rápido.
            </div>
            {apiKeyUpdatedAt ? (
              <div className="mt-1 text-xs text-zinc-500">
                Última atualização: {new Date(apiKeyUpdatedAt).toLocaleString("pt-BR")}
              </div>
            ) : (
              <div className="mt-1 text-xs text-zinc-500">Chave ainda não configurada.</div>
            )}
          </div>

          <button
            onClick={load}
            className="rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm hover:bg-white/10"
          >
            Recarregar
          </button>
        </div>

        <label className="flex items-center justify-between rounded-xl border border-white/10 bg-zinc-900/40 px-3 py-2">
          <div>
            <div className="text-sm text-zinc-200">Ativar PixGo</div>
            <div className="text-xs text-zinc-500">Habilita geração de Pix no checkout.</div>
          </div>
          <input
            type="checkbox"
            className="h-5 w-5"
            checked={isEnabled}
            onChange={(e) => setIsEnabled(e.target.checked)}
          />
        </label>

        <div>
          <label className="text-sm text-zinc-300">Base URL</label>
          <input
            className="mt-1 w-full rounded-xl bg-zinc-900/60 border border-white/10 px-3 py-2 outline-none focus:border-white/20"
            value={baseUrl}
            onChange={(e) => setBaseUrl(e.target.value)}
            placeholder="https://pixgo.org/api/v1"
          />
          <div className="mt-1 text-xs text-zinc-500">
            Padrão: https://pixgo.org/api/v1
          </div>
        </div>

        <div>
          <label className="text-sm text-zinc-300">API Key (não exibimos a atual)</label>
          <div className="mt-1 flex gap-2">
            <input
              className="flex-1 rounded-xl bg-zinc-900/60 border border-white/10 px-3 py-2 outline-none focus:border-white/20"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              type={showKey ? "text" : "password"}
              placeholder={hasApiKey ? "Digite uma NOVA chave para substituir" : "Cole a chave PixGo"}
            />
            <button
              onClick={() => setShowKey((v) => !v)}
              className="rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm hover:bg-white/10"
            >
              {showKey ? "Esconder" : "Mostrar"}
            </button>
          </div>
        </div>

        <button
          disabled={saving}
          onClick={save}
          className="rounded-xl bg-white text-zinc-950 font-medium px-4 py-2 hover:bg-zinc-100 disabled:opacity-60"
        >
          {saving ? "Salvando..." : "Salvar"}
        </button>
      </div>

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
    </div>
  );
}