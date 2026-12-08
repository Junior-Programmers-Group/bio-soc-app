import { useState } from "react";

const MAX_TRIES = 4;

/**
 * An image address that is requested again when it fails: the university server
 * sometimes cuts a download off partway. `failed` turns true once every try has.
 */
export default function useRetryingSrc(url: string) {
  // counted per address, so a new photo gets a fresh set of tries
  const [state, setState] = useState({ url, errors: 0 });
  const errors = state.url === url ? state.errors : 0;
  const tries = Math.min(errors + 1, MAX_TRIES);
  const src = tries === 1 ? url : `${url}${url.includes("?") ? "&" : "?"}try=${tries}`;
  const retry = () => setState({ url, errors: errors + 1 });
  return { src, retry, failed: errors >= MAX_TRIES };
}
