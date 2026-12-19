package dev.vuela.recommendation;

import dev.vuela.dto.Catalog.*;
import org.springframework.stereotype.Component;
import java.util.*;

@Component
public class Ranker {
    // TMDB genre IDs. A film can match several moods.
    private static final Map<Mood, Set<Integer>> MOODS = Map.of(
        Mood.uplifting, Set.of(35, 10751, 10749, 16),
        Mood.intense, Set.of(53, 27, 80, 28),
        Mood.thoughtful, Set.of(18, 99, 9648, 36),
        Mood.adventurous, Set.of(12, 14, 878, 28));

    public List<Pick> rank(List<Movie> candidates, Taste taste, int year) {
        return candidates.stream().filter(m -> m.rating() >= taste.rating())
                .map(m -> new Pick(m, score(m, taste, year)))
                .sorted(Comparator.comparingInt(Pick::score).reversed()).limit(12).toList();
    }

    private int score(Movie m, Taste t, int year) {
        boolean mood = !Collections.disjoint(m.genres(), MOODS.get(t.mood()));
        long matches = m.genres().stream().filter(t.genres()::contains).count();
        double affinity = t.genres().isEmpty() ? 0 : Math.min(1, matches / (double)Math.min(2, t.genres().size()));
        int released = m.date().matches("[0-9]{4}-.*") ? Integer.parseInt(m.date().substring(0,4)) : 0;
        boolean style = switch (t.preference()) {
            case recent -> released >= year - 4;
            case classic -> released > 0 && released <= year - 25;
            case acclaimed -> m.rating() >= 8;
            case balanced -> true;
        };
        return (int)Math.round((mood ? 30 : 0) + 30 * affinity + 2.5 * m.rating() + (style ? 15 : 0));
    }
}
