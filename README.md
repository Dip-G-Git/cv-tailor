# CV Tailor

Generate a CV tailored to a job description from your existing CV (or manually entered details), refine it with AI chat, and export it as PDF/DOCX.

## Features

**Core workflow**
- Upload a CV (PDF/DOCX/TXT) parsed by AI into editable fields, or enter details manually
- Paste a job description or fetch it from a URL; skills, responsibilities and ATS keywords are extracted
- Tailored CV generation with enforced rules: facts (companies, titles, dates, education, certifications) copied from your profile, exactly 2 quantified bullets with how they were measured, unverified content flagged "AI-suggested – verify"
- Export as PDF, DOCX or plain text

**Refinement**
- Per-section ✎ Edit and ✨ AI suggest (preview, then accept/reject)
- ChatGPT-style AI chat: remembers context, answers questions, makes any edit, every change revertible
- Word-like layout control (page limit, paper size, font, spacing, margins, accent colour, section order, hide/rename/add sections, bold text) via chat or the Layout panel
- Measured page limit: the real PDF is rendered and pages counted; layout is tightened first, content cut only if needed
- Click-to-edit text, bullet reordering, undo/redo (including layout), manual fact edits synced back to your profile

**Scoring**
- Score your CV against the JD before tailoring, with a requirement-by-requirement table (met / partial / missing) and top fixes
- Before → after score with per-category deltas and Re-score
- Hybrid score: 50% AI review + 50% deterministic ATS/recruiter checks

**Applications**
- Overview of all job applications (label, job URL, CV count) with inline edit, open, delete and per-record CV upload
- Multiple CVs per application: duplicate, create, rename, delete, switch; each has its own undo history, chat and score

**Accounts and storage**
- Google sign-in (NextAuth)
- Applications stored per user in Postgres (Supabase) via Drizzle ORM
- Automatic one-time upload of old localStorage data on first sign-in

**API protection**
- Per-IP rate limiting and consistent API error handling

## Setup

```bash
npm install
cp .env.example .env.local   # then set ANTHROPIC_API_KEY (see Environment variables)
npm run dev                  # http://localhost:3000
```

## Environment variables

Copy `.env.example` to `.env.local` (never commit it) and fill in the values. Restart `npm run dev` after any change.

```bash
# --- Required ---
ANTHROPIC_API_KEY=sk-ant-api03-xxxxxxxxxxxxxxxx   # https://console.anthropic.com > API Keys

# --- Optional ---
ANTHROPIC_PARSE_MODEL=claude-haiku-5-5           # default, parsing
ANTHROPIC_WRITE_MODEL=claude-sonnet-5-5          # default, writing
RATE_LIMIT_PER_MINUTE=10                          # default 10

# --- Only for saving applications to your account (see "Database and login setup") ---
DATABASE_URL=postgresql://postgres.abcdefgh:YOUR_PASSWORD@aws-0-eu-west-1.pooler.supabase.com:6543/postgres
AUTH_SECRET=Zk3...base64...==                     # generate with: npx auth secret
AUTH_GOOGLE_ID=1234567890-abc123.apps.googleusercontent.com
AUTH_GOOGLE_SECRET=GOCSPX-xxxxxxxxxxxxxxxx
```

| Variable | Required | Default | How to get / what it does |
|---|---|---|---|
| `ANTHROPIC_API_KEY` | yes | none | Create a key at https://console.anthropic.com. Used by every AI call (parse, generate, refine, suggest, score). |
| `ANTHROPIC_PARSE_MODEL` | no | `claude-haiku-5-5` | Model for parsing a CV or JD into fields (simple extraction). |
| `ANTHROPIC_WRITE_MODEL` | no | `claude-sonnet-5-5` | Model for writing: generate, tailor, refine and suggest. Quality shows here. |
| `ANTHROPIC_FREE_MODEL` | no | `claude-haiku-5-5` | Model for free-plan users. Each free user's first CV generation per calendar month uses `ANTHROPIC_WRITE_MODEL`; the rest, and all refines, use this model. |
| `ANTHROPIC_MODEL` | no | none | Fallback for both models above when their variable is not set. Set it to use one model for everything. |
| `RATE_LIMIT_PER_MINUTE` | no | `10` | Max API calls per IP per minute (in-memory, per server instance). Scoring and generating each count as one call. |
| `DATABASE_URL` | for accounts | none | Supabase: Project Settings > Database > Connection string, **transaction pooler** (port 6543). Replace the password placeholder. |
| `AUTH_SECRET` | for accounts | none | Random secret for session cookies. Run `npx auth secret` and paste the value. Use a different one in production. |
| `AUTH_GOOGLE_ID` / `AUTH_GOOGLE_SECRET` | for accounts | none | Google Cloud Console > APIs & Services > Credentials > OAuth client (Web). Add redirect URI `http://localhost:3000/api/auth/callback/google` (and your production URL's equivalent). |

On Vercel, set the same variables under Project Settings > Environment Variables instead of `.env.local`.

## How it works

1. **Your profile**: upload a CV (PDF/DOCX/TXT, parsed by AI into editable fields) or fill in the form manually.
2. **Job description**: paste the text or fetch it from a URL. The AI extracts skills, responsibilities and ATS keywords.
3. **Tailored CV**: the AI writes the CV and the server enforces the rules:
   - company/client names, job titles, dates, education and certifications are always copied from your profile (`lib/rules.ts` → `enforceFidelity`)
   - exactly 2 bullets are quantified, each stating how the metric was measured (`validateCv`; one automatic retry if broken, otherwise shown as warnings)
   - content not backed by your CV is flagged **AI-suggested – verify** until you click to confirm it
4. **Refine**:
   - hover any CV section for **✎ Edit** (structured form) or **✨ AI suggest** (quick actions or your own instruction → preview → accept/reject). AI suggest covers the headline, summary, skills and each role. Education and certifications are edit-only because they're facts.
   - **chat with the AI** like ChatGPT/Claude: it remembers the conversation, answers questions ("what is missing for this JD?") without touching the CV, and makes any edit you ask for: wording, companies, titles, dates, new/removed roles, education, certifications, skills. Your instructions override the default CV rules. Each edit lists what changed and has a Revert button, and changes are saved to your profile.
   - **layout & formatting, like editing a Word file**, from the chat or the **Layout** panel: page limit ("keep it to 2 pages"), paper size (A4/Letter), font (Arial/Helvetica or Times New Roman), font size, line spacing, margins, header alignment, accent colour, section order, hiding and renaming sections, extra sections (Projects, Languages, Awards…), and **bold** text (`**like this**`)
   - **page limit is measured, not guessed**: the browser renders the real PDF and counts pages (shown next to the export buttons). If the CV is over the limit, the app first tightens margins, spacing and font size (never below 9.5pt), and only then asks the AI to cut content (at most 2 rounds). The result is a single chat entry you can revert.
   - click-to-edit any text, reorder/delete bullets, undo/redo (covers layout changes too)
   - manual edits to facts (name, contact, role titles/dates, education, certifications) are copied back to your profile so AI calls don't revert them
5. **Export**: PDF, DOCX, or copy as plain text.

### Scoring and JD match

- **Before tailoring**, on the Job description step, click **Score my CV vs JD**. You get a score, a requirement-by-requirement mismatch table (met / partial / missing, where it appears in your CV, a suggested fix) and the top fixes.
- Scoring is on demand and rule-based (no AI call, so it costs nothing). Generating a CV does not score it automatically; click **Score this CV** or **Re-score**.
- **Transform to JD-matched CV** generates the tailored CV and scores it automatically. The **CV score** card on the refine screen shows **before → after**, with a per-category delta. Use **Re-score** after manual edits or AI chat changes.
- **How the score is built:** deterministic recruiter/ATS checks only (`lib/cvChecks.ts`, `lib/ruleScore.ts`): JD keyword coverage, must-have skills, contact details, dates, length, share of bullets with metrics and whether metrics state how they were measured, weak openers, repeated verbs, first-person wording, clichés. Category weights: skills fit 25%, experience relevance 25%, ATS keywords 20%, impact 15%, structure 10%, language 5%. The checklist is shown under the score.
- The score is an estimate and cannot guarantee shortlisting. The "before" score uses your profile data, which has no summary, so that check counts against it.

### Several CVs per application

Each application can hold multiple CVs for the same job (for example a short and a long version). The **CV bar** on the refine screen lets you switch, **+ Duplicate** the current CV, start **+ New from profile**, **Rename** or **Delete**. Every CV keeps its own undo history, chat and score; profile and JD are shared. The overview shows the CV count per application.

**Applications overview:** each job application is a record (one or more tailored CVs + label + job URL). The **Overview** screen lists them. Edit the label and URL inline, upload a new CV for a record, open, or delete. Inside the editor, the **Working on** dropdown switches between records. Existing single-session data is migrated automatically.

Applications are stored per user in Postgres (Supabase) and you sign in with Google. Old localStorage data is uploaded to your account automatically on first sign-in. Only the layout of the sign-in/DB setup is below.

### Database and login setup

1. Create a Supabase project; copy the connection string (transaction pooler) into `DATABASE_URL`.
2. Create a Google OAuth client (redirect URI `http://localhost:3000/api/auth/callback/google`); set `AUTH_GOOGLE_ID` and `AUTH_GOOGLE_SECRET`.
3. `npx auth secret` and put the value in `AUTH_SECRET`.
4. `npm run db:migrate` to create the table.

## Project layout

```
app/api/parse-cv     upload → text (unpdf/mammoth) → CandidateProfile
app/api/parse-jd     text or URL (Readability, SSRF-guarded) → JDProfile
app/api/generate     profile + JD → TailoredCV (validated, fidelity enforced)
app/api/refine       CV + instruction → updated CV
app/api/suggest      CV + one section + instruction → suggestion for that section
app/api/score        CV or profile + JD → score report (rule-based, no AI call)
lib/cvChecks.ts      deterministic recruiter/ATS checks and score weights
lib/jdMatch.ts       JD match (requirements found in the CV) and skill pruning
lib/ruleScore.ts     builds the score report without an AI call
lib/prompts/         all AI prompts. Edit these to tune output.
lib/layout.ts        layout defaults, section ordering, fit-to-page steps, **bold** parsing
lib/schemas.ts       zod schemas (also used as Claude structured-output formats)
lib/rules.ts         business-rule validation and enforcement
lib/export/          PDF (@react-pdf/renderer), DOCX (docx), plain text
components/          UI
```

## Deploy

Works on Vercel: `npx vercel`, then set `ANTHROPIC_API_KEY` in the project's environment variables. If the app is public, put authentication in front of it so others can't spend your API credit. The built-in rate limiter is in-memory (per instance).
