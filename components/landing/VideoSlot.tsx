import { YOUTUBE_EMBED_URL } from "./content";

/** Only YouTube embed addresses are shown, so the slot cannot load arbitrary pages. */
const EMBED = /^https:\/\/(www\.)?youtube(-nocookie)?\.com\/embed\/[A-Za-z0-9_-]+(\?[^"'<>\s]*)?$/;

/** The product video. Shows a YouTube embed once YOUTUBE_EMBED_URL is set, otherwise a placeholder. */
export function VideoSlot() {
  if (EMBED.test(YOUTUBE_EMBED_URL)) {
    return (
      <iframe
        src={YOUTUBE_EMBED_URL}
        title="CV Tailor product walkthrough"
        className="h-full w-full rounded-3xl border-0"
        allow="accelerometer; encrypted-media; picture-in-picture"
        allowFullScreen
        loading="lazy"
      />
    );
  }
  return (
    <div className="relative h-full w-full overflow-hidden rounded-3xl bg-gradient-to-br from-blue-900 via-blue-600 to-sky-400">
      <span className="absolute left-6 top-5 text-[13px] font-semibold tracking-wide text-blue-100">Product walkthrough · YouTube video</span>
      <span className="absolute left-1/2 top-1/2 flex h-16 w-16 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-white/95 shadow-lg">
        <span className="ml-1.5 h-0 w-0 border-y-[12px] border-l-[20px] border-y-transparent border-l-blue-600" />
      </span>
      <span className="absolute bottom-4 left-6 text-sm text-white">Replace with your YouTube embed URL (about 2 minutes)</span>
    </div>
  );
}
