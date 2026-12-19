package dev.vuela.service;

import dev.vuela.dto.Catalog.*;
import dev.vuela.integration.Tmdb;
import dev.vuela.recommendation.Ranker;
import org.springframework.stereotype.Service;
import java.time.LocalDate;
import java.time.Clock;
import java.time.format.DateTimeParseException;
import java.util.*;

@Service
public class CatalogService {
    private final Tmdb tmdb;
    private final Ranker ranker;
    private final Clock clock;

    public CatalogService(Tmdb tmdb, Ranker ranker, Clock clock) {
        this.tmdb = tmdb;
        this.ranker = ranker;
        this.clock = clock;
    }

    public List<Genre> genres() { return tmdb.genres(); }
    public Details details(int id) { return tmdb.details(id); }

    public Page broadcast(Period period) {
        LocalDate today = LocalDate.now(clock);
        LocalDate start = period == Period.month ? today.withDayOfMonth(1) : today.withDayOfYear(1);
        var ranked = tmdb.page("/discover/movie", Map.of(
                "primary_release_date.gte", start,
                "primary_release_date.lte", today,
                "include_adult", false,
                "vote_count.gte", 100,
                "sort_by", "vote_average.desc"));
        var seen = new HashSet<Integer>();
        var channels = ranked.movies().stream()
                .filter(movie -> releasedBetween(movie.date(), start, today))
                .sorted(Comparator.comparingDouble(Movie::rating).reversed())
                .filter(movie -> seen.add(movie.id()))
                .limit(10).toList();
        return new Page(channels, 1, 1);
    }

    private boolean releasedBetween(String date, LocalDate start, LocalDate end) {
        try {
            LocalDate release = LocalDate.parse(date);
            return !release.isBefore(start) && !release.isAfter(end);
        } catch (DateTimeParseException missingDate) {
            return false;
        }
    }

    public Page shelf(Shelf shelf, int page) {
        String path = shelf == Shelf.trending ? "/trending/movie/week" : "/movie/" + shelf;
        return tmdb.page(path, Map.of("page",page));
    }

    public Page explore(Search s) {
        Map<String,Object> params = new HashMap<>();
        params.put("page", Objects.requireNonNullElse(s.page(), 1));
        params.put("include_adult", false);
        if (s.year() != null) params.put("primary_release_year", s.year());
        var sort = Objects.requireNonNullElse(s.sort(), Sort.popularity);
        if (s.q() != null && !s.q().isBlank()) {
            params.put("query", s.q().strip());
            return searchPage(tmdb.page("/search/movie", params), s, sort);
        }
        params.put("sort_by", switch (sort) {
            case popularity -> "popularity.desc";
            case rating -> "vote_average.desc";
            case newest -> "primary_release_date.desc";
        });
        if (sort == Sort.rating) params.put("vote_count.gte", 100);
        if (s.genre() != null) params.put("with_genres", s.genre());
        if (s.rating() != null) params.put("vote_average.gte", s.rating());
        if (s.minutes() != null) {
            params.put("with_runtime.gte", 1);
            params.put("with_runtime.lte", s.minutes());
        }
        return tmdb.page("/discover/movie", params);
    }

    // TMDB search only supports title and year. Keep the upstream page boundaries.
    private Page searchPage(Page page, Search s, Sort sort) {
        var movies = page.movies().stream()
                .filter(m -> s.genre() == null || m.genres().contains(s.genre()))
                .filter(m -> s.rating() == null || m.rating() >= s.rating())
                .filter(m -> s.minutes() == null || fits(m.id(), s.minutes()));
        var ordered = switch (sort) {
            case popularity -> movies;
            case rating -> movies.sorted(Comparator.comparingDouble(Movie::rating).reversed());
            case newest -> movies.sorted(Comparator.comparing(Movie::date).reversed());
        };
        return new Page(ordered.toList(), page.page(), page.pages());
    }

    private boolean fits(int id, int limit) {
        int runtime = tmdb.get("/movie/" + id, Map.of()).path("runtime").asInt();
        return runtime > 0 && runtime <= limit;
    }

    public List<Pick> recommend(Taste taste) {
        var today = LocalDate.now(clock);
        Map<String,Object> params = new HashMap<>();
        params.put("with_runtime.gte", 1);
        params.put("with_runtime.lte", taste.minutes());
        params.put("vote_average.gte", taste.rating());
        params.put("vote_count.gte", 50);
        params.put("primary_release_date.lte", today);
        params.put("sort_by", "popularity.desc");
        var pool = new LinkedHashMap<Integer,Movie>();
        var first = tmdb.page("/discover/movie", params);
        first.movies().forEach(m -> pool.put(m.id(), m));
        if (!taste.genres().isEmpty()) {
            params.put("with_genres", String.join("|", taste.genres().stream().map(String::valueOf).toList()));
        } else {
            params.put("page", 2);
        }
        if (!taste.genres().isEmpty() || first.pages() > 1) {
            tmdb.page("/discover/movie", params).movies().forEach(m -> pool.put(m.id(), m));
        }
        return ranker.rank(List.copyOf(pool.values()), taste, today.getYear());
    }
}
