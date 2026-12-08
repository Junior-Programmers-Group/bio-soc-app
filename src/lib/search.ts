/**
 * Index where `query` starts a word in `text`, or -1. "pine" starts a word in
 * "Fern Pine", and "0003" in "NDDU-0003"; "ine" starts none.
 */
export const wordStart = (text: string, query: string): number => {
  const lower = text.toLowerCase();
  const q = query.trim().toLowerCase();
  if (!q) return -1;
  let from = 0;
  for (;;) {
    const at = lower.indexOf(q, from);
    if (at === -1) return -1;
    if (at === 0 || /[\s/(-]/.test(lower[at - 1])) return at;
    from = at + 1;
  }
};

/** Whether a search matches: it starts a word in one of the texts. */
export const startsAWord = (texts: Array<string | undefined>, query: string): boolean =>
  texts.some((text) => wordStart(text ?? "", query) !== -1);
