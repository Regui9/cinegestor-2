"use client";
import Link from "next/link";
import { useState } from "react";
import { ArrowLeft, ArrowRight, Sparkles } from "lucide-react";
import { cdn, Genre, Meta, Page, Rail, useApi } from "./ui";

function Shelf({ slug, title }: { slug: string; title: string }) {
  const { data, status } = useApi<Page>("shelves/" + slug);
  return data ? <Rail title={title} movies={data.movies} /> : status;
}

function Genres() {
  const { data, status } = useApi<Genre[]>("genres");
  return (
    <div className="chips">
      {status}
      {data?.map((g) => (
        <Link href={"/explore?genre=" + g.id} key={g.id}>
          {g.name}
        </Link>
      ))}
    </div>
  );
}

export default function Home() {
  const { data, status, error } = useApi<Page>("shelves/trending");
  const [index, set] = useState(0);
  const features = data?.movies.filter((m) => m.backdrop).slice(0, 5) ?? [];
  const m = features[index];
  if (!data && !error) return <div className="wrap">{status}</div>;
  return (
    <>
      <article className="hero">
        <img
          className="back"
          alt=""
          key={m?.id}
          src={cdn(m?.backdrop || "/8sNiAPPYU14PUepFNeSNGUTiHW.jpg")}
        />
        <div className="copy">
          <div className="eyebrow">
            {m ? "In the spotlight" : "CineGestor  /  Vuela"}
          </div>
          <h1>
            {m?.title || (
              <>
                Find your next
                <br />
                favorite film<span>.</span>
              </>
            )}
          </h1>
          {m ? (
            <>
              <Meta movie={m} />
              <p className="clamp">{m.overview}</p>
            </>
          ) : (
            <p>
              Explore cinema by genre, or let your mood guide tonight’s pick.
            </p>
          )}
          <div className="actions">
            <Link className="primary" href={m ? "/movie/" + m.id : "/explore"}>
              {m ? "View film" : "Explore films"} <ArrowRight />
            </Link>
            <Link className="secondary" href="/watch">
              <Sparkles /> Pick for me
            </Link>
          </div>
        </div>
        {features.length > 1 && (
          <div className="pager">
            <button
              className="circle"
              aria-label="Previous feature"
              onClick={() =>
                set((index + features.length - 1) % features.length)
              }
            >
              <ArrowLeft />
            </button>
            0{index + 1} <span>/ 0{features.length}</span>
            <button
              className="circle"
              aria-label="Next feature"
              onClick={() => set((index + 1) % features.length)}
            >
              <ArrowRight />
            </button>
          </div>
        )}
      </article>
      <div className="shelves">
        {status}
        {data && (
          <>
            <Rail movies={data.movies} title="Trending this week" />
            <Genres />
            <Shelf slug="popular" title="Popular now" />
            <Shelf slug="top_rated" title="Top rated" />
            <Shelf slug="upcoming" title="Coming soon" />
          </>
        )}
      </div>
    </>
  );
}
