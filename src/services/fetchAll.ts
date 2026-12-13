import { ClientResponseError, type ListResult } from "pocketbase";

/** The server answered, but the reply was cut off or unreadable. */
export class IncompleteResponseError extends Error {
  constructor() {
    super("The server sent an incomplete reply, so the plants could not be loaded. Please try again in a moment.");
    this.name = "IncompleteResponseError";
  }
}

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

interface Options {
  /** Tries per page, the first one included. */
  attempts?: number;
  /** Pause before the next try is this times the number of tries so far (ms). */
  backoff?: number;
}

/**
 * One page of a list, tried again when the reply is cut off.
 *
 * The web server in front of PocketBase sometimes stops sending after about 32 KB.
 * The PocketBase client then hands back an empty object instead of an error, so
 * a reply without a proper list is treated as cut off, never as "no records".
 * Errors the server really answered with (401, 403, 404, 400...) are not retried.
 */
const pageWithRetry = async <T>(
  load: () => Promise<ListResult<T>>,
  { attempts = 4, backoff = 400 }: Options
): Promise<ListResult<T>> => {
  let last: unknown;
  for (let attempt = 1; attempt <= attempts; attempt++) {
    try {
      const list = await load();
      if (Array.isArray(list?.items) && typeof list.totalPages === "number") return list;
      last = new IncompleteResponseError();
    } catch (error) {
      const noAnswer = error instanceof ClientResponseError && error.status === 0 && !error.isAbort;
      if (!noAnswer) throw error;
      last = error;
    }
    if (attempt < attempts) await wait(backoff * attempt);
  }
  throw last;
};

/**
 * Every record of a list, loaded in small pages so each reply stays well under the
 * size the web server cuts at. `loadPage` must ask for the total (no skipTotal).
 */
export const fetchAllPages = async <T>(
  loadPage: (page: number) => Promise<ListResult<T>>,
  options: Options = {}
): Promise<T[]> => {
  const first = await pageWithRetry(() => loadPage(1), options);
  const rest = await Promise.all(
    Array.from({ length: Math.max(first.totalPages - 1, 0) }, (_, i) =>
      pageWithRetry(() => loadPage(i + 2), options)
    )
  );
  return [first, ...rest].flatMap((list) => list.items);
};
