"use client";

import Link from "next/link";
import { useCallback, useLayoutEffect, useRef, useState } from "react";
import { gsap } from "gsap";
import { Flip } from "gsap/Flip";
import { ArrowDown, ArrowUpRight, X } from "lucide-react";
import { cdn, Meta, Movie, Page, useApi } from "../../ui";
import { runGallery } from "./motion";
import styles from "./gallery.module.css";

gsap.registerPlugin(Flip);

type Selection = {
  movie: Movie;
  index: number;
  portrait: boolean;
  source: HTMLButtonElement;
};
const folio = (n: number) => String(n).padStart(2, "0");

export default function GalleryLab() {
  const { data, status } = useApi<Page>("shelves/trending");
  const movies = data?.movies.filter((m) => m.backdrop || m.poster);
  return (
    <div className={styles.lab}>
      {movies?.length ? (
        <Wall movies={movies} />
      ) : (
        <div className={styles.status}>
          {status ?? <p role="status">No film images available this week.</p>}
        </div>
      )}
    </div>
  );
}

function Wall({ movies }: { movies: Movie[] }) {
  const viewport = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLDivElement>(null);
  const [selection, select] = useState<Selection | null>(null);
  const gallery = useRef<ReturnType<typeof runGallery> | null>(null);
  useLayoutEffect(() => {
    const engine = runGallery(viewport.current!, canvas.current!);
    gallery.current = engine;
    return engine.destroy;
  }, []);
  const exit = useCallback(() => {
    select(null);
    gallery.current?.resume();
  }, []);
  return (
    <>
      <div
        className={styles.viewport}
        ref={viewport}
        role="region"
        tabIndex={0}
        aria-label="Trending films. Scroll vertically or use arrow keys. Press Enter on a film for information."
      >
        <div className={styles.canvas} ref={canvas}>
          {movies.map((movie, index) => {
            const portrait =
              !!movie.poster &&
              (!movie.backdrop || [0, 5, 7, 9].includes(index % 11));
            const path = portrait ? movie.poster : movie.backdrop;
            return (
              <button
                key={movie.id}
                data-portrait={portrait}
                aria-haspopup="dialog"
                onClick={(e) => {
                  gallery.current?.freeze();
                  select({ movie, index, portrait, source: e.currentTarget });
                }}
              >
                <span
                  className={styles.frame}
                  data-flip-id={"film-" + movie.id}
                >
                  <img
                    alt=""
                    draggable={false}
                    src={cdn(path!, portrait ? "w500" : "w780")}
                    onError={(e) => {
                      e.currentTarget.hidden = true;
                    }}
                  />
                </span>
                <span className={styles.legend}>
                  <span>{folio(index + 1)}</span>
                  <strong>{movie.title}</strong>
                  <time>{movie.date.slice(0, 4)}</time>
                </span>
              </button>
            );
          })}
        </div>
      </div>
      <div className={styles.margin}>
        <span>
          <i /> Trending this week
        </span>
        <span>
          <ArrowDown size={14} /> Scroll to explore
        </span>
        <span>{folio(movies.length)} films</span>
      </div>
      {selection && <Projection selection={selection} exit={exit} />}
    </>
  );
}

function Projection({
  selection,
  exit,
}: {
  selection: Selection;
  exit: () => void;
}) {
  const { source, movie, index, portrait } = selection;
  const dialog = useRef<HTMLDialogElement>(null);
  const image = useRef<HTMLDivElement>(null);
  const notes = useRef<HTMLDivElement>(null);
  const close = useRef(() => {});
  const { data } = useApi<{ minutes: number; cast: string[] }>(
    "movies/" + movie.id,
  );
  useLayoutEffect(() => {
    const panel = dialog.current!,
      photo = image.current!,
      copy = notes.current!;
    const original = source.firstElementChild as HTMLElement;
    const motion = !matchMedia("(prefers-reduced-motion: reduce)").matches;
    const state = Flip.getState(original);
    const scene = gsap.context(() => {
      panel.showModal();
      if (!motion) return;
      gsap.set(original, { visibility: "hidden" });
      gsap.from(panel, { backgroundColor: "rgba(16,16,15,0)", duration: 0.48 });
      Flip.from(state, {
        targets: photo,
        duration: 0.85,
        ease: "power4.inOut",
      });
      gsap.from(copy, {
        opacity: 0,
        y: 20,
        duration: 0.45,
        delay: 0.45,
        ease: "power2.out",
      });
    });
    let closing = false;
    close.current = () => {
      if (closing) return;
      closing = true;
      if (!motion) {
        exit();
        return;
      }
      Flip.killFlipsOf(photo, true);
      gsap.killTweensOf([copy, panel]);
      gsap.to(copy, { opacity: 0, duration: 0.16 });
      gsap.to(panel, { backgroundColor: "rgba(16,16,15,0)", duration: 0.5 });
      Flip.fit(photo, original, {
        duration: 0.62,
        ease: "power3.inOut",
        onComplete: exit,
      });
    };
    return () => {
      gsap.killTweensOf([panel, copy, photo]);
      scene.revert();
      panel.close();
      source.focus({ preventScroll: true });
    };
  }, [selection, exit, source]);

  return (
    <dialog
      className={styles.projection}
      ref={dialog}
      aria-labelledby="film-title"
      onCancel={(e) => {
        e.preventDefault();
        close.current();
      }}
    >
      <button
        className={styles.close}
        onClick={() => close.current()}
        autoFocus
        aria-label="Close film preview"
      >
        Close <X size={20} />
      </button>
      <div
        className={styles.still}
        ref={image}
        data-portrait={portrait}
        data-flip-id={"film-" + movie.id}
      >
        <img
          alt=""
          src={cdn(
            (portrait ? movie.poster : movie.backdrop)!,
            portrait ? "w500" : "w780",
          )}
        />
      </div>
      <div className={styles.notes} ref={notes}>
        <small>Film {folio(index + 1)} / Trending this week</small>
        <h1 id="film-title">{movie.title}</h1>
        <Meta movie={movie} minutes={data?.minutes} />
        {movie.overview && <p>{movie.overview}</p>}
        {data?.cast.length ? (
          <p className={styles.cast}>With {data.cast.slice(0, 4).join(", ")}</p>
        ) : null}
        <Link href={"/movie/" + movie.id}>
          Full details <ArrowUpRight size={17} />
        </Link>
      </div>
    </dialog>
  );
}
