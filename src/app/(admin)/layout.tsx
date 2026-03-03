"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import type { AuthUser } from "@/lib/types";
import { authLogout, authMe } from "@/lib/auth";
import { LayoutDashboard, Store, Tags, Package, ShoppingBag, LogOut } from "lucide-react";


export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<AuthUser | null>(null);

  useEffect(() => {
    let mounted = true;

    (async () => {
      try {
        const res = await authMe();
        if (!mounted) return;
        setUser(res.user);
        setLoading(false);
      } catch {
        router.replace("/login");
      }
    })();

    return () => {
      mounted = false;
    };
  }, [router]);

  async function doLogout() {
    try {
      await authLogout();
    } finally {
      router.replace("/login");
    }
  }

  if (loading) {
    return (
      <main className="min-h-screen grid place-items-center bg-zinc-950 text-zinc-50">
        <div className="text-sm text-zinc-400">Carregando painel...</div>
      </main>
    );
  }

const nav = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/stores", label: "Lojas", icon: Store },
  { href: "/categories", label: "Categorias", icon: Tags },
  { href: "/products", label: "Produtos", icon: Package },
  { href: "/orders", label: "Pedidos", icon: ShoppingBag },
];

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-50">
      <div className="mx-auto max-w-7xl grid grid-cols-1 md:grid-cols-[260px_1fr]">
        <aside className="border-b md:border-b-0 md:border-r border-white/10 p-4 md:min-h-screen">
          <div>
            <div className="text-sm text-zinc-400">Painel</div>
            <div className="font-semibold leading-tight">White-label Delivery</div>
          </div>

          <div className="mt-4 rounded-2xl border border-white/10 bg-white/5 p-3">
            <div className="text-xs text-zinc-400">Logado como</div>
            <div className="mt-1 text-sm font-medium">{user?.email}</div>
            <div className="mt-1 text-xs text-zinc-400">{user?.role}</div>
          </div>

          <nav className="mt-4 space-y-1">
            {nav.map((item) => {
              const active =
                    item.href === "/"
                    ? pathname === "/"
                    : pathname === item.href || pathname.startsWith(item.href + "/");
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={[
                    "flex items-center gap-2 rounded-xl px-3 py-2 text-sm border",
                    active
                      ? "bg-white text-zinc-950 border-white"
                      : "bg-transparent border-transparent hover:bg-white/5 hover:border-white/10",
                  ].join(" ")}
                >
                  <Icon size={18} />
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <button
            onClick={doLogout}
            className="mt-6 w-full flex items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm hover:bg-white/10"
          >
            <LogOut size={18} />
            Sair
          </button>
        </aside>

        <main className="p-4 md:p-8">{children}</main>
      </div>
    </div>
  );
}