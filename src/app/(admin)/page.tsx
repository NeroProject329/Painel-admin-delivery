export default function AdminHome() {
  return (
    <section className="space-y-3">
      <h1 className="text-2xl font-semibold">Dashboard</h1>
      <p className="text-sm text-zinc-400">
        Base do painel pronta. Próximo passo: Gestão de lojas (PAINEL-M1).
      </p>

      <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
        <div className="text-sm text-zinc-200">Status</div>
        <div className="mt-1 text-xs text-zinc-400">
          ✅ Auth OK · ✅ Guard OK · ✅ Layout OK
        </div>
      </div>
    </section>
  );
}