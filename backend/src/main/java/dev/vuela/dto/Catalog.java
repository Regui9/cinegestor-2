package dev.vuela.dto;

import jakarta.validation.constraints.*;
import java.util.List;

public final class Catalog {
    private Catalog() {}

    public record Genre(int id, String name) {}
    public record Movie(int id, String title, String overview, String date, double rating,
                        String poster, String backdrop, List<Integer> genres) {}
    public record Page(List<Movie> movies, int page, int pages) {}
    public record Details(Movie movie, int minutes, List<String> cast, String trailer,
                          List<Movie> similar, List<String> trailers) {}

    public enum Shelf { popular, trending, top_rated, upcoming }
    public enum Period { month, year }
    public enum Sort { popularity, rating, newest }
    public record Search(@Size(max=100) String q, @Positive Integer genre,
                         @Min(1870) @Max(2100) Integer year, @Min(0) @Max(10) Integer rating,
                         @Min(1) @Max(600) Integer minutes, Sort sort, @Min(1) @Max(500) Integer page) {}

    public enum Mood { uplifting, intense, thoughtful, adventurous }
    public enum Preference { acclaimed, recent, classic, balanced }
    public record Taste(@NotNull Mood mood, @NotNull @Size(max=5) List<@NotNull @Positive Integer> genres,
                        @Min(1) @Max(600) int minutes, @Min(0) @Max(10) int rating,
                        @NotNull Preference preference) {}
    public record Pick(Movie movie, int score) {}
}
