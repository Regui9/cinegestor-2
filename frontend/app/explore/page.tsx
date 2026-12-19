"use client";
import { Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Search } from "lucide-react";
import { Genre, Grid, Page, useApi } from "../ui";

export default function Explore() {
  return (
    <Suspense>
      <SearchPanel />
    </Suspense>
  );
}
function SearchPanel() {
  const url = useSearchParams();
  const router = useRouter();
  const genres = useApi<Genre[]>("genres");
  const { data, status } = useApi<Page>("movies?" + url.toString());
  const go = (page: number) => {
    const params = new URLSearchParams(url);
    params.set("page", String(page));
    router.push("/explore?" + params);
  };
  return (
    <div className="wrap">
      <div className="eyebrow">The catalog</div>
      <h1>Explore</h1>
      <form
        className="filters"
        key={url.toString()}
        onSubmit={(event) => {
          event.preventDefault();
          const params = new URLSearchParams();
          new FormData(event.currentTarget).forEach((value, key) => {
            if (value.toString().trim())
              params.set(key, value.toString().trim());
          });
          router.push("/explore?" + params);
        }}
      >
        <label className="search">
          <Search />
          <input
            autoFocus={url.has("focus")}
            name="q"
            aria-label="Movie title"
            maxLength={100}
            placeholder="Search by film title"
            defaultValue={url.get("q") || ""}
          />
        </label>
        <label>
          Genre
          <select
            name="genre"
            defaultValue={url.get("genre") || ""}
            key={genres.data?.length}
          >
            <option value="">All genres</option>
            {genres.data?.map((g) => (
              <option value={g.id} key={g.id}>
                {g.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Year
          <input
            type="number"
            min="1870"
            max="2100"
            name="year"
            placeholder="Any"
            defaultValue={url.get("year") || ""}
          />
        </label>
        <label>
          Min. rating
          <input
            type="number"
            min="0"
            max="10"
            name="rating"
            placeholder="Any"
            defaultValue={url.get("rating") || ""}
          />
        </label>
        <label>
          Max. minutes
          <input
            type="number"
            min="1"
            max="600"
            name="minutes"
            placeholder="Any"
            defaultValue={url.get("minutes") || ""}
          />
        </label>
        <label>
          Sort by
          <select name="sort" defaultValue={url.get("sort") || "popularity"}>
            <option value="popularity">Top results</option>
            <option value="rating">Highest rated</option>
            <option value="newest">Newest</option>
          </select>
        </label>
        <button className="primary">Search</button>
        <button type="reset" onClick={() => router.push("/explore")}>
          Clear
        </button>
      </form>
      {url.get("q") && (
        <p>
          Title searches apply genre, runtime, rating and sorting within each
          page of results.
        </p>
      )}
      {status}
      {!status && genres.status}
      {data && (
        <>
          <Grid movies={data.movies} />
          {(data.pages > 1 || data.page > 1) && (
            <div className="actions pagination">
              <button
                disabled={data.page <= 1}
                onClick={() => go(data.page - 1)}
              >
                Previous
              </button>
              {data.page} / {data.pages}
              <button
                disabled={data.page >= data.pages}
                onClick={() => go(data.page + 1)}
              >
                Next
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
