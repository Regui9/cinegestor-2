"use client";

import "@fontsource/barlow-condensed/latin-700.css";
import { useEffect, useRef, useState } from "react";
import { Power, Play, ChevronLeft, ChevronRight, X } from "lucide-react";
import { cdn, Genre, Movie } from "./ui";
import { useBroadcast } from "./broadcast";
import { mountCamera } from "./camera";
import { Trailer } from "./trailer";
import s from "./air.module.css";

const pad = (n: number) => String(n).padStart(2, "0");

function Player({
  id,
  alternatives,
  title,
  close,
}: {
  id: string;
  alternatives?: string[];
  title: string;
  close: () => void;
}) {
  const modal = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const root = document.documentElement;
    const previous = root.style.overflow;
    root.style.overflow = "hidden";
    modal.current?.showModal();
    return () => {
      root.style.overflow = previous;
    };
  }, []);
  return (
    <dialog
      className={s.player}
      ref={modal}
      aria-label={title + " trailer"}
      onClose={close}
    >
      <div>
        <strong>{title}</strong>
        <button
          aria-label="Close trailer"
          onClick={() => modal.current?.close()}
        >
          <X />
        </button>
      </div>
      <Trailer id={id} title={title} alternatives={alternatives} />
    </dialog>
  );
}

export default function ZappReel() {
  const [remote, setRemote] = useState(false);
  const [on, power] = useState(false);
  const [channel, tune] = useState(0);
  const [year, period] = useState(false);
  const [playing, play] = useState(false);
  const start = useRef({ x: 0, y: 0 });
  const knob = useRef({ position: 0, moved: false });
  const scene = useRef<HTMLDivElement>(null);
  const list = useBroadcast<Movie[]>(year ? "year" : "month");
  const movies = list.data ?? [];
  const film = movies[channel];
  const genres = useBroadcast<Genre[]>("genres");
  const video = useBroadcast<{ trailer: string | null; trailers?: string[] }>(
    on && film ? "movies/" + film.id : "",
  );
  const trailer = video.data?.trailer;
  function togglePower() {
    if (on && scene.current) scene.current.dataset.used = "true";
    power(!on);
  }
  function change(delta: number) {
    power(true);
    if (!movies.length) return;
    tune((i) => (i + delta + movies.length) % movies.length);
  }
  function switchPeriod(value: boolean) {
    period(value);
    tune(0);
    power(true);
  }
  useEffect(() => mountCamera(scene.current!, setRemote), []);
  useEffect(() => {
    function handle(e: KeyboardEvent) {
      if (playing || e.metaKey || e.ctrlKey || e.altKey || e.repeat) return;
      if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
        e.preventDefault();
        change(e.key === "ArrowRight" ? 1 : -1);
      } else if (e.key.toLowerCase() === "p") {
        togglePower();
      } else if (e.key.toLowerCase() === "t" && on && trailer) play(true);
    }
    window.addEventListener("keydown", handle);
    return () => window.removeEventListener("keydown", handle);
  });
  return (
    <div className={s.travel} ref={scene}>
      <div className={s.studio} data-on={on} data-remote={remote}>
        <div className={s.broadcast}>
          <h1>
            ZAPP <span>REEL</span>
          </h1>
          <span className={s.live} role="status">
            <i />
            {on ? "On air" : "Standby"}
          </span>
        </div>
        <div className={s.desk} />
        <div className={s.scene}>
          <div className={s.set}>
            <div className={s.side} />
            <div className={s.top} />
            <div className={s.case}>
              <div className={s.rim}>
                <div
                  className={s.glass}
                  onTouchStart={(e) =>
                    (start.current = {
                      x: e.touches[0].clientX,
                      y: e.touches[0].clientY,
                    })
                  }
                  onTouchEnd={(e) => {
                    const dx = e.changedTouches[0].clientX - start.current.x;
                    const dy = e.changedTouches[0].clientY - start.current.y;
                    if (on && Math.abs(dx) > Math.max(45, Math.abs(dy) * 1.5))
                      change(dx < 0 ? 1 : -1);
                  }}
                >
                  {on ? (
                    <div
                      className={s.signal}
                      aria-live="polite"
                      aria-atomic="true"
                    >
                      {film ? (
                        <div className={s.program} key={film.id}>
                          {(film.backdrop || film.poster) && (
                            <img
                              alt=""
                              decoding="async"
                              fetchPriority="high"
                              srcSet={
                                film.backdrop
                                  ? `${cdn(film.backdrop, "w780")} 780w, ${cdn(film.backdrop)} 1280w`
                                  : undefined
                              }
                              sizes="100vw"
                              src={cdn((film.backdrop || film.poster)!)}
                            />
                          )}
                          <div className={s.osd}>
                            CH.{pad(channel + 1)}
                            <small>{year ? "This year" : "This month"}</small>
                          </div>
                          <div className={s.copy}>
                            <h2>{film.title}</h2>
                            <div>
                              {[
                                film.date.slice(0, 4),
                                genres.data?.find((g) =>
                                  film.genres.includes(g.id),
                                )?.name,
                                "★ " + film.rating.toFixed(1),
                              ]
                                .filter(Boolean)
                                .join(" · ")}
                            </div>
                            {trailer ? (
                              <button
                                aria-haspopup="dialog"
                                aria-keyshortcuts="T"
                                onClick={() => play(true)}
                              >
                                <Play size={16} fill="currentColor" /> Play
                                trailer
                              </button>
                            ) : video.error ? (
                              <button onClick={video.retry}>
                                Retry trailer
                              </button>
                            ) : (
                              <span>
                                {video.data
                                  ? "Official trailer unavailable"
                                  : video.reconnecting
                                    ? "Establishing signal…"
                                    : "Tuning…"}
                              </span>
                            )}
                          </div>
                        </div>
                      ) : list.error ? (
                        <button onClick={list.retry}>
                          {list.error} · Retry
                        </button>
                      ) : (
                        <span role="status">
                          {list.data
                            ? "No qualifying films yet"
                            : "Establishing signal…"}
                        </span>
                      )}
                    </div>
                  ) : (
                    <button
                      className={s.wake}
                      aria-label="Turn on television"
                      onClick={() => power(true)}
                    >
                      {remote && <span>Press to power on</span>}
                    </button>
                  )}
                </div>
              </div>
              <div className={s.chin}>
                <b>ZAPP REEL</b>
                <span>COLOR MONITOR · ZR–21</span>
              </div>
              <div className={s.panel}>
                <div className={s.readout}>
                  {on && film ? pad(channel + 1) : "--"}
                </div>
                <button
                  className={s.dial}
                  aria-label="Channel dial"
                  title="Click or drag to tune"
                  onPointerDown={(e) => {
                    e.currentTarget.setPointerCapture(e.pointerId);
                    knob.current = {
                      position: e.clientX - e.clientY,
                      moved: false,
                    };
                  }}
                  onPointerMove={(e) => {
                    if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
                    const position = e.clientX - e.clientY;
                    const distance = position - knob.current.position;
                    if (Math.abs(distance) > 26) {
                      knob.current = { position, moved: true };
                      change(Math.sign(distance));
                    }
                  }}
                  onClick={(e) => {
                    if (!e.detail || !knob.current.moved) change(1);
                  }}
                >
                  <i
                    style={{
                      transform: "rotate(" + (-128 + channel * 28) + "deg)",
                    }}
                  />
                </button>
                <span>CHANNEL</span>
                <div className={s.keys}>
                  <button
                    aria-label="Previous channel"
                    onClick={() => change(-1)}
                  >
                    <ChevronLeft />
                  </button>
                  <button aria-label="Next channel" onClick={() => change(1)}>
                    <ChevronRight />
                  </button>
                </div>
                <div className={s.rocker}>
                  <button
                    aria-pressed={!year}
                    onClick={() => switchPeriod(false)}
                  >
                    Month
                  </button>
                  <button
                    aria-pressed={year}
                    onClick={() => switchPeriod(true)}
                  >
                    Year
                  </button>
                </div>
                <div className={s.speaker} />
                <div className={s.power}>
                  <span>
                    <i />
                    POWER
                  </span>
                  <button
                    aria-label="Power"
                    aria-keyshortcuts="P"
                    aria-pressed={on}
                    onClick={togglePower}
                  >
                    <Power />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
        <div className={s.guide}>
          <span>
            <kbd>P</kbd> Power
          </span>
          <span>
            <kbd>←</kbd>
            <kbd>→</kbd> Channel
          </span>
          <span>
            <kbd>T</kbd> Trailer
          </span>
          <span>↓ Scroll to tune</span>
        </div>
        <div className={s.remote} inert={!remote}>
          <div className={s.strip} role="group" aria-label="Channel lineup">
            {movies.map((m, i) => (
              <button
                key={m.id}
                title={m.title}
                aria-label={"CH." + pad(i + 1) + " " + m.title}
                aria-current={on && i === channel ? "true" : undefined}
                onClick={() => {
                  power(true);
                  tune(i);
                }}
              >
                {pad(i + 1)}
              </button>
            ))}
          </div>
          <div className={s.controls}>
            <button
              aria-label="Power"
              aria-keyshortcuts="P"
              aria-pressed={on}
              onClick={togglePower}
            >
              <Power size={18} />
            </button>
            <button aria-pressed={!year} onClick={() => switchPeriod(false)}>
              Month
            </button>
            <button aria-pressed={year} onClick={() => switchPeriod(true)}>
              Year
            </button>
            <button aria-label="Previous channel" onClick={() => change(-1)}>
              <ChevronLeft />
            </button>
            <button aria-label="Next channel" onClick={() => change(1)}>
              <ChevronRight />
            </button>
          </div>
        </div>
        {playing && trailer && (
          <Player
            id={trailer}
            alternatives={video.data?.trailers}
            title={film.title}
            close={() => play(false)}
          />
        )}
      </div>
    </div>
  );
}
