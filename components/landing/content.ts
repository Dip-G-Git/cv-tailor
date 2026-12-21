/**
 * Everything the landing page says, in one place. Placeholders are marked as such and must be
 * replaced before launch: there are no real testimonials, no real video and no real customers yet.
 */

/** Set to a YouTube embed URL (https://www.youtube-nocookie.com/embed/VIDEO_ID) to show the product video. */
export const YOUTUBE_EMBED_URL = "";

/** Set to an MP4 URL or an embed URL to play in the product tour dialog instead of the animated walkthrough. */
export const PROMO_VIDEO_URL = "";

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
