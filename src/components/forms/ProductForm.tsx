"use client";

import { useEffect, useMemo, useState } from "react";
import { apiFetch } from "@/lib/api";
import type { CategoryDTO, ProductDTO } from "@/lib/types";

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
  return (Number(cents || 0) / 100).toFixed(2);
}

function moneyBRL(cents: number) {
  const v = (Number(cents || 0) / 100).toFixed(2);
  return `R$ ${v.replace(".", ",")}`;
}

function ProductPreview({ p }: { p: Partial<ProductDTO> }) {
  const img = (p.images || [])[0];
  const hasDiscount = !!p.discountLabel?.trim();
  const showCompare = p.compareAtCents !== null && p.compareAtCents !== undefined && p.compareAtCents > 0;

  return (
    <div className="rounded-2xl border border-white/10 bg-white/5 p-3">
      <div className="text-xs text-zinc-400">Preview do card</div>

      <div className="mt-2 flex gap-3">
        <div className="h-16 w-16 rounded-xl border border-white/10 bg-zinc-900/40 overflow-hidden flex items-center justify-center">
          {img ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={img} alt="" className="h-full w-full object-cover" />
          ) : (
            <div className="text-[10px] text-zinc-500">sem imagem</div>
          )}
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="text-sm font-semibold truncate">{p.name || "Nome do produto"}</div>
              <div className="text-xs text-zinc-400 truncate">{p.sizeLabel || "Tamanho/porção"}</div>
            </div>

            {p.featured ? (
              <span className="text-[10px] px-2 py-1 rounded-full border border-amber-500/30 bg-amber-500/10 text-amber-200">
                Destaque
              </span>
            ) : null}
          </div>

          <div className="mt-2 flex items-center gap-2">
            <div className="text-sm font-semibold">{moneyBRL(Number(p.priceCents || 0))}</div>
            {showCompare ? (
              <div className="text-xs text-zinc-400 line-through">
                {moneyBRL(Number(p.compareAtCents || 0))}
              </div>
            ) : null}
            {hasDiscount ? (
              <span className="text-[10px] px-2 py-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 text-emerald-200">
                {p.discountLabel}
              </span>
            ) : null}
          </div>

          <div className="mt-2 text-[10px] text-zinc-500">
            {p.active ? "Ativo no store" : "Inativo (não aparece)"}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function ProductForm({
  open,
  mode,
  storeId,
  categories,
  initial,
  onClose,
  onSaved,
}: {
  open: boolean;
  mode: "create" | "edit";
  storeId: string;
  categories: CategoryDTO[];
  initial?: ProductDTO | null;
  onClose: () => void;
  onSaved: (p: ProductDTO) => void;
}) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [sizeLabel, setSizeLabel] = useState("");
  const [categoryId, setCategoryId] = useState<string>("");

  const [price, setPrice] = useState("0.00");
  const [compareAt, setCompareAt] = useState("");
  const [discountLabel, setDiscountLabel] = useState("");

  const [images, setImages] = useState<string[]>([]);
  const [imageUrl, setImageUrl] = useState("");

  const [featured, setFeatured] = useState(false);
  const [active, setActive] = useState(true);

  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const catsActive = useMemo(
    () => (categories || []).filter((c) => c.active).sort((a, b) => a.order - b.order),
    [categories]
  );

  useEffect(() => {
    if (!open) return;
    setErr(null);
    setMsg(null);

    if (mode === "edit" && initial) {
      setName(initial.name);
      setDescription(initial.description || "");
      setSizeLabel(initial.sizeLabel || "");
      setCategoryId(initial.categoryId || "");
      setPrice(centsToMoneyInput(initial.priceCents));
      setCompareAt(initial.compareAtCents ? centsToMoneyInput(initial.compareAtCents) : "");
      setDiscountLabel(initial.discountLabel || "");
      setImages(Array.isArray(initial.images) ? initial.images : []);
      setFeatured(!!initial.featured);
      setActive(!!initial.active);
    } else {
      setName("");
      setDescription("");
      setSizeLabel("");
      setCategoryId("");
      setPrice("0.00");
      setCompareAt("");
      setDiscountLabel("");
      setImages([]);
      setFeatured(false);
      setActive(true);
    }
  }, [open, mode, initial]);

  function addImageUrl() {
    const url = imageUrl.trim();
    if (!url) return;
    setImages((prev) => Array.from(new Set([...prev, url])));
    setImageUrl("");
  }

  function removeImage(url: string) {
    setImages((prev) => prev.filter((x) => x !== url));
  }

  async function presignFile(file: File) {
    // usa o stub do backend (pronto pra plugar S3/R2 depois)
    return apiFetch<PresignData>("/admin/uploads/presign", {
      method: "POST",
      json: {
        filename: file.name,
        contentType: file.type || "application/octet-stream",
        folder: `stores/${storeId}/products`,
      },
    });
  }

  async function uploadFiles(files: FileList | null) {
    if (!files || files.length === 0) return;

    setErr(null);
    setMsg(null);

    const arr = Array.from(files);
    const added: string[] = [];

    for (const f of arr) {
      try {
        const ps = await presignFile(f);

        // Se for URL fake do stub, não tenta dar PUT (vai falhar).
        if (!ps.uploadUrl || ps.uploadUrl.includes("storage-provider")) {
          added.push(ps.publicUrl);
          continue;
        }

        // Quando você plugar S3/R2 de verdade, isso aqui vai funcionar:
        await fetch(ps.uploadUrl, {
          method: ps.method || "PUT",
          headers: ps.headers || { "Content-Type": f.type || "application/octet-stream" },
          body: f,
        });

        added.push(ps.publicUrl);
      } catch {
        // mesmo se upload falhar, a gente ainda pode salvar a publicUrl se existir
      }
    }

    if (added.length) {
      setImages((prev) => Array.from(new Set([...prev, ...added])));
      setMsg("Imagens adicionadas (URLs). Salve o produto para aplicar no storefront.");
    } else {
      setErr("Não foi possível adicionar as imagens. (Upload real depende do storage no backend.)");
    }
  }

  async function save() {
    setErr(null);
    setMsg(null);
    setSaving(true);

    try {
      const payload: any = {
        name: name.trim(),
        description,
        sizeLabel,
        categoryId: categoryId || null,
        priceCents: parseMoneyToCents(price),
        compareAtCents: compareAt.trim() ? parseMoneyToCents(compareAt) : null,
        discountLabel,
        images,
        featured,
        active,
      };

      let saved: ProductDTO;

      if (mode === "create") {
        saved = await apiFetch<ProductDTO>(`/admin/stores/${storeId}/products`, {
          method: "POST",
          json: payload,
        });
      } else {
        if (!initial) throw new Error("Produto inválido");
        saved = await apiFetch<ProductDTO>(`/admin/stores/${storeId}/products/${initial.id}`, {
          method: "PATCH",
          json: payload,
        });
      }

      onSaved(saved);
      setMsg("Produto salvo ✅");
      onClose();
    } catch (e: any) {
      setErr(e?.message || "Falha ao salvar produto");
    } finally {
      setSaving(false);
    }
  }

  if (!open) return null;

  const preview: Partial<ProductDTO> = {
    name,
    sizeLabel,
    priceCents: parseMoneyToCents(price),
    compareAtCents: compareAt.trim() ? parseMoneyToCents(compareAt) : null,
    discountLabel,
    images,
    featured,
    active,
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/70 grid place-items-center p-4">
      <div className="w-full max-w-3xl rounded-2xl border border-white/10 bg-zinc-950 p-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="text-lg font-semibold">
              {mode === "create" ? "Novo produto" : "Editar produto"}
            </div>
            <div className="text-sm text-zinc-400">Store: {storeId}</div>
          </div>

          <button onClick={onClose} className="text-zinc-300 hover:text-white">
            ✕
          </button>
        </div>

        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <div className="space-y-3">
            <div>
              <label className="text-sm text-zinc-300">Nome</label>
              <input
                className="mt-1 w-full rounded-xl bg-zinc-900/60 border border-white/10 px-3 py-2 outline-none focus:border-white/20"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ex: Heineken"
              />
            </div>

            <div>
              <label className="text-sm text-zinc-300">Descrição</label>
              <textarea
                className="mt-1 w-full min-h-[90px] rounded-xl bg-zinc-900/60 border border-white/10 px-3 py-2 outline-none focus:border-white/20"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Detalhes do produto..."
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-sm text-zinc-300">Tamanho/porção</label>
                <input
                  className="mt-1 w-full rounded-xl bg-zinc-900/60 border border-white/10 px-3 py-2 outline-none focus:border-white/20"
                  value={sizeLabel}
                  onChange={(e) => setSizeLabel(e.target.value)}
                  placeholder="Ex: 600ml"
                />
              </div>

              <div>
                <label className="text-sm text-zinc-300">Categoria</label>
                <select
                  className="mt-1 w-full rounded-xl bg-zinc-900/60 border border-white/10 px-3 py-2 outline-none focus:border-white/20"
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                >
                  <option value="">(Sem categoria)</option>
                  {catsActive.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-sm text-zinc-300">Preço (R$)</label>
                <input
                  className="mt-1 w-full rounded-xl bg-zinc-900/60 border border-white/10 px-3 py-2 outline-none focus:border-white/20"
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  inputMode="decimal"
                />
              </div>

              <div>
                <label className="text-sm text-zinc-300">De (R$) (opcional)</label>
                <input
                  className="mt-1 w-full rounded-xl bg-zinc-900/60 border border-white/10 px-3 py-2 outline-none focus:border-white/20"
                  value={compareAt}
                  onChange={(e) => setCompareAt(e.target.value)}
                  inputMode="decimal"
                  placeholder="Ex: 12.90"
                />
              </div>
            </div>

            <div>
              <label className="text-sm text-zinc-300">Label de desconto</label>
              <input
                className="mt-1 w-full rounded-xl bg-zinc-900/60 border border-white/10 px-3 py-2 outline-none focus:border-white/20"
                value={discountLabel}
                onChange={(e) => setDiscountLabel(e.target.value)}
                placeholder="Ex: 20% OFF"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <label className="flex items-center justify-between rounded-xl border border-white/10 bg-zinc-900/40 px-3 py-2">
                <span className="text-sm text-zinc-300">Destaque</span>
                <input
                  type="checkbox"
                  className="h-5 w-5"
                  checked={featured}
                  onChange={(e) => setFeatured(e.target.checked)}
                />
              </label>

              <label className="flex items-center justify-between rounded-xl border border-white/10 bg-zinc-900/40 px-3 py-2">
                <span className="text-sm text-zinc-300">Ativo</span>
                <input
                  type="checkbox"
                  className="h-5 w-5"
                  checked={active}
                  onChange={(e) => setActive(e.target.checked)}
                />
              </label>
            </div>
          </div>

          <div className="space-y-3">
            <ProductPreview p={preview} />

            <div className="rounded-2xl border border-white/10 bg-white/5 p-3 space-y-3">
              <div className="text-sm font-medium">Imagens</div>

              <div className="flex gap-2">
                <input
                  className="flex-1 rounded-xl bg-zinc-900/60 border border-white/10 px-3 py-2 outline-none focus:border-white/20"
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  placeholder="Cole uma URL e clique em Adicionar"
                />
                <button
                  onClick={addImageUrl}
                  className="rounded-xl bg-white text-zinc-950 font-medium px-3 py-2 hover:bg-zinc-100"
                >
                  Adicionar
                </button>
              </div>

              <div className="text-xs text-zinc-400">
                Upload (arquivo) depende do storage no backend. Hoje ele gera URLs via presign stub.
              </div>

              <input
                type="file"
                multiple
                accept="image/*"
                onChange={(e) => uploadFiles(e.target.files)}
                className="text-xs text-zinc-300"
              />

              {images.length ? (
                <div className="grid grid-cols-2 gap-2">
                  {images.map((url) => (
                    <div
                      key={url}
                      className="rounded-xl border border-white/10 bg-zinc-900/40 p-2 space-y-2"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={url} alt="" className="h-20 w-full object-cover rounded-lg" />
                      <div className="flex justify-between gap-2">
                        <div className="text-[10px] text-zinc-400 truncate">{url}</div>
                        <button
                          onClick={() => removeImage(url)}
                          className="text-[10px] text-red-200 hover:text-red-100"
                        >
                          remover
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-xs text-zinc-400">Sem imagens ainda.</div>
              )}
            </div>

            {err ? (
              <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-200">
                {err}
              </div>
            ) : null}
            {msg ? (
              <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-sm text-emerald-200">
                {msg}
              </div>
            ) : null}
          </div>
        </div>

        <div className="mt-4 flex justify-end gap-2">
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
  );
}