/**
 * The title, summary and thumbnail of a web page, for the sources of a plant.
 * A browser cannot read other sites itself, so this asks Jina Reader (r.jina.ai),
 * which allows about 20 requests a minute without a key.
 */
import { isWebUrl } from "../lib/conservation";

export interface LinkPreview {
  title: string;
  description: string;
  /** An https thumbnail, or "". */
  image: string;
}

const FAILED = "Could not fetch details from this site.";

const textOf = (value: unknown) => (typeof value === "string" ? value.trim() : "");

/** The first real sentence of a page, for sites that give no summary of their own. */
const firstParagraph = (content: string) =>
  content
    .split(/\n\s*\n/)
    .map((block) =>
      block
        .replace(/!\[[^\]]*\]\([^)]*\)/g, "")
        .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
        .replace(/[*_`]/g, "")
        .trim()
    )
    // menus, headings, tables and keyword lists have no sentence in them
    .find((text) => text.length >= 60 && !/^[#|>-]/.test(text) && /\.(\s|$)/.test(text) && !/cookie|privacy/i.test(text)) ?? "";

/** The first photo a page shows, or links to without any words, asked for over https. */
const firstPhoto = (content: string) =>
  /(?:!\[[^\]]*\]|\[\])\((https?:\/\/[^)\s]+?\.(?:jpe?g|png|webp)(?:\?[^)\s]*)?)(?:\s+"[^"]*")?\)/i
    .exec(content)?.[1]
    .replace(/^http:/, "https:") ?? "";

/** The first https address among a page's details of these names. */
const pictureIn = (meta: Record<string, unknown>, ...names: string[]) =>
  names.flatMap((name) => [meta[name]].flat()).map(textOf).find((address) => address.startsWith("https://")) ?? "";

export async function fetchLinkPreview(url: string): Promise<LinkPreview> {
  if (!isWebUrl(url)) throw new Error(FAILED);

  const response = await fetch(`https://r.jina.ai/${url.trim()}`, {
    headers: { Accept: "application/json" },
    signal: AbortSignal.timeout(20000), // saving a plant waits for this
  }).catch(() => {
    throw new Error(FAILED);
  });
  if (response.status === 429) throw new Error("Too many requests. Wait a minute, then try again.");

  const data = response.ok ? (await response.json().catch(() => null))?.data : null;
  const meta = data?.metadata ?? {};
  const description = textOf(data?.description) || textOf(meta.description) || textOf(meta["og:description"]);
  const picture = pictureIn(meta, "og:image");
  // often a site's general banner, so a photo on the page is preferred to it
  const spare = pictureIn(meta, "og:image:secure_url", "og:image:url");
  const title = textOf(data?.title);

  // a blocked page comes back with a warning and only the block notice as its title
  if (!title || (data.warning && !description && !picture)) throw new Error(FAILED);
  const content = textOf(data.content);
  return { title, description: description || firstParagraph(content), image: picture || firstPhoto(content) || spare };
}
