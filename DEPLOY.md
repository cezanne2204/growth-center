# Deploying Growth Center for free

About 20 minutes. You need four free accounts:

| Account | Whose | Why |
|---|---|---|
| GitHub | Your friend's | Holds the code |
| Vercel | Your friend's (sign up with the same GitHub) | Hosts the public link |
| Supabase | Anyone's | Database |
| Google AI Studio | Anyone's | Gemini API key |

Keys only ever go into Vercel's settings. Never paste them into GitHub or a chat.

## 1. Put the code on GitHub (friend's account)

1. Unzip `growth-center.zip` on your computer.
2. Log in to github.com as your friend. Click **+** (top right), then **New repository**.
3. Name it `growth-center`, set it to **Public**, and leave "Add a README" unticked. Click **Create repository**.
4. On the empty repository page, click **uploading an existing file**.
5. Open the unzipped folder and select everything *inside* it: `index.html`, `app.js`, `engine.js`, `data.json`, `package.json`, `README.md`, `DEPLOY.md`, `.env.example`, and the `api` and `supabase` folders. Drag them all into the page.
6. Click **Commit changes**.
7. Check that the repository shows the `api` and `supabase` folders at the top level. Do not upload a single `growth-center` folder that contains them.

## 2. Create the database (Supabase)

1. Go to supabase.com and click **Start your project**. Sign in (GitHub sign-in is fine).
2. Click **New project**.
   - Name: `growth-center`.
   - Set a database password and save it somewhere.
   - Region: the closest to India, for example Mumbai or Singapore.
   - Plan: Free.
3. Wait until the project finishes setting up (1–2 minutes).
4. Open **SQL Editor** from the left menu, then **New query**.
5. Open `supabase/schema.sql` from the unzipped folder, copy all of it, paste it into the editor and click **Run**. It should say "Success".
6. Open **Table Editor**, then `records`. You should see 12 rows: 9 campaigns (plan26) and 3 tasks.
7. Get the two connection values from the **Connect** button at the top, or from **Project Settings → API Keys / Data API**:
   - **Project URL**, which looks like `https://abcdefgh.supabase.co`.
   - **Publishable key**, which starts with `sb_publishable_`. On older projects it's called the **anon public** key.
   - Do **not** use the secret or `service_role` key.

## 3. Get a Gemini API key

1. Go to aistudio.google.com and sign in with any Google account.
2. Click **Get API key**, then **Create API key**, and copy it. No billing is needed for the free tier.

## 4. Publish on Vercel (friend's account)

1. Go to vercel.com, click **Sign Up**, choose **Hobby**, and continue with **GitHub** using the friend's account.
2. Click **Add New… → Project**. Find `growth-center` and click **Import**. If it isn't listed, click "Adjust GitHub App permissions" and allow the repository.
3. Framework Preset: **Other**. Leave the build and output settings empty.
4. Open **Environment Variables** and add three:

   | Name | Value |
   |---|---|
   | `GEMINI_API_KEY` | the key from step 3 |
   | `SUPABASE_URL` | the Project URL from step 2 |
   | `SUPABASE_ANON_KEY` | the publishable or anon key from step 2 |

5. Click **Deploy**. After about a minute you get a link like `https://growth-center-xxxx.vercel.app`.

If you add or change a variable later, go to **Deployments**, click **⋯** on the latest one, then **Redeploy**.

## 5. Check it works

Open the link in a private window, then:

- [ ] The top bar says **"Saved to the shared database"**.
- [ ] The AI panel header says **"Gemini · reads the app's live data"**.
- [ ] Measure shows 3,625 / 2,800 / 2,050 / ₹2,74,000 at 20 Apr 2025, and dragging the timeline changes the numbers.
- [ ] In Execute, add a task and reload the page. The task is still there. Open the link on your phone: it's there too.
- [ ] Click the four "Try the full workflow" chips in order:
  - Chip 3 shows a **Confirm** card, and the task appears in Execute after you click Confirm.
  - Chip 4 says the data can't answer.
- [ ] In Data, edit a spend row. Measure changes. Click **Undo** and it goes back.

## Troubleshooting

| What you see | Fix |
|---|---|
| "Saved in this browser only" | The Supabase variables are missing or wrong, or `schema.sql` was not run. Fix them and redeploy. |
| "AI not switched on yet" | `GEMINI_API_KEY` is missing. Add it and redeploy. |
| "The AI request failed: … not found" | The Gemini model names changed. In AI Studio, see which models you can use and add `GEMINI_MODEL` (for example `gemini-3.5-flash`) in Vercel, then redeploy. |
| "The free Gemini quota is used up" | Wait a minute. Free quotas reset per minute and per day. |
| The app stops saving after some days | Supabase pauses free projects that aren't used. Open the Supabase dashboard and click **Restore project**. |

## Updating later

Edit or re-upload files in the GitHub repository. Vercel redeploys automatically within a minute.
