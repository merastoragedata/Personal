# Family health tracker

A daily health and fitness tracker for the family: day plan by the clock, workouts with animated demos and in-page videos, food with nutrients, Fitness rings, progress photos, medicines, doctor notes and a 52-week plan. Each person signs in with a name and password that the owner creates from the page and logs their own day; family members can see each other's logs.

The page is plain HTML and JavaScript on GitHub Pages. The data lives in Supabase (schema `health`), protected by row-level security. No personal data is in this repository.

## One-time setup

1. **Supabase SQL.** Open the Supabase project → SQL editor. Paste `setup/health-setup.sql` as it is and run it. (Running it again is safe.)
2. **Expose the schema.** Project Settings → Data API → Exposed schemas → add `health` → Save.
3. **Deploy the account helper.** Edge Functions → Deploy a new function → Via editor → name it exactly `health-admin` → replace the sample code with `supabase/functions/health-admin/index.ts` → Deploy. Then open the function's **Details** and turn **off** "Verify JWT with legacy secret" (or "Enforce JWT verification") → Save. The function checks who is calling by itself. It uses the project's service role key, which Supabase gives the function on the server; that key is never in the page or this repository.
4. **GitHub Pages.** Repo → Settings → Pages → Deploy from a branch → `main`, folder `/ (root)` → Save. The page opens at `https://merastoragedata.github.io/Personal/`.
5. **Set up admin, right away.** Open the page. Because nobody owns the tracker yet, it shows **Set up admin**. Pick your sign-in name (for example `ashish`) and a password. You become the admin and are signed in, and this screen locks for good. Do this straight after step 3, since the first person to fill it in becomes the admin. If the page shows Sign in instead, an owner is already on the list from an earlier run of the SQL: run `delete from health.allow;` in the SQL editor, then reload the page.
6. **Add your wife.** Tap your profile bar at the top → **Family accounts** → Add a person, with her sign-in name and a password. Tell her both in person. No email is sent and no inbox is needed. From the same screen you can **Set password** for anyone who forgets theirs, and anyone can use **Change password** in their own profile bar.

7. **Move your log from the Claude page.** On the Claude page, Stats → Download my log for the GitHub page. On the new page, sign in, then use Import your file on the first screen.

A sign-in name becomes `name@family.local` behind the scenes, so no real inbox is needed. Typing a full email address in the name box also works.

## Photo reading (optional)

Everything works without this: typed meals, written updates, typed report results, reviews and style ideas are worked out in the page. Reading **food photos, report photos and ring screenshots** needs an AI key, because the page can't see inside a photo by itself. The `health-ai` Edge Function calls the AI with your own key, the same for every family member, so nobody needs a Claude or Gemini subscription.

1. Supabase → Edge Functions → Deploy a new function → name it `health-ai` → paste `supabase/functions/health-ai/index.ts` → Deploy.
2. Edge Functions → Secrets → add **one** of these:
   - `GEMINI_API_KEY`, a key from Google AI Studio (aistudio.google.com). Google has a free tier with daily limits.
   - `ANTHROPIC_API_KEY`, a key from console.anthropic.com. Usage is charged to that key.

   If both are set, Claude is used unless you also add `HEALTH_AI_PROVIDER` = `gemini`. Usage is charged to whichever key is used.

## Free-tier budget


Each day's log is a few kilobytes and photos are shrunk to about 150 KB, so two people use a few MB a year of the 500 MB database and 1 GB storage.
