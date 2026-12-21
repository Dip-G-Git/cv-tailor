/**
 * Everything the landing page says, in one place. Placeholders are marked as such and must be
 * replaced before launch: there are no real testimonials, no real video and no real customers yet.
 */

/** Set to an MP4 URL or an embed URL (YouTube, Vimeo, Loom) to replace the animated walkthrough. */
export const PROMO_VIDEO_URL = "";

export const STEPS = [
  { title: "Upload your CV", body: "Drop in a PDF, Word or text file. We turn it into editable details in seconds." },
  { title: "Paste the job", body: "Add the job description or its link. We pick out the keywords the employer cares about." },
  { title: "See your match", body: "Get a JD match score, a CV score and a checklist of what to fix before you apply." },
  { title: "Tailor and download", body: "Ask for changes in plain English, then download a two-page Word or PDF CV." },
];

export const FEATURES = [
  { title: "JD match score", body: "A clear percentage showing how well your CV matches this specific job." },
  { title: "CV score", body: "A separate score for the CV itself: structure, clarity and impact." },
  { title: "Keyword panel", body: "The terms the job asks for, and which ones your CV already covers." },
  { title: "Checklist panel", body: "Concrete fixes, one by one, so nothing important is left out." },
  { title: "AI prompt editor", body: "Type \u201cmake the summary shorter\u201d and watch the CV update straight away." },
  { title: "Word and PDF", body: "Download an editable Word file or a print-ready PDF in one click." },
  { title: "Two pages, plain English", body: "Short, readable CVs with a two-page limit and no jargon added." },
];

export const PRICING = [
  {
    name: "Weekly",
    price: "$7",
    period: "per week",
    note: "Best for a short, focused job search.",
    highlight: false,
  },
  {
    name: "Monthly",
    price: "$19",
    period: "per month",
    note: "Tailor a CV for every application. India: \u20B9999 per month.",
    highlight: true,
  },
  {
    name: "Yearly",
    price: "$149",
    period: "per year",
    note: "About $12 a month. Best value for a long search.",
    highlight: false,
  },
];

/** PLACEHOLDER: not real testimonials. Replace with permissioned quotes from real users. */
export const TESTIMONIALS = [
  {
    quote: "[Placeholder] A short quote about how the match score helped this person apply with confidence.",
    name: "Placeholder name A",
    role: "Placeholder role",
  },
  {
    quote: "[Placeholder] A short quote about getting a CV ready in one evening instead of a weekend.",
    name: "Placeholder name B",
    role: "Placeholder role",
  },
  {
    quote: "[Placeholder] A short quote about the two-page limit keeping the CV readable.",
    name: "Placeholder name C",
    role: "Placeholder role",
  },
];

export const FAQ = [
  {
    q: "Do you change my facts?",
    a: "No. Companies, client names, job titles and dates stay exactly as you entered them. We tailor the wording and keywords around them.",
  },
  {
    q: "Is my CV private?",
    a: "Yes. Your CVs are tied to your Google account and only you can see them.",
  },
  {
    q: "How long is the CV?",
    a: "Two pages at most. Each new CV is capped at two pages, so it stays easy to read.",
  },
  {
    q: "How do I get started?",
    a: "Sign up with Google. Upload your CV, paste a job description and you will have a first tailored version in minutes.",
  },
  {
    q: "Which file formats can I download?",
    a: "Word (.docx) and PDF.",
  },
];
