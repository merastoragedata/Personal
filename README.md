# Family health tracker

A daily health and fitness tracker for the family: day plan by the clock, workouts with animated demos and in-page videos, food with nutrients, Fitness rings, progress photos, medicines, doctor notes and a 52-week plan. Each person opens it from a private link; there's no sign-in and no password. Family members can see each other's logs.

The page is plain HTML and JavaScript on GitHub Pages. The data lives in Supabase (schema `health`). The tables have no public access: every read and save goes through the `health-api` Edge Function, which checks the private link first. No personal data or secret is in this repository.

## One-time setup

1. **Supabase SQL.** Open the Supabase project → SQL editor → paste `setup/health-setup.sql` as it is → Run.
2. **Expose the schema.** Project Settings → Data API → Exposed schemas → add `health` → Save. (The tables stay closed to the public; this only lets the helper reach them.)
3. **Deploy the helper.** Edge Functions → Deploy a new function → Via editor → name it exactly `health-api` → replace the sample code with `supabase/functions/health-api/index.ts` → Deploy. Then open its **Details**, turn **off** "Verify JWT" → Save.
4. **GitHub Pages.** Repo → Settings → Pages → Deploy from a branch → `main`, folder `/ (root)` → Save. The page opens at `https://merastoragedata.github.io/Personal/`.
5. **Make my link.** Open the page on your phone and tap **Make my link**, straight after step 3 (it works once, for the first person, then locks). Your phone now opens the tracker by itself.
6. **Her link.** In the tracker, tap your name bar at the top → **Private links** → **Make and send her link**, and send it on WhatsApp. She opens it once in Safari; after that her phone opens the tracker by itself.
7. **Move your log from the Claude page.** On the Claude page, Stats → Download my log for the GitHub page. On the new page, use Import your file on the first screen.

### Private links

- A link holds a long random secret. Supabase keeps only a scrambled copy (a SHA-256 hash), so the secret itself is never stored on the server.
- Anyone who has a link can open that person's tracker, so send links only in a private chat.
- **Private links → New links for everyone** turns off every old link at once and gives your phone a new one. Use it if a phone is lost or a link was shared by mistake, then send her a new link.
- **Forget this phone** removes the link from that phone.
- If you set up an earlier version of this page with sign-in accounts, those older tables and Auth users are no longer used. They do no harm; you can leave them.

## Photo reading (optional)

Everything works without this: typed meals, written updates, typed report results, reviews and style ideas are worked out in the page. Reading **food photos, report photos and ring screenshots** needs an AI key, because the page can't see inside a photo by itself. The `health-api` helper calls the AI with your own key, the same for every family member, so nobody needs a Claude or Gemini subscription.

Edge Functions → Secrets → add **one** of these (no redeploy needed):
   - `GEMINI_API_KEY`, a key from Google AI Studio (aistudio.google.com). Google has a free tier with daily limits.
   - `ANTHROPIC_API_KEY`, a key from console.anthropic.com. Usage is charged to that key.

   If both are set, Claude is used unless you also add `HEALTH_AI_PROVIDER` = `gemini`. Usage is charged to whichever key is used.

## Free-tier budget


Each day's log is a few kilobytes and photos are shrunk to about 150 KB, so two people use a few MB a year of the 500 MB database and 1 GB storage.
