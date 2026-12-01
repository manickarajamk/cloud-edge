# 24CS2003 Cloud and Edge Computing: Course Coordination Portal

This portal is for all faculty handling **24CS2003 Cloud and Edge Computing** at Karunya Institute of Technology and Sciences. It provides:

- **Sign-in with Karunya kmail only** (Google, `@karunya.edu`). Only faculty on the coordinator's roster get in.
- **Materials & PPTs:** upload lecture PPTs, notes, lab sheets, question banks, assessments or links, tagged by module (up to 50 MB per file).
- **Syllabus:** COs, objectives, all six modules with topics and hours, plus textbooks and references. Each module links to its uploaded materials.
- **Discussion forum:** threads per module, with replies.
- **Announcements:** posted by the coordinator, can be pinned, with due dates.
- **Coverage tracker:** each faculty member marks module progress per section.
- **Faculty roster** (coordinator only): add or remove kmail IDs, set roles and sections.

The site is fully static (HTML/CSS/JS) and is hosted on **GitHub Pages**. Data, files and login are handled by **Supabase**, and its free tier is enough for this course.
Access control is enforced in the database using Row Level Security (`supabase/schema.sql`), not just in the browser.

> With `js/config.js` left empty, the portal runs in **DEMO mode** with sample data. Add `?login` to the URL to preview the sign-in page.

---

## Setup (about 20 minutes, one time)

### 1. Push to GitHub
```bash
git init && git add . && git commit -m "24CS2003 course portal"
git branch -M main
git remote add origin https://github.com/kitsdata/24cs2003-cec-portal.git
git push -u origin main
```
In the repo, go to **Settings → Pages → Source: Deploy from a branch → `main` / root**.
The site will be at `https://kitsdata.github.io/24cs2003-cec-portal/`.

### 2. Create the Supabase project
1. Go to https://supabase.com, sign in, click **New project** and pick the **Mumbai (ap-south-1)** region.
2. Open **SQL Editor**, paste the whole of `supabase/schema.sql`, check the coordinator email in section 8, then click **Run**.
3. Under **Project Settings → API**, copy the **Project URL** and the **anon public key** into `js/config.js`. Commit and push.

### 3. Google sign-in (kmail)
1. In Google Cloud Console, go to **APIs & Services → Credentials → Create OAuth client ID (Web application)**.
   - If the consent screen asks for **User type**, choose **Internal**. This limits it to the karunya.edu Workspace.
   - Under **Authorised redirect URI**, add `https://<your-project>.supabase.co/auth/v1/callback`
2. In Supabase, go to **Authentication → Providers → Google**, enable it, and paste the Client ID and Secret.
3. In Supabase, go to **Authentication → URL Configuration**:
   - Set **Site URL** to `https://kitsdata.github.io/24cs2003-cec-portal/`
   - Add the same URL under **Redirect URLs**

### 4. Add faculty
Sign in as the coordinator, open **Faculty Roster → Add faculty**, and enter each kmail ID, name and sections (for example `CSE-A, CSE-B`).

---

## Security model
| Layer | Rule |
|---|---|
| Google OAuth | `hd=karunya.edu` hint. Choosing an *Internal* consent screen blocks non-Workspace accounts. |
| Database (RLS) | Every table and the file bucket require the user's email to end in `@karunya.edu` **and** be on `allowed_users`. |
| Uploads | Anyone on the roster can upload. Only the uploader or the coordinator can delete. |
| Announcements / roster | Coordinator only. |
| Coverage | Each faculty member can edit only their own rows. |
| Files | Private bucket. Downloads use 10-minute signed URLs. |

The anon key in `config.js` is meant to be public. It can do nothing without a signed-in roster member.

## Files
```
index.html          app shell
css/style.css       Karunya theme (navy #233A7B, red #CD1F2A, gold #B7975A)
js/config.js        Supabase URL/key, course settings
js/syllabus.js      syllabus content (edit if the syllabus is revised)
js/api.js           data layer (Supabase or demo)
js/app.js           pages: dashboard, syllabus, materials, forum, coverage, roster
supabase/schema.sql database tables, security policies, storage bucket
img/                Karunya logo, favicon
```

To reuse the portal for another course, edit `js/config.js` and `js/syllabus.js`.
