import { useEffect, useState } from "react";
import type { Page, Movie } from "./ui";

const cache = new Map<
  string,
  { expires: number; response: Promise<unknown> }
>();

// Share in-flight requests, including React's development remount.
function read<T>(path: string): Promise<T> {
  const cached = cache.get(path);
  if (cached && cached.expires > Date.now())
    return cached.response as Promise<T>;
  const response = fetch("/api/" + path, { signal: AbortSignal.timeout(12000) })
    .then(async (res) => {
      if (!res.ok)
        throw new Error(
          res.status === 429 ? "Signal busy" : "Signal unavailable",
        );
      return res.json();
    })
    .catch((err) => {
      cache.delete(path);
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
  const [state, set] = useState<{ key: string; data?: T; error?: string }>({
    key: "",
  });
  useEffect(() => {
    if (!key) return;
    let active = true;
    const request =
      key === "month" || key === "year" ? lineup(key) : read<T>(key);
    request
      .then((data) => {
        if (active) set({ key, data: data as T });
      })
      .catch((err) => {
        if (active)
          set({
            key,
            error:
              err.message === "Signal busy"
                ? err.message
                : "Signal unavailable",
          });
      });
    return () => {
      active = false;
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
