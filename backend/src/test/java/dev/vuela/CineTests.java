package dev.vuela;

import dev.vuela.dto.Catalog.*;
import dev.vuela.integration.Tmdb;
import dev.vuela.recommendation.Ranker;
import dev.vuela.service.CatalogService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.web.servlet.MockMvc;
import java.util.List;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest(properties="TMDB_TOKEN=")
@AutoConfigureMockMvc
class CineTests {
    @Autowired MockMvc api;

    @Test void missingTokenIsExplicit() throws Exception {
        api.perform(get("/api/movies")).andExpect(status().isServiceUnavailable());
        api.perform(get("/api/movies?period=month")).andExpect(status().isServiceUnavailable());
        api.perform(get("/api/movies?period=week")).andExpect(status().isBadRequest());
    }

    @Test void programmingUsesCurrentDatesAndTenHighestRatings() {
        var provider = mock(Tmdb.class);
        var clock = Clock.fixed(Instant.parse("2026-06-15T11:00:00Z"), ZoneOffset.UTC);
        var today = LocalDate.now(clock);
        var films = java.util.stream.IntStream.rangeClosed(1,12)
                .mapToObj(i -> new Movie(i,"Test","",today.toString(),i/2.0,null,null,List.of())).toList();
        var withDuplicate = new java.util.ArrayList<>(films);
        withDuplicate.add(films.getLast());
        when(provider.page(anyString(),anyMap())).thenReturn(new Page(withDuplicate,1,2));
        var service = new CatalogService(provider,new Ranker(),clock);
        for (var period : Period.values()) {
            var result = service.broadcast(period);
            assertEquals(10, result.movies().size());
            assertEquals(12, result.movies().getFirst().id());
            assertEquals(3, result.movies().getLast().id());
            var start = period == Period.month ? today.withDayOfMonth(1) : today.withDayOfYear(1);
            verify(provider,atLeastOnce()).page(eq("/discover/movie"),argThat(params ->
                    start.equals(params.get("primary_release_date.gte")) &&
                    today.equals(params.get("primary_release_date.lte")) &&
                    Integer.valueOf(100).equals(params.get("vote_count.gte")) &&
                    "vote_average.desc".equals(params.get("sort_by"))));
        }
    }

    @Test void invalidParametersNeverReachCatalog() throws Exception {
        for (String path : List.of("/api/movies?page=501","/api/movies?year=1","/api/movies/0","/api/shelves/popular?page=0"))
            api.perform(get(path)).andExpect(status().isBadRequest());
        api.perform(post("/api/recommendations").contentType("application/json").content("{}"))
                .andExpect(status().isBadRequest());
    }

    @Test void rankingUsesMoodGenresYearAndMinimum() {
        var preference = new Taste(Mood.intense,List.of(53),120,7,Preference.classic);
        var matches = new Movie(1,"A","","1990-01-01",8,null,null,List.of(53));
        var other = new Movie(2,"B","","2025-01-01",9,null,null,List.of(35));
        var excluded = new Movie(3,"C","","",6,null,null,List.of(53));
        assertEquals(List.of(new Pick(matches,95),new Pick(other,23)),
            new Ranker().rank(List.of(other,excluded,matches),preference,2026));
    }

    @Test void durationIsAHardFilter() {
        var provider = mock(Tmdb.class);
        when(provider.page(anyString(),anyMap())).thenReturn(new Page(List.of(),1,0));
        new CatalogService(provider,new Ranker(),Clock.systemUTC()).recommend(new Taste(Mood.intense,List.of(),90,6,Preference.recent));
        verify(provider).page(eq("/discover/movie"),argThat(p ->
                Integer.valueOf(90).equals(p.get("with_runtime.lte")) && Integer.valueOf(1).equals(p.get("with_runtime.gte"))));
    }
}
