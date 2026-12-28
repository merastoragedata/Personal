// health-ai: lets the tracker read food photos, written updates and report photos, and write reviews.
// Works with either AI provider, picked by which secret is set:
//   ANTHROPIC_API_KEY  -> Claude (model from HEALTH_AI_MODEL, default below)
//   GEMINI_API_KEY     -> Google Gemini (model from HEALTH_AI_GEMINI_MODEL, default below)
// If both are set, Claude is used unless HEALTH_AI_PROVIDER is "gemini". Only signed-in family members can call it.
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

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  const akey = Deno.env.get("ANTHROPIC_API_KEY"), gkey = Deno.env.get("GEMINI_API_KEY");
  const useGemini = !!gkey && (!akey || (Deno.env.get("HEALTH_AI_PROVIDER") ?? "").toLowerCase() === "gemini");
  const key = useGemini ? gkey : akey;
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
  const imgs = (body.images ?? []).slice(0, 4);
  for (const im of imgs) {
    if (!/^image\/(jpeg|png|webp)$/.test(im.type) || im.data.length > 3_000_000) return reply({ error: "image too large" }, 400);
  }
  const ask = prompt + (body.json ? "\nReply with the JSON only." : "");
  let text = "";
  if (useGemini) {
    const parts: unknown[] = imgs.map((im) => ({ inline_data: { mime_type: im.type, data: im.data } }));
    parts.push({ text: ask });
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${GMODEL}:generateContent`, {
      method: "POST",
      headers: { "x-goog-api-key": key!, "content-type": "application/json" },
      body: JSON.stringify({ contents: [{ role: "user", parts }], generationConfig: { maxOutputTokens: 1500, ...(body.json ? { responseMimeType: "application/json" } : {}) } }),
    });
    if (!r.ok) return reply({ error: r.status === 429 ? "rate limited" : "ai error " + r.status }, 502);
    const out = await r.json();
    text = (out.candidates?.[0]?.content?.parts ?? []).map((p: { text?: string }) => p.text ?? "").join("");
  } else {
    const content: unknown[] = imgs.map((im) => ({ type: "image", source: { type: "base64", media_type: im.type, data: im.data } }));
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
  if (body.json) {
    const m = text.match(/\{[\s\S]*\}/);
    try { return reply({ json: m ? JSON.parse(m[0]) : null, text }); } catch { return reply({ text }); }
  }
  return reply({ text });
});
