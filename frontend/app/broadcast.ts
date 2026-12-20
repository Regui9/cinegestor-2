import { useEffect, useState } from "react";
import type { Page, Movie } from "./ui";

const cache = new Map<
  string,
  { expires: number; response: Promise<unknown> }
>();

// Give a sleeping service about a minute, even if the gateway fails fast.
const wakeWindow = 65000;
const retryAt = [2000, 7000, 17000, 35000, wakeWindow];
class TemporaryFailure extends Error {}

// Share in-flight requests, including React's development remount.
function read<T>(path: string): Promise<T> {
  const cached = cache.get(path);
  if (cached && cached.expires > Date.now())
    return cached.response as Promise<T>;
  const timeout = AbortSignal.timeout(12000);
  const response = fetch("/api/" + path, { signal: timeout })
    .then(async (res) => {
      if (res.status === 429) throw new Error("Signal busy");
      if (res.status === 504) throw new TemporaryFailure("Signal timed out");
      if (res.status === 502 || res.status === 503)
        throw new TemporaryFailure("Signal unavailable");
      if (!res.ok) throw new Error("Signal unavailable");
      return res.json();
    })
    .catch((err) => {
      cache.delete(path);
      if (timeout.aborted) throw new TemporaryFailure("Signal timed out");
      if (err instanceof TypeError)
        throw new TemporaryFailure("Signal unavailable");
      throw err;
    });
  cache.set(path, { response, expires: Date.now() + 600000 });
  return response;
}

async function lineup(period: string): Promise<Movie[]> {
  const now = new Date();
  const today = [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, "0"),
    String(now.getDate()).padStart(2, "0"),
  ].join("-");
  const from = period === "year" ? today.slice(0, 4) : today.slice(0, 7);
  const query = "movies?sort=rating&year=" + now.getFullYear();
  let result = await read<Page>(query + "&period=" + period);
  const films = new Map<number, Movie>();
  // Updated Spring returns one ranked page. Older instances ignore period and
  // return the year's rating-ordered pages, with the same 100-vote threshold.
  for (let page = 1; ; page++) {
    for (const movie of result.movies) {
      if (
        movie.date.startsWith(from + "-") &&
        movie.date <= today &&
        !films.has(movie.id)
      ) {
        films.set(movie.id, movie);
      }
    }
    if (films.size >= 10 || page >= result.pages) break;
    result = await read<Page>(query + "&page=" + (page + 1));
  }
  return [...films.values()].sort((a, b) => b.rating - a.rating).slice(0, 10);
}

export function useBroadcast<T>(key: string) {
  const [attempt, retry] = useState(0);
  const [state, set] = useState<{
    key: string;
    data?: T;
    error?: string;
    reconnecting?: boolean;
  }>({
    key: "",
  });
  useEffect(() => {
    if (!key) return;
    let active = true;
    set({ key });
    const started = Date.now();
    let retries = 0;
    async function tune() {
      try {
        const data = await (key === "month" || key === "year"
          ? lineup(key)
          : read<T>(key));
        if (active) set({ key, data: data as T });
      } catch (err) {
        if (!active) return;
        const elapsed = Date.now() - started;
        const next = retryAt[retries++];
        if (
          err instanceof TemporaryFailure &&
          next !== undefined &&
          elapsed < wakeWindow
        ) {
          set({ key, reconnecting: true });
          timer = setTimeout(tune, Math.max(1000, next - elapsed));
          return;
        }
        set({
          key,
          error:
            err instanceof Error &&
            ["Signal busy", "Signal timed out"].includes(err.message)
              ? err.message
              : "Signal unavailable",
        });
      }
    }
    // Skip intermediate channels while the dial is moving.
    let timer = setTimeout(
      tune,
      key.startsWith("movies/") && !cache.has(key) ? 120 : 0,
    );
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [key, attempt]);
  return {
    ...(key === state.key ? state : {}),
    retry: () => {
      set({ key: "" });
      retry((n) => n + 1);
    },
  };
}
