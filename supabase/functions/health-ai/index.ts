// health-ai: lets the tracker ask Claude (food photos, written updates, reports, reviews, style).
// Needs the secret ANTHROPIC_API_KEY. Only signed-in family members can call it.
import { createClient } from "jsr:@supabase/supabase-js@2";

const MODEL = Deno.env.get("HEALTH_AI_MODEL") ?? "claude-sonnet-5-6";
const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const reply = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  const key = Deno.env.get("ANTHROPIC_API_KEY");
  const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, {
    db: { schema: "health" },
    global: { headers: { Authorization: req.headers.get("Authorization") ?? "" } },
  });
  const { data: member } = await sb.rpc("is_member");
  if (member !== true) return reply({ error: "not a family member" }, 403);
  let body: { ping?: boolean; prompt?: string; images?: { type: string; data: string }[]; json?: boolean };
  try { body = await req.json(); } catch { return reply({ error: "bad request" }, 400); }
  if (body.ping) return reply({ ok: !!key });
  if (!key) return reply({ error: "no key" }, 503);
  const prompt = String(body.prompt ?? "").slice(0, 20000);
  if (!prompt) return reply({ error: "empty prompt" }, 400);
  const content: unknown[] = [];
  for (const im of (body.images ?? []).slice(0, 4)) {
    if (!/^image\/(jpeg|png|webp)$/.test(im.type) || im.data.length > 3_000_000) return reply({ error: "image too large" }, 400);
    content.push({ type: "image", source: { type: "base64", media_type: im.type, data: im.data } });
  }
  content.push({ type: "text", text: prompt + (body.json ? "\nReply with the JSON only." : "") });
  const r = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "x-api-key": key, "anthropic-version": "2023-06-01", "content-type": "application/json" },
    body: JSON.stringify({ model: MODEL, max_tokens: 1500, messages: [{ role: "user", content }] }),
  });
  if (!r.ok) return reply({ error: r.status === 429 ? "rate limited" : "ai error " + r.status }, 502);
  const out = await r.json();
  const text = (out.content ?? []).filter((c: { type: string }) => c.type === "text").map((c: { text: string }) => c.text).join("");
  if (body.json) {
    const m = text.match(/\{[\s\S]*\}/);
    try { return reply({ json: m ? JSON.parse(m[0]) : null, text }); } catch { return reply({ text }); }
  }
  return reply({ text });
});
