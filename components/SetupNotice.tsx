export function SetupNotice() {
  return (
    <div className="rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
      <p className="font-semibold">Supabase is not configured.</p>
      <p className="mt-1">
        Set <code>NEXT_PUBLIC_SUPABASE_URL</code> and <code>NEXT_PUBLIC_SUPABASE_ANON_KEY</code>{" "}
        (see <code>.env.example</code>) and run <code>supabase/schema.sql</code> in your project.
      </p>
    </div>
  );
}
