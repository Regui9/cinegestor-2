"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ArrowUpRight, ChevronDown, Star } from "lucide-react";
import { cdn, Genre, Movie, Page, useApi } from "./ui";
import "./gallery.css";

const collections = [
  ["trending", "Trending"],
  ["popular", "Popular"],
  ["top_rated", "Top rated"],
  ["upcoming", "Upcoming"],
];
const number = (n: number) => String(n).padStart(2, "0");

export default function Home() {
  const router = useRouter();
  const [shelf, select] = useState("trending");
  const { data, status } = useApi<Page>("shelves/" + shelf);
  const genres = useApi<Genre[]>("genres");
  return (
    <div className="archive">
      <div className="collection">
        <div className="edition">Beyond the frame</div>
        <div className="switches" role="group" aria-label="Film collection">
          {collections.map(([key, label]) => (
            <button
              key={key}
              aria-pressed={key === shelf}
              onClick={() => select(key)}
            >
              {label}
            </button>
          ))}
        </div>
        <label className="genre-menu">
          Genres <ChevronDown size={15} />
          <select
            aria-label="Explore by genre"
            value=""
            onChange={(e) => {
              if (e.target.value)
                router.push("/explore?genre=" + e.target.value);
            }}
          >
            <option value="" disabled>
              {genres.error ? "Genres unavailable" : "Explore by genre"}
            </option>
            {genres.data?.map((g) => (
              <option key={g.id} value={g.id}>
                {g.name}
              </option>
            ))}
          </select>
        </label>
      </div>
      {data?.movies.length ? (
        <Gallery key={shelf} movies={data.movies} genres={genres.data ?? []} />
      ) : (
        <div className="archive-state">
          {status ?? (
            <p role="status">
              No films in this collection. Select another collection.
            </p>
          )}
        </div>
      )}
    </div>
  );
}

function Still({ movie, small = false }: { movie: Movie; small?: boolean }) {
  const [failed, setFailed] = useState(false);
  const path = movie.backdrop || movie.poster;
  return path && !failed ? (
    <img
      draggable={false}
      alt=""
      src={cdn(
        path,
        small
          ? movie.backdrop
            ? "w300"
            : "w185"
          : movie.backdrop
            ? "w1280"
            : "w500",
      )}
      onError={() => setFailed(true)}
    />
  ) : (
    <span>Frame unavailable</span>
  );
}

function Gallery({ movies, genres }: { movies: Movie[]; genres: Genre[] }) {
  const [index, setIndex] = useState(0);
  const stage = useRef<HTMLDivElement>(null);
  const strip = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; id: number } | null>(null);
  const blockClick = useRef(false);
  const count = movies.length;
  const movie = movies[index];

  function move(delta: number) {
    stage.current?.classList.toggle("backward", delta < 0);
    setIndex((i) => (i + delta + count) % count);
  }

  useEffect(() => {
    const track = strip.current!;
    const active = track.children[index] as HTMLElement;
    if (track.contains(document.activeElement))
      active.focus({ preventScroll: true });
    track.scrollLeft =
      active.offsetLeft - (track.clientWidth - active.offsetWidth) / 2;
  }, [index]);

  useEffect(() => {
    if (count < 2) return;
    const surface = stage.current!;
    let distance = 0,
      last = 0,
      locked = false;
    function wheel(event: WheelEvent) {
      if (event.ctrlKey) return;
      const dx = event.shiftKey && !event.deltaX ? event.deltaY : event.deltaX;
      if (!dx || (!event.shiftKey && Math.abs(dx) < Math.abs(event.deltaY)))
        return;
      event.preventDefault();
      if (event.timeStamp - last > 140) {
        distance = 0;
        locked = false;
      }
      last = event.timeStamp;
      distance += dx * (event.deltaMode === 0 ? 1 : 32);
      if (!locked && Math.abs(distance) >= 32) {
        locked = true;
        move(Math.sign(distance));
      }
    }
    function key(event: KeyboardEvent) {
      if (
        event.altKey ||
        event.ctrlKey ||
        event.metaKey ||
        event.target instanceof HTMLSelectElement
      )
        return;
      const delta =
        event.key === "ArrowLeft" ? -1 : event.key === "ArrowRight" ? 1 : 0;
      if (!delta) return;
      event.preventDefault();
      move(delta);
    }
    surface.addEventListener("wheel", wheel, { passive: false });
    window.addEventListener("keydown", key);
    return () => {
      surface.removeEventListener("wheel", wheel);
      window.removeEventListener("keydown", key);
    };
  }, [count]);

  function resetDrag() {
    drag.current = null;
    stage.current?.style.removeProperty("--drag");
  }

  return (
    <div
      className="projector"
      role="region"
      aria-label="Film gallery"
      aria-roledescription="carousel"
    >
      <div
        className="stage"
        ref={stage}
        onPointerDown={(e) => {
          if (!e.isPrimary || e.button !== 0 || count < 2) return;
          blockClick.current = false;
          drag.current = { x: e.clientX, id: e.pointerId };
          (e.target as HTMLElement).setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          if (drag.current?.id !== e.pointerId) return;
          const d = e.clientX - drag.current.x;
          if (Math.abs(d) > 6) blockClick.current = true;
          e.currentTarget.style.setProperty(
            "--drag",
            Math.max(-110, Math.min(110, d * 0.45)) + "px",
          );
        }}
        onPointerUp={(e) => {
          if (drag.current?.id !== e.pointerId) return;
          const delta = e.clientX - drag.current.x;
          if (Math.abs(delta) > 34) move(delta > 0 ? -1 : 1);
          resetDrag();
        }}
        onPointerCancel={resetDrag}
        onClickCapture={(e) => {
          if (blockClick.current && e.detail) {
            e.preventDefault();
            e.stopPropagation();
            blockClick.current = false;
          }
        }}
        onDragStart={(e) => e.preventDefault()}
      >
        {count > 1 &&
          [-1, 1].map((offset) => {
            const neighbor = (index + offset + count) % count;
            return (
              <button
                key={offset}
                className={offset < 0 ? "wing left" : "wing right"}
                tabIndex={-1}
                aria-label={"Select " + movies[neighbor].title}
                onClick={() => move(offset)}
              >
                <Still key={movies[neighbor].id} movie={movies[neighbor]} />
              </button>
            );
          })}
        <Link
          href={"/movie/" + movie.id}
          draggable={false}
          className="exposure"
          aria-label={"View " + movie.title}
        >
          <Still key={movie.id} movie={movie} />
          <i aria-hidden="true" />
          <i aria-hidden="true" />
        </Link>
      </div>

      <div className="caption">
        {[-1, 1].map((dir) => (
          <button
            key={dir}
            className={dir === 1 ? "advance" : "reverse"}
            disabled={count < 2}
            onClick={() => move(dir)}
            aria-label={dir === 1 ? "Next film" : "Previous film"}
          >
            <svg
              viewBox="0 0 72 22"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              aria-hidden="true"
            >
              <path d="M0 11H70M60 1L70 11L60 21" />
            </svg>
          </button>
        ))}
        <div aria-live="polite" aria-atomic="true" className="film">
          <div key={movie.id}>
            <h1 className={movie.title.length > 32 ? "long" : undefined}>
              <Link href={"/movie/" + movie.id}>{movie.title}</Link>
            </h1>
            <div className="facts">
              <span>{movie.date.slice(0, 4) || "TBA"}</span>
              {genres
                .filter((g) => movie.genres.includes(g.id))
                .slice(0, 2)
                .map((g) => (
                  <Link href={"/explore?genre=" + g.id} key={g.id}>
                    {g.name}
                  </Link>
                ))}
              <span>
                <Star size={12} fill="currentColor" aria-label="Rating" />
                {movie.rating ? movie.rating.toFixed(1) : "NR"}
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="transport">
        <div className="counter">
          <b>{number(index + 1)}</b> / {number(count)}
        </div>
        <div
          className="strip"
          ref={strip}
          role="group"
          aria-label="Select a frame"
        >
          {movies.map((m, i) => (
            <button
              key={m.id}
              aria-label={number(i + 1) + " " + m.title}
              tabIndex={i === index ? 0 : -1}
              aria-current={i === index ? "true" : undefined}
              onClick={() => move(i - index)}
            >
              <Still movie={m} small />
            </button>
          ))}
        </div>
        <Link className="open-film" href={"/movie/" + movie.id}>
          View film <ArrowUpRight size={17} />
        </Link>
      </div>
    </div>
  );
}
