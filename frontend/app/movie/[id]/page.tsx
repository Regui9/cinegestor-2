"use client";
import { useParams } from "next/navigation";
import { useState } from "react";
import { Play, X } from "lucide-react";
import { cdn, Meta, Movie, Rail, useApi } from "../../ui";

type Details = {
  movie: Movie;
  minutes: number;
  cast: string[];
  trailer: string | null;
  similar: Movie[];
};
export default function MoviePage() {
  const { id } = useParams<{ id: string }>();
  const { data, status } = useApi<Details>("movies/" + encodeURIComponent(id));
  const [playing, set] = useState(false);
  if (!data) return <div className="wrap">{status}</div>;
  const { movie: m, minutes, cast, trailer, similar } = data;
  return (
    <>
      <article className="hero detail">
        {m.backdrop && <img className="back" alt="" src={cdn(m.backdrop)} />}
        <div className="copy">
          <div className="eyebrow">Film details</div>
          <h1>{m.title}</h1>
          <Meta movie={m} minutes={minutes} />
          <p>{m.overview || "No synopsis available."}</p>
          {!!cast.length && (
            <p className="cast">
              <b>Starring</b> {cast.join(", ")}
            </p>
          )}
          {trailer ? (
            <button className="primary" onClick={() => set(true)}>
              <Play fill="currentColor" /> Watch trailer
            </button>
          ) : (
            <small>Official trailer unavailable</small>
          )}
        </div>
      </article>
      {playing && trailer && (
        <dialog
          ref={(el) => {
            if (el && !el.open) el.showModal();
          }}
          onClose={() => set(false)}
          aria-label="Trailer"
        >
          <button
            autoFocus
            className="circle"
            aria-label="Close trailer"
            onClick={() => set(false)}
          >
            <X />
          </button>
          <iframe
            title={m.title + " trailer"}
            src={
              "https://www.youtube-nocookie.com/embed/" +
              trailer +
              "?autoplay=1"
            }
            allow="autoplay; encrypted-media; picture-in-picture"
            allowFullScreen
          />
          <a
            href={"https://www.youtube.com/watch?v=" + trailer}
            target="_blank"
            rel="noreferrer"
          >
            Watch on YouTube ↗
          </a>
        </dialog>
      )}
      {!!similar.length && <Rail title="Similar films" movies={similar} />}
    </>
  );
}
