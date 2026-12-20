# CV Tailor

Generate a CV tailored to a job description from your existing CV (or manually entered details), refine it with AI chat, and export it as PDF, DOCX or plain text.

## Features

**Core workflow**
- Upload a CV (PDF/DOCX/TXT) parsed by AI into editable fields, or enter details manually
- Paste a job description or fetch it from a URL; skills, responsibilities and ATS keywords are extracted
- Tailored CV generation with enforced rules: facts (companies, titles, dates, education, certifications) copied from your profile, exactly 2 quantified bullets with how they were measured, unverified content flagged "AI-suggested – verify"
- **Tailor to JD**: rewrites your current CV to mirror the job description. It uses the JD's own wording where your experience supports it, puts relevant skills first, removes unrelated skills, and keeps every fact (employers, client names, titles, durations, education, certifications) exactly as it is. It never adds a skill that isn't in your CV or profile.
- **Plain English**: generated summaries and bullets use short sentences and everyday words. Technical names and JD terms are kept exactly as written so ATS keyword matching still works.
- Export as PDF, DOCX or plain text

**Scoring and JD match**
- **CV score**: rule-based (no AI call), on demand. Click **Score this CV** or **Re-score**. Generating a CV does not score it automatically.
- **JD match %**: a separate score. It is the share of the JD's skills and keywords that appear in the CV. It lists the requirements the CV doesn't mention. It reaches 100% only when every requirement is really in the CV. Missing skills are never added for you.
- Requirement-by-requirement table (met / missing, where it appears in the CV, a suggested fix), top fixes, and a recruiter/ATS checklist
- Before → after comparison with per-category deltas

**Refinement**
- Per-section ✎ Edit and ✨ AI suggest (preview, then accept/reject)
- ChatGPT-style AI chat: remembers context, answers questions, makes any edit, every change revertible
- Word-like layout control (page limit, paper size, font, spacing, margins, accent colour, section order, hide/rename/add sections, bold text) via chat or the Layout panel
- Measured page limit: the real PDF is rendered and pages counted; layout is tightened first, content cut only if needed
- Click-to-edit text, bullet reordering, undo/redo (including layout), manual fact edits synced back to your profile

**Applications**
- Overview of all job applications (label, job URL, CV count) with inline edit, open, delete and per-record CV upload
- Multiple CVs per application: duplicate, create, rename, delete, switch; each has its own undo history, chat and score

**Accounts, plans and storage**
- Google sign-in (NextAuth)
- Applications stored per user in Postgres (Supabase) via Drizzle ORM
- Automatic one-time upload of old localStorage data on first sign-in
- **Free and paid plans** (see below). No payments are integrated: a plan is set by hand in the database.

**API protection**
- Per-IP rate limiting and consistent API error handling

## Requirements

- **Node.js 22** (LTS). The version is pinned in `.nvmrc` and `.node-version`, so `nvm use` or `fnm use` picks it up. The test dependency `jsdom` needs Node `^22.22.2`, `^24.15.0` or `>=26`.
- **npm 10 or newer** (ships with Node 22).
- `.npmrc` sets `engine-strict=true`, so `npm install` fails with a clear error on an unsupported Node or npm version instead of failing later.

## Setup

```bash
npm install
# create .env.local with the variables below (ANTHROPIC_API_KEY is required)
npm run db:migrate           # only needed for accounts (see "Database and login setup")
npm run dev                  # http://localhost:3000
```

The repository no longer contains `.env.example`, so create `.env.local` yourself. Never commit it.

## Environment variables

Create `.env.local` in the project root and restart `npm run dev` after any change.

```bash
# --- Required ---
ANTHROPIC_API_KEY=sk-ant-api03-xxxxxxxxxxxxxxxx   # https://console.anthropic.com > API Keys

# --- Models (all optional) ---
ANTHROPIC_PARSE_MODEL=claude-haiku-5-5           # parsing a CV or JD
ANTHROPIC_WRITE_MODEL=claude-sonnet-5-5          # generate, tailor, refine, suggest
ANTHROPIC_FREE_MODEL=claude-haiku-5-5            # free-plan users (see "Plans")
# ANTHROPIC_MODEL=claude-sonnet-5-5              # fallback for the first three when they are unset

RATE_LIMIT_PER_MINUTE=10                          # default 10

# --- Only for saving applications to your account (see "Database and login setup") ---
DATABASE_URL=postgresql://postgres.aoyqgmxlhdnlnuvxthqt:sandipan27111987@aws-0-eu-west-1.pooler.supabase.com:6543/postgres
AUTH_SECRET=Zk3...base64...==                     # generate with: npx auth secret
AUTH_GOOGLE_ID=1234567890-abc123.apps.googleusercontent.com
AUTH_GOOGLE_SECRET=GOCSPX-xxxxxxxxxxxxxxxx
```

| Variable | Required | Default | What it does |
|---|---|---|---|
| `ANTHROPIC_API_KEY` | yes | none | Create a key at https://console.anthropic.com. Used by every AI call except the rule-based score. |
| `ANTHROPIC_PARSE_MODEL` | no | `claude-haiku-5-5` | Model for parsing a CV or JD into fields (simple extraction). Paid users. |
| `ANTHROPIC_WRITE_MODEL` | no | `claude-sonnet-5-5` | Model for writing: generate, tailor, refine and suggest. Paid users, and a free user's first CV each month. |
| `ANTHROPIC_FREE_MODEL` | no | `claude-haiku-5-5` | Model for free users: parsing, every CV after the first each month, and all refines and suggestions. |
| `ANTHROPIC_MODEL` | no | none | Fallback for the parse, write and free models when their own variable is unset. Set it to use one model everywhere. |
| `RATE_LIMIT_PER_MINUTE` | no | `10` | Max API calls per IP per minute (in-memory, per server instance). Generating, refining and parsing each count as one call. |
| `DATABASE_URL` | for accounts | none | Supabase: Project Settings > Database > Connection string, **transaction pooler** (port 6543). Replace the password placeholder. |
| `AUTH_SECRET` | for accounts | none | Random secret for session cookies. Run `npx auth secret` and paste the value. Use a different one in production. |
| `AUTH_GOOGLE_ID` / `AUTH_GOOGLE_SECRET` | for accounts | none | Google Cloud Console > APIs & Services > Credentials > OAuth client (Web). Add redirect URI `http://localhost:3000/api/auth/callback/google` (and your production URL's equivalent). |

On Vercel, set the same variables under Project Settings > Environment Variables instead of `.env.local`.

## Plans

- **Free** is the default. A user with no row in `user_plans` is free.
- Free users: their **first CV generation each calendar month (UTC)** uses the write model (`ANTHROPIC_WRITE_MODEL`). Later CV generations, all refines and suggestions use `ANTHROPIC_FREE_MODEL`. If a generation fails after using the month's write-model CV, that CV is given back.
- **Paid** users use `ANTHROPIC_PARSE_MODEL` for parsing and `ANTHROPIC_WRITE_MODEL` for writing.
- Set a user's plan by hand in Postgres, for example `INSERT INTO user_plans (user_id, plan) VALUES ('<google sub>', 'paid') ON CONFLICT (user_id) DO UPDATE SET plan = 'paid';`. No payment flow exists yet.

## How it works

1. **Your profile**: upload a CV (PDF/DOCX/TXT, parsed by AI into editable fields) or fill in the form manually.
2. **Job description**: paste the text or fetch it from a URL. The AI extracts skills, responsibilities and ATS keywords.
3. **Tailored CV**: the AI writes the CV and the server enforces the rules:
   - company/client names, job titles, dates, education and certifications are always copied from your profile (`lib/rules.ts` → `enforceFidelity`)
   - exactly 2 bullets are quantified, each stating how the metric was measured (`validateCv`; one automatic retry if broken, otherwise shown as warnings)
   - unrelated skills are removed and the rest are ordered by relevance to the JD (`lib/jdMatch.ts` → `pruneSkillsToJd`)
   - content not backed by your CV is flagged **AI-suggested – verify** until you click to confirm it
4. **Score**: click **Score this CV** for the CV score and JD match (both rule-based).
5. **Refine**:
   - hover any CV section for **✎ Edit** (structured form) or **✨ AI suggest** (quick actions or your own instruction → preview → accept/reject). AI suggest covers the headline, summary, skills and each role. Education and certifications are edit-only because they're facts.
   - **chat with the AI** like ChatGPT/Claude: it remembers the conversation, answers questions ("what is missing for this JD?") without touching the CV, and makes any edit you ask for. Your instructions override the default CV rules. Each edit lists what changed and has a Revert button, and changes are saved to your profile.
   - **Tailor to JD** on the CV screen rewrites the current CV to mirror the JD (see Features). Your facts are kept.
   - **layout & formatting, like editing a Word file**, from the chat or the **Layout** panel: page limit ("keep it to 2 pages"), paper size (A4/Letter), font (Arial/Helvetica or Times New Roman), font size, line spacing, margins, header alignment, accent colour, section order, hiding and renaming sections, extra sections (Projects, Languages, Awards…), and **bold** text (`**like this**`)
   - **page limit is measured, not guessed**: the browser renders the real PDF and counts pages (shown next to the export buttons). If the CV is over the limit, the app first tightens margins, spacing and font size (never below 9.5pt), and only then asks the AI to cut content (at most 2 rounds). The result is a single chat entry you can revert.
   - click-to-edit any text, reorder/delete bullets, undo/redo (covers layout changes too)
   - manual edits to facts (name, contact, role titles/dates, education, certifications) are copied back to your profile so AI calls don't revert them
6. **Export**: PDF, DOCX, or copy as plain text.

### Scoring details

- **Before tailoring**, on the Job description step, click **Score my CV vs JD**. You get the score, the JD match, the requirement table and the top fixes.
- **How the CV score is built:** rule-based recruiter/ATS checks only (`lib/cvChecks.ts`, `lib/ruleScore.ts`): JD keyword coverage, must-have and nice-to-have skills, responsibilities echoed in bullets, the latest role matching the JD title, contact details, dates, length, share of bullets with metrics and whether metrics state how they were measured, weak openers, repeated verbs, first-person wording, clichés. Category weights: skills fit 25%, experience relevance 25%, ATS keywords 20%, impact 15%, structure 10%, language 5%.
- **How JD match is built:** the share of the JD's must-have and nice-to-have skills plus ATS keywords found in the CV (`lib/jdMatch.ts`). Matching is whole-word, so "java" does not match "javascript".
- Both are estimates and cannot guarantee shortlisting. The "before" score uses your profile data, which has no summary, so that check counts against it.

### Several CVs per application

Each application can hold multiple CVs for the same job (for example a short and a long version). The **CV bar** on the refine screen lets you switch, **+ Duplicate** the current CV, start **+ New from profile**, **Rename** or **Delete**. Every CV keeps its own undo history, chat and score; profile and JD are shared. The overview shows the CV count per application.

**Applications overview:** each job application is a record (one or more tailored CVs + label + job URL). The **Overview** screen lists them. Edit the label and URL inline, upload a new CV for a record, open, or delete. Inside the editor, the **Working on** dropdown switches between records. Existing single-session data is migrated automatically.

Applications are stored per user in Postgres (Supabase) and you sign in with Google. Old localStorage data is uploaded to your account automatically on first sign-in.

### Database and login setup

1. Create a Supabase project; copy the connection string (transaction pooler) into `DATABASE_URL`.
2. Create a Google OAuth client (redirect URI `http://localhost:3000/api/auth/callback/google`); set `AUTH_GOOGLE_ID` and `AUTH_GOOGLE_SECRET`.
3. `npx auth secret` and put the value in `AUTH_SECRET`.
4. `npm run db:migrate` to create the tables. This applies every file in `drizzle/`:
   - `0000_absent_switch.sql`: `applications`
   - `0001_user_plans.sql`: `user_plans` (plan per user)
   - `0002_user_monthly_usage.sql`: `user_monthly_usage` (free users' monthly write-model CV)

## Project layout

```
app/api/parse-cv       upload → text (unpdf/mammoth) → CandidateProfile (parse model)
app/api/parse-jd       text or URL (Readability, SSRF-guarded) → JDProfile (parse model)
app/api/generate       profile (or existing CV, tailor mode) + JD → TailoredCV (validated, fidelity enforced, unrelated skills removed)
app/api/refine         CV + instruction → updated CV (write or free model)
app/api/suggest        CV + one section + instruction → suggestion for that section
app/api/score          CV or profile + JD → score report and JD match (rule-based, no AI call)
app/api/applications   saved applications for the signed-in user
lib/llm.ts             Claude client; model choice per task and plan
lib/plans.ts           plan lookup, free users' monthly write-model CV
lib/jdMatch.ts         JD match (requirements found in the CV) and skill pruning
lib/cvChecks.ts        deterministic recruiter/ATS checks and score weights
lib/ruleScore.ts       builds the score report without an AI call
lib/prompts/           AI prompts (generate, refine, suggest, parse). Edit these to tune output.
lib/layout.ts          layout defaults, section ordering, fit-to-page steps, **bold** parsing
lib/schemas.ts         zod schemas (also used as Claude structured-output formats)
lib/rules.ts           business-rule validation and enforcement
lib/db/                Drizzle schema and client; migrations in drizzle/
lib/export/            PDF (@react-pdf/renderer), DOCX (docx), plain text
components/            UI
```

## Deploy

Works on Vercel: `npx vercel`, then set `ANTHROPIC_API_KEY` in the project's environment variables. If the app is public, put authentication in front of it so others can't spend your API credit. The built-in rate limiter is in-memory (per instance).
