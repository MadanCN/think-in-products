import dims from "./image-dims.json";

// Images go through Next's image optimiser: each browser gets a WebP/AVIF copy sized to
// the screen, instead of the full original. Works for local files and the hosts allowed
// in next.config.ts. Anything else is used as is.
const OPTIMISABLE = [/^\/(?!_next\/)/, /^https:\/\/[a-z0-9-]+\.supabase\.co\//, /^https:\/\/(commons|upload)\.wikimedia\.org\//];
const WIDTHS = [640, 828, 1080, 1200, 1920];

const optimised = (src: string, w: number) => `/_next/image?url=${encodeURIComponent(src)}&w=${w}&q=75`;

export function imgProps(src: string, opts: { sizes?: string; max?: number } = {}) {
  const size = (dims as unknown as Record<string, [number, number]>)[src.split("?")[0]];
  const base = { width: size?.[0], height: size?.[1] };
  if (!src || src.endsWith(".svg") || src.endsWith(".gif") || !OPTIMISABLE.some((r) => r.test(src))) return { src, ...base };
  const max = opts.max ?? 1920;
  const widths = WIDTHS.filter((w) => w <= max && (!size || w <= Math.max(size[0], 640)));
  const list = widths.length ? widths : [640];
  return {
    src: optimised(src, list[list.length - 1]),
    srcSet: list.map((w) => `${optimised(src, w)} ${w}w`).join(", "),
    sizes: opts.sizes ?? "(max-width: 760px) 100vw, 1020px",
    ...base,
  };
}
