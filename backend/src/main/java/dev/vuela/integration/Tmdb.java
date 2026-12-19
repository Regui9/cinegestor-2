package dev.vuela.integration;

import com.fasterxml.jackson.databind.JsonNode;
import dev.vuela.dto.Catalog.*;
import dev.vuela.exception.CatalogError;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.stereotype.Component;
import org.springframework.web.client.*;
import java.util.*;
import static org.springframework.http.HttpStatus.*;

@Component
public class Tmdb {
    private final RestClient client;
    private final String token;

    public Tmdb(RestClient client, @Value("${TMDB_TOKEN:}") String token) {
        this.client = client;
        this.token = token.strip();
    }

    public JsonNode get(String path, Map<String, ?> params) {
        if (token.isBlank()) throw new CatalogError(SERVICE_UNAVAILABLE, "Catalog unavailable.");
        try {
            var data = client.get().uri(uri -> {
                uri.path(path).queryParam("language", "en-US");
                params.forEach((key,value) -> uri.queryParam(key, "{" + key + "}"));
                return uri.build(params);
            }).headers(h -> h.setBearerAuth(token)).retrieve().body(JsonNode.class);
            if (data == null || !data.isObject()) throw new CatalogError(BAD_GATEWAY, "Invalid catalog response.");
            return data;
        } catch (RestClientResponseException e) {
            throw switch (e.getStatusCode().value()) {
                case 401, 403 -> new CatalogError(SERVICE_UNAVAILABLE, "Catalog unavailable.");
                case 404 -> new CatalogError(NOT_FOUND, "Movie not found.");
                case 429 -> new CatalogError(TOO_MANY_REQUESTS, "Catalog busy. Please retry shortly.");
                default -> new CatalogError(BAD_GATEWAY, "Catalog unavailable.");
            };
        } catch (ResourceAccessException e) {
            throw new CatalogError(GATEWAY_TIMEOUT, "Could not reach TMDB.");
        } catch (RestClientException e) {
            throw new CatalogError(BAD_GATEWAY, "Catalog unavailable.");
        }
    }

    private JsonNode array(JsonNode body, String field) {
        var values = body.path(field);
        if (!values.isArray()) throw new CatalogError(BAD_GATEWAY, "Invalid catalog response.");
        return values;
    }

    @Cacheable(value = "genres", sync = true)
    public List<Genre> genres() {
        return array(get("/genre/movie/list", Map.of()), "genres").valueStream()
                .map(g -> new Genre(g.path("id").asInt(), g.path("name").asText())).toList();
    }

    private Movie movie(JsonNode m) {
        var ids = m.has("genres") ? m.path("genres").valueStream().map(g -> g.path("id").asInt())
                : m.path("genre_ids").valueStream().map(JsonNode::asInt);
        return new Movie(m.path("id").asInt(), m.path("title").asText(), m.path("overview").asText(""),
                m.path("release_date").asText(""), m.path("vote_average").asDouble(),
                m.path("poster_path").asText(null), m.path("backdrop_path").asText(null), ids.toList());
    }

    private List<Movie> movies(JsonNode data) {
        return data.path("results").valueStream().filter(m -> !m.path("adult").asBoolean()).map(this::movie).toList();
    }

    // Freeze the parameters before caching. Some callers reuse the map for the next page.
    @Cacheable(value = "pages", key = "{#p0, T(java.util.Map).copyOf(#p1)}", sync = true)
    public Page page(String path, Map<String, ?> params) {
        var data = get(path, params);
        array(data, "results");
        return new Page(movies(data), data.path("page").asInt(), Math.min(500, data.path("total_pages").asInt()));
    }

    @Cacheable(value = "details", sync = true)
    public Details details(int id) {
        var m = get("/movie/" + id, Map.of("append_to_response","credits,videos,similar"));
        if (m.path("id").asInt() != id || !m.path("title").isTextual())
            throw new CatalogError(BAD_GATEWAY, "Invalid catalog response.");
        if (m.path("adult").asBoolean()) throw new CatalogError(NOT_FOUND, "Movie not found.");
        var cast = m.path("credits").path("cast").valueStream().limit(8).map(c -> c.path("name").asText()).toList();
        var trailers = m.path("videos").path("results").valueStream()
                .filter(v -> v.path("official").asBoolean() && "YouTube".equals(v.path("site").asText())
                        && "Trailer".equals(v.path("type").asText()))
                .map(v -> v.path("key").asText()).filter(k -> k.matches("[a-zA-Z0-9_-]{11}"))
                .distinct().toList();
        // Retain the original single-key contract for existing clients.
        return new Details(movie(m), m.path("runtime").asInt(), cast,
                trailers.isEmpty() ? null : trailers.getFirst(), movies(m.path("similar")), trailers);
    }
}
