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
        new CatalogService(provider,new Ranker()).recommend(new Taste(Mood.intense,List.of(),90,6,Preference.recent));
        verify(provider).page(eq("/discover/movie"),argThat(p ->
                Integer.valueOf(90).equals(p.get("with_runtime.lte")) && Integer.valueOf(1).equals(p.get("with_runtime.gte"))));
    }
}
