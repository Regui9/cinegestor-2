package dev.vuela;

import dev.vuela.dto.Catalog.*;
import dev.vuela.integration.Tmdb;
import dev.vuela.recommendation.Ranker;
import dev.vuela.service.CatalogService;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class ProgrammingTests {
    private final Tmdb tmdb = mock(Tmdb.class);

    private CatalogService on(String day) {
        var clock = Clock.fixed(Instant.parse(day + "T12:00:00Z"), ZoneOffset.UTC);
        return new CatalogService(tmdb, new Ranker(), clock);
    }

    private Movie film(int id, String date, double rating) {
        return new Movie(id, "Fixture", "", date, rating, null, null, List.of());
    }

    @ParameterizedTest
    @CsvSource({
        "month,2024-02-29,2024-02-01,2024-01-31,2024-03-01",
        "year,2024-02-29,2024-01-01,2023-12-31,2024-03-01",
        "month,2025-01-01,2025-01-01,2024-12-31,2025-01-02",
        "year,2025-12-31,2025-01-01,2024-12-31,2026-01-01"
    })
    void inclusiveCalendarBoundaries(Period period, String today, String start, String before, String after) {
        var movies = List.of(film(1, before, 10), film(2, start, 7), film(3, today, 8),
                film(4, after, 9), film(5, "", 9), film(6, "2024-02-31", 9));
        when(tmdb.page(anyString(), anyMap())).thenReturn(new Page(movies, 1, 1));

        var result = on(today).broadcast(period);
        assertEquals(List.of(3, 2), result.movies().stream().map(Movie::id).toList());
        verify(tmdb).page(eq("/discover/movie"), argThat(params ->
                start.equals(params.get("primary_release_date.gte").toString()) &&
                today.equals(params.get("primary_release_date.lte").toString())));
    }

    @Test void uniqueIdsKeepHighestScore() {
        var movies = List.of(film(1,"2026-02-02",6),film(1,"2026-02-02",9),film(2,"2026-01-10",8));
        when(tmdb.page(anyString(), anyMap())).thenReturn(new Page(movies, 1, 1));
        var service = on("2026-02-18");
        assertEquals(List.of(movies.get(1)), service.broadcast(Period.month).movies());
        assertEquals(List.of(movies.get(1), movies.get(2)), service.broadcast(Period.year).movies());
    }

    @Test void emptyPeriodDoesNotSubstituteOtherFilms() {
        when(tmdb.page(anyString(), anyMap())).thenReturn(new Page(List.of(),1,0));
        assertTrue(on("2026-01-01").broadcast(Period.month).movies().isEmpty());
    }
}