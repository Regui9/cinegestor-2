package dev.vuela;

import org.junit.jupiter.api.*;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.cache.CacheManager;
import org.springframework.context.annotation.*;
import org.springframework.http.HttpStatus;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.web.client.RestClient;

import java.net.http.HttpTimeoutException;

import static org.hamcrest.Matchers.*;
import static org.springframework.http.MediaType.APPLICATION_JSON;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.requestTo;
import static org.springframework.test.web.client.response.MockRestResponseCreators.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

// Transport is bound to a local mock. No network calls or real credentials.
@SpringBootTest(properties="TMDB_TOKEN=fixture")
@AutoConfigureMockMvc
@Import(CatalogHttpTests.Transport.class)
class CatalogHttpTests {
    @TestConfiguration
    static class Transport {
        private final RestClient.Builder builder = RestClient.builder().baseUrl("https://catalog.invalid/3");
        private final MockRestServiceServer server = MockRestServiceServer.bindTo(builder).build();

        @Bean MockRestServiceServer mockServer() { return server; }
        @Bean @Primary RestClient testClient() { return builder.build(); }
    }

    @Autowired MockMvc api;
    @Autowired MockRestServiceServer server;
    @Autowired CacheManager caches;

    @BeforeEach void reset() {
        server.reset();
        caches.getCacheNames().forEach(name -> caches.getCache(name).clear());
    }

    @AfterEach void completed() { server.verify(); }

    private void videos(String results) {
        server.expect(requestTo(containsString("/movie/1?"))).andRespond(withSuccess("""
            {"id":1,"title":"Fixture","videos":{"results":[%s]}}
            """.formatted(results), APPLICATION_JSON));
    }

    @Test void acceptsOnlyOfficialYoutubeTrailersAndReusesDetails() throws Exception {
        videos("""
            {"site":"YouTube","official":false,"type":"Trailer","key":"unofficial1"},
            {"site":"YouTube","official":true,"type":"Teaser","key":"teaser00001"},
            {"site":"Vimeo","official":true,"type":"Trailer","key":"othersite01"},
            {"site":"YouTube","official":true,"type":"Trailer","key":"invalid/url"},
            {"site":"YouTube","official":true,"type":"Trailer","key":"fixture_0-1"},
            {"site":"YouTube","official":true,"type":"Trailer","key":"fixture_0-1"},
            {"site":"YouTube","official":true,"type":"Trailer","key":"fixture_0-2"}
            """);
        for(int i=0;i<2;i++) {
            api.perform(get("/api/movies/1")).andExpect(status().isOk())
                    .andExpect(jsonPath("$.trailer").value("fixture_0-1"))
                    .andExpect(jsonPath("$.trailers", contains("fixture_0-1", "fixture_0-2")));
        }
    }

    @Test void filmIsAvailableWithoutAnEmbeddableTrailer() throws Exception {
        videos("""
            {"site":"YouTube","type":"Trailer","key":"unverified1"},
            {"site":"YouTube","official":true,"type":"Trailer","key":"short"}
            """);
        api.perform(get("/api/movies/1")).andExpect(status().isOk())
                .andExpect(jsonPath("$.trailer").value(nullValue()))
                .andExpect(jsonPath("$.trailers").isEmpty());
    }

    @Test void cacheSeparatesDatesAndCoalescesRepeatedRequests() throws Exception {
        String body = "{\"results\":[],\"page\":1,\"total_pages\":0}";
        server.expect(requestTo(containsString("primary_release_date.gte"))).andRespond(withSuccess(body,APPLICATION_JSON));
        server.expect(requestTo(containsString("primary_release_year=2024"))).andRespond(withSuccess(body,APPLICATION_JSON));
        for(String query: new String[]{"period=month","period=month","year=2024","year=2024"}) {
            api.perform(get("/api/movies?"+query)).andExpect(status().isOk());
        }
    }

    @ParameterizedTest
    @CsvSource({"401,503","403,503","404,404","429,429","500,502"})
    void upstreamFailuresAreSanitizedAndNotCached(int upstream, int expected) throws Exception {
        server.expect(requestTo(containsString("/genre/"))).andRespond(withStatus(HttpStatus.valueOf(upstream)).body("private upstream message"));
        server.expect(requestTo(containsString("/genre/"))).andRespond(withSuccess("{\"genres\":[]}", APPLICATION_JSON));
        api.perform(get("/api/genres")).andExpect(status().is(expected))
                .andExpect(content().string(not(containsString("private upstream message"))));
        api.perform(get("/api/genres")).andExpect(status().isOk());
        api.perform(get("/api/genres")).andExpect(status().isOk());
    }

    @Test void timeoutAndMalformedResponsesDoNotBecomeEmptyLineups() throws Exception {
        server.expect(requestTo(containsString("/discover/"))).andRespond(withException(new HttpTimeoutException("timeout")));
        server.expect(requestTo(containsString("/discover/"))).andRespond(withSuccess("{}",APPLICATION_JSON));
        api.perform(get("/api/movies?period=year")).andExpect(status().isGatewayTimeout());
        api.perform(get("/api/movies?period=year")).andExpect(status().isBadGateway());
    }
}
