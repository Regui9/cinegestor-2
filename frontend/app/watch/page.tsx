"use client";
import { useState } from "react";
import { Sparkles, Sun, Flame, Moon, Compass } from "lucide-react";
import { Genre, Grid, Movie, useApi } from "../ui";

export default function Watch() {
  const genres = useApi<Genre[]>("genres");
  const [mood, choose] = useState("uplifting");
  const [ids, select] = useState<number[]>([]);
  const [body, submit] = useState("");
  const { data, status } = useApi<{ movie: Movie; score: number }[]>(
    body ? "recommendations" : "",
    body,
  );
  return (
    <div className="wrap watch">
      <div className="eyebrow">Personal picks</div>
      <h1>
        What should I watch<span>?</span>
      </h1>
      <form
        onChange={() => submit("")}
        onSubmit={(event) => {
          event.preventDefault();
          const form = new FormData(event.currentTarget);
          submit(
            JSON.stringify({
              mood,
              genres: ids,
              minutes: Number(form.get("minutes")),
              rating: Number(form.get("rating")),
              preference: form.get("preference"),
            }),
          );
        }}
      >
        <h2>What’s your mood?</h2>
        <div className="moods">
          {(
            [
              ["uplifting", Sun],
              ["intense", Flame],
              ["thoughtful", Moon],
              ["adventurous", Compass],
            ] as const
          ).map(([name, Icon]) => (
            <button
              key={name}
              type="button"
              aria-pressed={mood === name}
              onClick={() => {
                choose(name);
                submit("");
              }}
            >
              <Icon />
              {name}
            </button>
          ))}
        </div>
        <h2>
          Favorite genres <small>Choose up to five</small>
        </h2>
        {genres.status}
        <div className="chips">
          {genres.data?.map(({ id, name }) => (
            <button
              key={id}
              type="button"
              aria-pressed={ids.includes(id)}
              disabled={ids.length === 5 && !ids.includes(id)}
              onClick={() => {
                select(
                  ids.includes(id) ? ids.filter((i) => i !== id) : [...ids, id],
                );
                submit("");
              }}
            >
              {name}
            </button>
          ))}
        </div>
        <div className="filters">
          <label>
            Time available (min)
            <input
              name="minutes"
              required
              type="number"
              defaultValue={120}
              min={1}
              max={600}
            />
          </label>
          <label>
            Minimum rating
            <input
              name="rating"
              required
              type="number"
              defaultValue={6}
              min={0}
              max={10}
            />
          </label>
          <label>
            Preference
            <select name="preference">
              <option value="balanced">Any era</option>
              <option value="acclaimed">Highly rated</option>
              <option value="recent">Recent releases</option>
              <option value="classic">Classics</option>
            </select>
          </label>
          <button className="primary" disabled={!genres.data}>
            <Sparkles />
            Find my films
          </button>
        </div>
      </form>
      {status}
      {data && (
        <>
          <h2>Your picks</h2>
          <Grid movies={data.map((p) => p.movie)} />
        </>
      )}
    </div>
  );
}
