"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Search, Star } from "lucide-react";

export type Genre = { id: number; name: string };
export type Movie = {
  id: number;
  title: string;
  overview: string;
  date: string;
  rating: number;
  poster: string | null;
  backdrop: string | null;
  genres: number[];
};
export type Page = { movies: Movie[]; page: number; pages: number };
export const cdn = (path: string, size = "w1280") =>
  "https://image.tmdb.org/t/p/" + size + path;
export function Header() {
  const path = usePathname();
  if (path === "/") return null;
  return (
    <header>
      <Link href="/" className="brand" aria-label="CineGestor home">
        <svg
          viewBox="0 0 42 32"
          width="39"
          height="30"
          aria-hidden="true"
          fill="currentColor"
        >
          <path d="M10 1H18L8 31H0ZM22 1H30L20 31H12ZM34 1H42L32 31H24Z" />
        </svg>
        CineGestor
      </Link>
      <nav aria-label="Main">
        {[
          ["/", "Home"],
          ["/explore", "Explore"],
          ["/watch", "What should I watch?"],
        ].map(([url, label]) => (
          <Link
            key={url}
            href={url}
            aria-current={path === url ? "page" : undefined}
          >
            {label}
          </Link>
        ))}
      </nav>
      <Link
        className="lookup"
        href="/explore?focus=1"
        aria-label="Search films"
      >
        <Search size={19} aria-hidden="true" /> Search
      </Link>
    </header>
  );
}
export function useApi<T>(path: string, body?: string) {
  const [state, set] = useState<{ key: string; data?: T; error?: string }>({
    key: "",
  });
  const [attempt, retry] = useState(0);
  const key = JSON.stringify([path, body, attempt]);
  useEffect(() => {
    if (!path) return;
    const controller = new AbortController();
    fetch("/api/" + path, {
      signal: controller.signal,
      ...(body
        ? {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body,
          }
        : {}),
    })
      .then(async (res) => {
        const result = await res.json().catch(() => null);
        if (!res.ok || !result)
          throw Error(
            result?.detail ||
              "Could not reach the catalog. Check the Spring server.",
          );
        if (!controller.signal.aborted) set({ key, data: result });
      })
      .catch((e) => {
        if (!controller.signal.aborted) set({ key, error: e.message });
      });
    return () => controller.abort();
  }, [key, path, body]);
  const { data, error } =
    state.key === key ? state : { data: undefined, error: undefined };
  const status = error ? (
    <div className="notice" role="alert">
      {error}{" "}
      <button onClick={() => retry((n) => n + 1)} type="button">
        Try again
      </button>
    </div>
  ) : path && !data ? (
    <p className="loading" role="status">
      Loading films…
    </p>
  ) : null;
  return { data, error, status };
}

export function Score({ movie: m }: { movie: Movie }) {
  return (
    <span className="score">
      <Star size={14} fill="currentColor" />
      {m.rating ? m.rating.toFixed(1) : "NR"}
    </span>
  );
}

export function Grid({
  movies,
  rail = false,
}: {
  movies: Movie[];
  rail?: boolean;
}) {
  if (!movies.length)
    return (
      <p role="status">
        No films found here. Try another page or broaden your filters.
      </p>
    );
  return (
    <div className={rail ? "rail" : "grid"}>
      {movies.map((m) => (
        <Link key={m.id} className="poster" href={"/movie/" + m.id}>
          <div>
            {m.poster ? (
              <img src={cdn(m.poster, "w342")} loading="lazy" alt="" />
            ) : (
              <span>Poster unavailable</span>
            )}
          </div>
          <strong>{m.title}</strong>
          <small>
            {m.date.slice(0, 4) || "TBA"} <Score movie={m} />
          </small>
        </Link>
      ))}
    </div>
  );
}

export function Rail({ movies, title }: { movies: Movie[]; title: string }) {
  const ref = useRef<HTMLDivElement>(null);
  function scroll(direction: number) {
    const row = ref.current?.firstElementChild;
    if (row)
      row.scrollBy({
        left: direction * row.clientWidth * 0.9,
        behavior: "smooth",
      });
  }
  return (
    <section>
      <div className="row">
        <h2>{title}</h2>
        <button
          className="circle"
          onClick={() => scroll(-1)}
          aria-label={"Previous " + title}
        >
          <ArrowLeft />
        </button>
        <button
          className="circle"
          onClick={() => scroll(1)}
          aria-label={"Next " + title}
        >
          <ArrowRight />
        </button>
      </div>
      <div ref={ref}>
        <Grid movies={movies} rail />
      </div>
    </section>
  );
}

export function Meta({
  movie: m,
  minutes,
}: {
  movie: Movie;
  minutes?: number;
}) {
  const { data } = useApi<Genre[]>("genres");
  return (
    <div className="meta">
      <Score movie={m} />
      {m.date.slice(0, 4)}
      {!!minutes && (
        <span>
          {Math.floor(minutes / 60)}h {minutes % 60}m
        </span>
      )}
      {data
        ?.filter((g) => m.genres.includes(g.id))
        .map((g) => (
          <Link key={g.id} href={"/explore?genre=" + g.id}>
            {g.name}
          </Link>
        ))}
    </div>
  );
}
