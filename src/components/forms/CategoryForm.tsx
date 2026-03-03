"use client";

import { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import type { CategoryDTO } from "@/lib/types";

export default function CategoryForm({
  open,
  mode,
  storeId,
  initial,
  nextOrder,
  onClose,
  onSaved,
}: {
  open: boolean;
  mode: "create" | "edit";
  storeId: string;
  initial?: CategoryDTO | null;
  nextOrder: number; // usado no create pra criar no final
  onClose: () => void;
  onSaved: (cat: CategoryDTO) => void;
}) {
  const [name, setName] = useState("");
  const [active, setActive] = useState(true);
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setErr(null);

    if (mode === "edit" && initial) {
      setName(initial.name);
      setActive(!!initial.active);
    } else {
      setName("");
      setActive(true);
    }
  }, [open, mode, initial]);

  async function save() {
    setErr(null);
    setSaving(true);
    try {
      if (mode === "create") {
        const created = await apiFetch<CategoryDTO>(`/admin/stores/${storeId}/categories`, {
          method: "POST",
          json: { name: name.trim(), active, order: nextOrder },
        });
        onSaved(created);
        onClose();
      } else {
        if (!initial) return;
        const updated = await apiFetch<CategoryDTO>(
          `/admin/stores/${storeId}/categories/${initial.id}`,
          {
            method: "PATCH",
            json: { name: name.trim(), active },
          }
        );
        onSaved(updated);
        onClose();
      }
    } catch (e: any) {
      setErr(e?.message || "Falha ao salvar");
    } finally {
      setSaving(false);
    }
  }

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/70 grid place-items-center p-4">
      <div className="w-full max-w-lg rounded-2xl border border-white/10 bg-zinc-950 p-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="text-lg font-semibold">
              {mode === "create" ? "Nova categoria" : "Editar categoria"}
            </div>
            <div className="text-sm text-zinc-400">
              Store: {storeId}
            </div>
          </div>

          <button onClick={onClose} className="text-zinc-300 hover:text-white">
            ✕
          </button>
        </div>

        <div className="mt-4 space-y-3">
          <div>
            <label className="text-sm text-zinc-300">Nome</label>
            <input
              className="mt-1 w-full rounded-xl bg-zinc-900/60 border border-white/10 px-3 py-2 outline-none focus:border-white/20"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ex: Cervejas"
            />
          </div>

          <div className="flex items-center justify-between rounded-xl border border-white/10 bg-zinc-900/40 px-3 py-2">
            <div>
              <div className="text-sm">Ativa</div>
              <div className="text-xs text-zinc-400">Se desativar, some no storefront</div>
            </div>
            <input
              type="checkbox"
              className="h-5 w-5"
              checked={active}
              onChange={(e) => setActive(e.target.checked)}
            />
          </div>

          {err ? (
            <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-200">
              {err}
            </div>
          ) : null}

          <div className="flex gap-2 justify-end">
            <button
              onClick={onClose}
              className="rounded-xl border border-white/10 bg-white/5 px-4 py-2 hover:bg-white/10"
            >
              Cancelar
            </button>
            <button
              disabled={saving || !name.trim()}
              onClick={save}
              className="rounded-xl bg-white text-zinc-950 font-medium px-4 py-2 hover:bg-zinc-100 disabled:opacity-60"
            >
              {saving ? "Salvando..." : "Salvar"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}