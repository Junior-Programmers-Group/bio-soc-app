import { useState } from "react";

const MAX_TRIES = 4;

/**
 * An image address that is requested again when it fails: the university server
 * sometimes cuts a download off partway.
 */
export default function useRetryingSrc(url: string) {
  const [tries, setTries] = useState(1);
  const src = tries === 1 ? url : `${url}${url.includes("?") ? "&" : "?"}try=${tries}`;
  const retry = () => setTries((n) => Math.min(n + 1, MAX_TRIES));
  return { src, retry };
}
