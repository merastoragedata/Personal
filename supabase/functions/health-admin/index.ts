// health-admin: family accounts for the tracker, run by the owner from the page.
// - status: tells the page whether the one-time "Set up admin" screen is still open.
// - setup: makes the first account the owner, only while the family list has no owner. Then it locks.
// - list / create / setpw: owner only. Accounts are made already confirmed, so no email is sent.
// Uses the project's service role key, which Supabase gives every Edge Function. It never reaches the page.
// Deploy with "Verify JWT" turned off: this function checks the caller itself.
import { createClient } from "jsr:@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const reply = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });
const okEmail = (e: string) => /^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/.test(e) && e.length <= 120;
const okPw = (p: string) => typeof p === "string" && p.length >= 8 && p.length <= 72;

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return reply({ error: "bad request" }, 405);
  const url = Deno.env.get("SUPABASE_URL")!;
  const service = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const admin = createClient(url, service, { auth: { persistSession: false, autoRefreshToken: false } });
  const db = admin.schema("health");

  let body: { action?: string; email?: string; password?: string };
  try { body = await req.json(); } catch { return reply({ error: "bad request" }, 400); }
  const action = String(body.action ?? "");
  const email = String(body.email ?? "").trim().toLowerCase();
  const password = String(body.password ?? "");

  const { data: owners, error: oErr } = await db.from("allow").select("email").eq("is_owner", true).limit(1);
  if (oErr) return reply({ error: "setup sql not run" }, 500);
  const hasOwner = (owners ?? []).length > 0;

  if (action === "status") {
    // sign-in names for the tap-to-pick buttons: only the short names made by this tracker, owner first
    const { data: rows } = await db.from("allow").select("email,is_owner").order("is_owner", { ascending: false }).order("email");
    const names = (rows ?? []).map((r) => r.email as string).filter((e) => e.endsWith("@family.local")).map((e) => e.slice(0, -"@family.local".length)).slice(0, 6);
    return reply({ needsAdmin: !hasOwner, names });
  }

  if (action === "setup") {
    if (hasOwner) return reply({ error: "locked" }, 403);
    if (!okEmail(email)) return reply({ error: "bad name" }, 400);
    if (!okPw(password)) return reply({ error: "short password" }, 400);
    const { data, error } = await admin.auth.admin.createUser({ email, password, email_confirm: true });
    if (error) return reply({ error: /already/i.test(error.message) ? "exists" : "create failed" }, 409);
    const { error: aErr } = await db.from("allow").insert({ email, is_owner: true, user_id: data.user.id });
    if (aErr) { await admin.auth.admin.deleteUser(data.user.id); return reply({ error: "locked" }, 409); }
    return reply({ ok: true });
  }

  // everything else: the caller must be signed in and be the owner
  const token = (req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "");
  const { data: who } = await admin.auth.getUser(token);
  const me = who?.user?.email?.toLowerCase();
  if (!me) return reply({ error: "sign in first" }, 401);
  const { data: meRow } = await db.from("allow").select("is_owner").eq("email", me).maybeSingle();
  if (!meRow?.is_owner) return reply({ error: "owner only" }, 403);

  if (action === "list") {
    const { data: rows } = await db.from("allow").select("email,is_owner").order("is_owner", { ascending: false });
    const { data: mem } = await db.from("members").select("email,name");
    const names = Object.fromEntries((mem ?? []).map((m) => [m.email, m.name]));
    return reply({ accounts: (rows ?? []).map((r) => ({ email: r.email, owner: r.is_owner, name: names[r.email] ?? null })) });
  }

  if (action === "create") {
    if (!okEmail(email)) return reply({ error: "bad name" }, 400);
    if (!okPw(password)) return reply({ error: "short password" }, 400);
    const { data: already } = await db.from("allow").select("email").eq("email", email).maybeSingle();
    if (already) return reply({ error: "on list" }, 409);
    const { data, error } = await admin.auth.admin.createUser({ email, password, email_confirm: true });
    if (error) return reply({ error: /already/i.test(error.message) ? "exists" : "create failed" }, 409);
    const { error: aErr } = await db.from("allow").insert({ email, is_owner: false, user_id: data.user.id });
    if (aErr) { await admin.auth.admin.deleteUser(data.user.id); return reply({ error: "create failed" }, 500); }
    return reply({ ok: true });
  }

  if (action === "setpw") {
    if (!okPw(password)) return reply({ error: "short password" }, 400);
    const { data: row } = await db.from("allow").select("email,user_id").eq("email", email).maybeSingle();
    if (!row) return reply({ error: "not on list" }, 404);
    let id = row.user_id as string | null;
    if (!id) {
      for (let page = 1; page <= 20 && !id; page++) {
        const { data } = await admin.auth.admin.listUsers({ page, perPage: 200 });
        const u = data?.users?.find((x) => x.email?.toLowerCase() === email);
        if (u) id = u.id;
        if (!data?.users?.length) break;
      }
    }
    if (!id) return reply({ error: "no account" }, 404);
    const { error } = await admin.auth.admin.updateUserById(id, { password, email_confirm: true });
    if (error) return reply({ error: "update failed" }, 500);
    await db.from("allow").update({ user_id: id }).eq("email", email);
    return reply({ ok: true });
  }

  return reply({ error: "unknown action" }, 400);
});
