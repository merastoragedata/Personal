# Family health tracker

A daily health and fitness tracker for the family: day plan by the clock, workouts with animated demos and in-page videos, food with nutrients, Fitness rings, progress photos, medicines, doctor notes and a 52-week plan. Each person signs in with their email and logs their own day; family members can see each other's logs.

The page is plain HTML and JavaScript on GitHub Pages. The data lives in Supabase (schema `health`), protected by row-level security. No personal data is in this repository.

## One-time setup

1. **Supabase SQL.** Open the Supabase project → SQL editor. Paste `setup/health-setup.sql`, change the two example emails in step 2 to yours (owner) and your wife's, and run it.
2. **Expose the schema.** Project Settings → Data API → Exposed schemas → add `health` → Save.
3. **Sign-in links.** Authentication → URL Configuration → Redirect URLs → add `https://merastoragedata.github.io/Personal/`. Check that Email sign-in is turned on under Authentication → Sign In / Providers.
4. **GitHub Pages.** Repo → Settings → Pages → Deploy from a branch → `main`, folder `/ (root)` → Save. The page opens at `https://merastoragedata.github.io/Personal/`.
5. **Move your log from the Claude page.** On the Claude page, Stats → Download my log for the GitHub page. On the new page, sign in, then use Import your file on the first screen.

## Claude features (optional)

Reading food photos and written updates, blood report photos, the weekly review and style ideas use the `health-ai` Edge Function, which calls Claude with your own Anthropic API key. Without it these buttons say Claude isn't set up, and typing still works.

1. Supabase → Edge Functions → Deploy a new function → name it `health-ai` → paste `supabase/functions/health-ai/index.ts` → Deploy.
2. Edge Functions → Secrets → add `ANTHROPIC_API_KEY` with your key from console.anthropic.com. Usage is charged to that key.

## Free-tier budget

Each day's log is a few kilobytes and photos are shrunk to about 150 KB, so two people use a few MB a year of the 500 MB database and 1 GB storage.
