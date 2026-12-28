# Family health tracker

A daily health and fitness tracker for the family: day plan by the clock, workouts with animated demos and in-page videos, food with nutrients, Fitness rings, progress photos, medicines, doctor notes and a 52-week plan. Each person signs in with their own email and password and logs their own day; family members can see each other's logs.

The page is plain HTML and JavaScript on GitHub Pages. The data lives in Supabase (schema `health`), protected by row-level security. No personal data is in this repository.

## One-time setup

1. **Supabase SQL.** Open the Supabase project → SQL editor. Paste `setup/health-setup.sql`, change the two example emails in step 2 to yours (owner) and your wife's, and run it.
2. **Expose the schema.** Project Settings → Data API → Exposed schemas → add `health` → Save.
3. **Sign-in.** Authentication → URL Configuration → Redirect URLs → Add URL → `https://merastoragedata.github.io/Personal/**` → Save. Without this, Supabase sends confirm and reset links to the Site URL (often localhost) instead of the page. Leave the Site URL as it is, so your tour planner keeps working. Under Authentication → Sign In / Providers → Email, keep Email turned on and keep **Confirm email** on, so a password can only be set by someone who can open that inbox.
4. **GitHub Pages.** Repo → Settings → Pages → Deploy from a branch → `main`, folder `/ (root)` → Save. The page opens at `https://merastoragedata.github.io/Personal/`.
5. **Set your passwords.** Each of you opens the page, taps **First time here**, enters the email from step 1 and picks a password (8 or more characters). Supabase sends one confirm email; open its link on the same phone and you're in. The phone then stays signed in. Later, **Forgot password** emails a reset link. No password is ever stored in this repository, and only the emails on the family list can open the data.
6. **Move your log from the Claude page.** On the Claude page, Stats → Download my log for the GitHub page. On the new page, sign in, then use Import your file on the first screen.

## Claude features (optional)

Reading food photos and written updates, blood report photos, the weekly review and style ideas use the `health-ai` Edge Function, which calls Claude with your own Anthropic API key. Without it these buttons say Claude isn't set up, and typing still works.

1. Supabase → Edge Functions → Deploy a new function → name it `health-ai` → paste `supabase/functions/health-ai/index.ts` → Deploy.
2. Edge Functions → Secrets → add `ANTHROPIC_API_KEY` with your key from console.anthropic.com. Usage is charged to that key.

## Free-tier budget

Supabase's built-in email sends only a few emails an hour, which is plenty for two people setting a password once. If a confirm or reset email doesn't arrive, wait an hour and try again.


Each day's log is a few kilobytes and photos are shrunk to about 150 KB, so two people use a few MB a year of the 500 MB database and 1 GB storage.
