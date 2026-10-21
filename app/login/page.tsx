import { redirect } from "next/navigation";
import { loginAction } from "@/lib/auth-actions";
import { getCurrentUser } from "@/lib/supabase";

export const dynamic = "force-dynamic";

export default async function LoginPage(
  props: {
    searchParams: Promise<{ error?: string }>;
  }
) {
  const searchParams = await props.searchParams;
  const user = await getCurrentUser();

  if (user) {
    redirect("/pool");
  }

  return (
    <div className="mx-auto grid max-w-sm gap-5">
      <div>
        <h1 className="text-2xl font-semibold text-slate-950">Log in</h1>
        <p className="mt-1 text-sm text-slate-600">
          This is a private personal app. Use your Supabase Auth account.
        </p>
      </div>
      <form action={loginAction} className="grid gap-4 rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
        {searchParams.error ? (
          <p className="rounded-md bg-red-50 p-3 text-sm text-red-700">{searchParams.error}</p>
        ) : null}
        <label className="grid gap-1 text-sm font-medium text-slate-700">
          Email
          <input
            required
            name="email"
            type="email"
            autoComplete="email"
            className="rounded-md border border-slate-300 px-3 py-2 font-normal"
          />
        </label>
        <label className="grid gap-1 text-sm font-medium text-slate-700">
          Password
          <input
            required
            name="password"
            type="password"
            autoComplete="current-password"
            className="rounded-md border border-slate-300 px-3 py-2 font-normal"
          />
        </label>
        <button className="rounded-md bg-slate-950 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800">
          Log in
        </button>
      </form>
    </div>
  );
}
