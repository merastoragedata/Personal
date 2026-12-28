// health-api: the only way into the family health tracker.
// Each person has a private link with a long random secret. Supabase keeps only a SHA-256 hash of it.
// Every read, save, photo and AI call comes here with the secret; this function checks it with the
// service role key (server side only) and then acts. The tables have no public access at all.
// Deploy with "Verify JWT" turned off: this function does its own check.
// Photo reading (optional): set GEMINI_API_KEY or ANTHROPIC_API_KEY as a secret.
import { createClient } from "jsr:@supabase/supabase-js@2";

const MODEL = Deno.env.get("HEALTH_AI_MODEL") ?? "claude-sonnet-5-6";
const GMODEL = Deno.env.get("HEALTH_AI_GEMINI_MODEL") ?? "gemini-2.5-flash";
const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const reply = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });
const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
  auth: { persistSession: false, autoRefreshToken: false },
});
const db = admin.schema("health");
const bucket = admin.storage.from("health");

async function sha(s: string) {
  const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
}
function newSecret() {
  const b = crypto.getRandomValues(new Uint8Array(32));
  return btoa(String.fromCharCode(...b)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
async function issue(member: string) {
  const secret = newSecret();
  const { error } = await db.from("fkeys").insert({ hash: await sha(secret), member_id: member });
  if (error) throw error;
  return secret;
}
const okPath = (p: unknown) => typeof p === "string" && /^[A-Za-z0-9_.\-\/]{3,120}$/.test(p) && !p.includes("..");

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return reply({ error: "bad request" }, 405);
  let b: Record<string, any>;
  try { b = await req.json(); } catch { return reply({ error: "bad request" }, 400); }
  const action = String(b.action ?? "");
  try {
    const { data: owners, error: oe } = await db.from("fam").select("id").eq("is_owner", true).limit(1);
    if (oe) return reply({ error: "setup sql not run" }, 500);
    const hasOwner = (owners ?? []).length > 0;
    if (action === "status") return reply({ hasOwner });
    if (action === "start") {
      if (hasOwner) return reply({ error: "locked" }, 403);
      const { data: m, error } = await db.from("fam").insert({ is_owner: true }).select("id").single();
      if (error) return reply({ error: "locked" }, 409);
      return reply({ secret: await issue(m.id) });
    }

    // everything else needs a valid private link
    const secret = String(b.key ?? "");
    if (secret.length < 30) return reply({ error: "no key" }, 401);
    const { data: k } = await db.from("fkeys").select("member_id").eq("hash", await sha(secret)).eq("revoked", false).maybeSingle();
    if (!k) return reply({ error: "bad key" }, 401);
    const { data: me } = await db.from("fam").select("id,is_owner,name,answers").eq("id", k.member_id).maybeSingle();
    if (!me) return reply({ error: "bad key" }, 401);

    switch (action) {
      case "me": {
        const { data: all } = await db.from("fam").select("id,is_owner,name,answers").order("created_at");
        return reply({ me, members: all ?? [] });
      }
      case "get": {
        if (!okPath(b.path)) return reply({ error: "bad path" }, 400);
        const { data } = await db.from("fdocs").select("data").eq("owner", String(b.owner)).eq("path", b.path).maybeSingle();
        return reply({ data: data?.data ?? null });
      }
      case "list": {
        if (!okPath(b.prefix + "/x")) return reply({ error: "bad path" }, 400);
        const pre = String(b.prefix) + "/";
        const { data } = await db.from("fdocs").select("path,data").eq("owner", String(b.owner)).like("path", pre.replace(/[%_\\]/g, "\\$&") + "%");
        return reply({ rows: (data ?? []).filter((r) => !r.path.slice(pre.length).includes("/")).map((r) => [r.path.slice(pre.length), r.data]) });
      }
      case "set": {
        if (!okPath(b.path)) return reply({ error: "bad path" }, 400);
        const s = JSON.stringify(b.data ?? null);
        if (s.length > 200000) return reply({ error: "too large" }, 413);
        const { error } = await db.from("fdocs").upsert({ owner: me.id, path: b.path, data: b.data, updated_at: new Date().toISOString() });
        if (error) return reply({ error: "save failed" }, 500);
        return reply({ ok: true });
      }
      case "del": {
        if (!okPath(b.path)) return reply({ error: "bad path" }, 400);
        await db.from("fdocs").delete().eq("owner", me.id).eq("path", b.path);
        return reply({ ok: true });
      }
      case "answers": {
        const a = b.data ?? {};
        if (JSON.stringify(a).length > 20000) return reply({ error: "too large" }, 413);
        await db.from("fam").update({ answers: a, name: String(a.name ?? "").slice(0, 30) || null }).eq("id", me.id);
        return reply({ ok: true });
      }
      case "invite": {
        if (!me.is_owner) return reply({ error: "owner only" }, 403);
        let { data: other } = await db.from("fam").select("id").eq("is_owner", false).order("created_at").limit(1).maybeSingle();
        if (!other) {
          const r = await db.from("fam").insert({ is_owner: false }).select("id").single();
          if (r.error) return reply({ error: "failed" }, 500);
          other = r.data;
        }
        return reply({ secret: await issue(other!.id) });
      }
      case "mylink":
        return reply({ secret: await issue(me.id) });
      case "rotate": {
        if (!me.is_owner) return reply({ error: "owner only" }, 403);
        await db.from("fkeys").update({ revoked: true }).eq("revoked", false);
        return reply({ secret: await issue(me.id) });
      }
      case "up": {
        const type = String(b.type ?? "image/jpeg");
        if (!/^image\/(jpeg|png|webp)$/.test(type)) return reply({ error: "bad type" }, 400);
        const bytes = Uint8Array.from(atob(String(b.data ?? "")), (c) => c.charCodeAt(0));
        if (!bytes.length || bytes.length > 2_000_000) return reply({ error: "too large" }, 413);
        const id = `${me.id}/${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}.jpg`;
        const { error } = await bucket.upload(id, bytes, { contentType: type, upsert: false });
        if (error) return reply({ error: "upload failed" }, 500);
        return reply({ id });
      }
      case "urls": {
        const ids = (Array.isArray(b.ids) ? b.ids : []).filter((x: unknown) => typeof x === "string" && /^[0-9a-f-]{36}\/[a-z0-9.-]+$/.test(x as string)).slice(0, 60);
        if (!ids.length) return reply({ urls: [] });
        const { data } = await bucket.createSignedUrls(ids, 3600);
        return reply({ urls: (data ?? []).map((x) => ({ id: x.path, url: x.signedUrl })) });
      }
      case "rm": {
        const id = String(b.id ?? "");
        if (!id.startsWith(me.id + "/")) return reply({ deleted: false });
        await bucket.remove([id]);
        return reply({ deleted: true });
      }
      case "ai":
        return await ai(b);
    }
    return reply({ error: "unknown action" }, 400);
  } catch (_e) {
    return reply({ error: "server error" }, 500);
  }
});

async function ai(b: Record<string, any>) {
  const akey = Deno.env.get("ANTHROPIC_API_KEY"), gkey = Deno.env.get("GEMINI_API_KEY");
  const useGemini = !!gkey && (!akey || (Deno.env.get("HEALTH_AI_PROVIDER") ?? "").toLowerCase() === "gemini");
  const key = useGemini ? gkey : akey;
  if (b.ping) return reply({ ok: !!key });
  if (!key) return reply({ error: "no key" }, 503);
  const prompt = String(b.prompt ?? "").slice(0, 20000);
  if (!prompt) return reply({ error: "empty prompt" }, 400);
  const imgs = (Array.isArray(b.images) ? b.images : []).slice(0, 4);
  for (const im of imgs) if (!/^image\/(jpeg|png|webp)$/.test(im?.type) || String(im?.data ?? "").length > 3_000_000) return reply({ error: "image too large" }, 400);
  const ask = prompt + (b.json ? "\nReply with the JSON only." : "");
  let text = "";
  if (useGemini) {
    const parts: unknown[] = imgs.map((im: any) => ({ inline_data: { mime_type: im.type, data: im.data } }));
    parts.push({ text: ask });
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${GMODEL}:generateContent`, {
      method: "POST",
      headers: { "x-goog-api-key": key!, "content-type": "application/json" },
      body: JSON.stringify({ contents: [{ role: "user", parts }], generationConfig: { maxOutputTokens: 1500, ...(b.json ? { responseMimeType: "application/json" } : {}) } }),
    });
    if (!r.ok) return reply({ error: r.status === 429 ? "rate limited" : "ai error " + r.status }, 502);
    const out = await r.json();
    text = (out.candidates?.[0]?.content?.parts ?? []).map((p: { text?: string }) => p.text ?? "").join("");
  } else {
    const content: unknown[] = imgs.map((im: any) => ({ type: "image", source: { type: "base64", media_type: im.type, data: im.data } }));
    content.push({ type: "text", text: ask });
    const r = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: { "x-api-key": key!, "anthropic-version": "2023-06-01", "content-type": "application/json" },
      body: JSON.stringify({ model: MODEL, max_tokens: 1500, messages: [{ role: "user", content }] }),
    });
    if (!r.ok) return reply({ error: r.status === 429 ? "rate limited" : "ai error " + r.status }, 502);
    const out = await r.json();
    text = (out.content ?? []).filter((c: { type: string }) => c.type === "text").map((c: { text: string }) => c.text).join("");
  }
  if (b.json) {
    const m = text.match(/\{[\s\S]*\}/);
    try { return reply({ json: m ? JSON.parse(m[0]) : null, text }); } catch { return reply({ text }); }
  }
  return reply({ text });
}
