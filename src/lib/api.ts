import type { ApiFail, ApiOk } from "@/lib/types";

export class ApiError extends Error {
  status: number;
  code: string;
  details?: unknown;

  constructor(status: number, code: string, message: string, details?: unknown) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

const API_BASE = (process.env.NEXT_PUBLIC_API_URL || "").replace(/\/+$/, "");

async function safeJson(res: Response) {
  const text = await res.text();
  try {
    return text ? JSON.parse(text) : null;
  } catch {
    return null;
  }
}

/**
 * apiFetch retorna SEMPRE o "data" do backend.
 * Ex: /auth/me -> retorna { user: ... }
 */
export async function apiFetch<T>(
  path: string,
  init: RequestInit & { json?: unknown } = {}
): Promise<T> {
  if (!API_BASE) throw new Error("NEXT_PUBLIC_API_URL não definido");

  const url = `${API_BASE}${path.startsWith("/") ? path : `/${path}`}`;

  const headers = new Headers(init.headers || {});
  if (init.json !== undefined) headers.set("Content-Type", "application/json");

  const res = await fetch(url, {
    ...init,
    headers,
    body: init.json !== undefined ? JSON.stringify(init.json) : init.body,
    credentials: "include", // ✅ necessário pro cookie wl_token ir/voltar
    cache: "no-store",
  });

  const payload = (await safeJson(res)) as ApiOk<T> | ApiFail | null;

  if (!res.ok) {
    const code =
      (payload && "success" in payload && !payload.success && payload.error.code) || "HTTP_ERROR";
    const msg =
      (payload && "success" in payload && !payload.success && payload.error.message) ||
      `Request failed (${res.status})`;
    const details =
      (payload && "success" in payload && !payload.success && payload.error.details) || undefined;

    throw new ApiError(res.status, code, msg, details);
  }

  // padrão do seu backend
  if (payload && "success" in payload && payload.success) return payload.data;

  // fallback (caso algum endpoint devolva cru)
  return (payload as unknown as T) ?? (null as T);
}