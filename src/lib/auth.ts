import { apiFetch } from "@/lib/api";
import type { AuthUser } from "@/lib/types";

export type LoginData = {
  token: string; // vem do backend (debug), mas o painel usa cookie
  user: AuthUser;
};

export async function authLogin(email: string, password: string) {
  return apiFetch<LoginData>("/auth/login", {
    method: "POST",
    json: { email, password },
  });
}

export async function authMe() {
  return apiFetch<{ user: AuthUser }>("/auth/me", { method: "GET" });
}

export async function authLogout() {
  return apiFetch<{ ok: true }>("/auth/logout", { method: "POST" });
}