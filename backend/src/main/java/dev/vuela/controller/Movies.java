package dev.vuela.controller;

import dev.vuela.dto.Catalog.*;
import dev.vuela.service.CatalogService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import io.swagger.v3.oas.annotations.Operation;
import org.springdoc.core.annotations.ParameterObject;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/api")
public class Movies {
    private final CatalogService catalog;
    public Movies(CatalogService catalog) { this.catalog = catalog; }

    @GetMapping("/genres")
    public List<Genre> genres() { return catalog.genres(); }

    @GetMapping("/shelves/{shelf}")
    public Page shelf(@PathVariable Shelf shelf, @RequestParam(defaultValue="1") @Min(1) @Max(500) int page) {
        return catalog.shelf(shelf, page);
    }

    @GetMapping("/movies")
    @Operation(summary = "Get a ranked TV lineup or search films",
            description = "period=month or year takes priority over other filters. Returns up to ten distinct releases through today, ordered by TMDB rating with at least 100 votes.")
    public Page explore(@Valid @ParameterObject @ModelAttribute Search search,
                        @RequestParam(required=false) Period period) {
        return period == null ? catalog.explore(search) : catalog.broadcast(period);
    }

    @GetMapping("/movies/{id}")
    @Operation(summary = "Get film details and official YouTube trailer IDs",
            description = "trailers contains unique official trailer IDs in TMDB order. trailer is the first ID or null. YouTube determines embed availability.")
    public Details details(@PathVariable @Positive int id) { return catalog.details(id); }

    @PostMapping("/recommendations")
    public List<Pick> recommend(@Valid @RequestBody Taste taste) { return catalog.recommend(taste); }
}
