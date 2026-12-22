# ZAPP REEL

[Live demo](https://zapp-reel.vercel.app) · [Demo source and setup](https://github.com/Regui9/cinegestor-2/blob/creative/on-air/README.md) · [Mobile screenshot](https://github.com/Regui9/cinegestor-2/blob/creative/on-air/docs/images/mobile.jpg)

ZAPP REEL helps viewers choose a film. The Java backend queries TMDB and ranks candidates by mood, genre, audience rating and viewing preferences. The Next.js interface brings film details and official trailers together.

**Try the live demo.** Press **Power** on the television, select **Month** or **Year**, then use the arrow keys or the dial to change channels. The API may take about a minute to wake up. A film needs an available official trailer for playback.

![ZAPP REEL live demo showing the annual film lineup on a vintage television](https://github.com/Regui9/cinegestor-2/blob/creative/on-air/docs/images/desktop.jpg?raw=true)

## Which version am I looking at?

| Version | What to explore |
| --- | --- |
| [`creative/on-air`](https://github.com/Regui9/cinegestor-2/tree/creative/on-air) | The television interface shown above. The deployed app uses a monthly or yearly lineup. See the [deployment guide](https://github.com/Regui9/cinegestor-2/blob/creative/on-air/docs/DEPLOYMENT.md) for that version. |
| `main` | The catalog, search and recommendation experience. The setup instructions, endpoints and tests below apply to this branch. |

## Features on `main`

- **Home** highlights a featured film, weekly trends, popular titles, top-rated movies and upcoming releases.
- **Explore** supports title search, genre, year, minimum rating, runtime, sorting and pagination.
- **Movie details** include a synopsis, cast, release year, genres, runtime, rating, similar films and an official trailer when available.
- **What should I watch?** recommends up to 12 films. Runtime and minimum rating are hard limits. The Java ranking algorithm awards up to 30 points for mood, 30 for preferred genres, 25 for audience rating and 15 for viewing preferences.

## Architecture

The browser calls `/api` on Next.js. A rewrite forwards requests to Spring Boot on port 8080. Only Spring authenticates with TMDB. The browser loads public artwork from TMDB’s image CDN and plays trailers through YouTube.

| Layer | Responsibilities and technologies |
| --- | --- |
| Frontend | Next.js App Router, React, TypeScript and CSS |
| REST API | Java 21, Spring Boot 3.5, Spring MVC, Bean Validation and Springdoc OpenAPI |
| Services | Catalog queries, filtering and weighted recommendations |
| Integration | Spring RestClient, connection and read timeouts, upstream error mapping |
| Build and tests | Maven Wrapper, JUnit 5, Mockito and MockMvc |

The current MVP is stateless. It does not require a database or user accounts. TMDB title search supports fewer filters than discovery, so genre, runtime, rating and sorting apply within each page of title matches. A filtered page can be empty even when later pages contain results.

## Limitations

The service depends on TMDB availability and metadata. It embeds authorized trailers from YouTube and does not host full movies. The recommendation score orders the results for a single request. The app stores no viewing history and does not learn from previous sessions.

## Run locally

Install Git, JDK 21 and Node.js 24 with npm. Maven Wrapper is included. The examples use PowerShell.

1. Clone the repository.

```powershell
git clone https://github.com/Regui9/cinegestor-2.git
Set-Location cinegestor-2
```

2. Request API access in [TMDB account settings](https://www.themoviedb.org/settings/api). Copy the **API Read Access Token** without the Bearer prefix. Start the backend and paste the token into the hidden prompt. Keep it out of source files and frontend variables.

```powershell
Set-Location backend
$env:TMDB_TOKEN = [System.Net.NetworkCredential]::new('', (Read-Host 'TMDB read token' -AsSecureString)).Password
.\mvnw.cmd spring-boot:run
```

3. In a second terminal at the repository root, start the frontend.

```powershell
Set-Location frontend
npm.cmd ci
npm.cmd run dev
```

Open [ZAPP REEL](http://localhost:3000) or explore the API in [Swagger UI](http://localhost:8080/swagger-ui/index.html). Without a token, catalog requests return HTTP 503. Restart Spring after changing the token. Stop each server with Ctrl+C and clear the backend session variable with `Remove-Item Env:TMDB_TOKEN`.

## API

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/api/genres` | List genre names and IDs |
| GET | `/api/shelves/{shelf}` | Browse trending, popular, top_rated or upcoming titles |
| GET | `/api/movies?genre=28&minutes=120&rating=7&page=1` | Discover movies or add `q` to search by title |
| GET | `/api/movies/{id}` | Retrieve movie details |
| POST | `/api/recommendations` | Rank candidates using the preferences below |

Example recommendation request body

```json
{
  "mood": "adventurous",
  "genres": [12, 878],
  "minutes": 140,
  "rating": 7,
  "preference": "recent"
}
```

## Verification

[CineTests](backend/src/test/java/dev/vuela/CineTests.java) covers missing API credentials, invalid request parameters, recommendation scoring and the runtime limit. To check the integration with live data, use a valid server-side token, search for a film, try a runtime filter and open a result with a trailer. See the [roadmap](ROADMAP.md) for outstanding checks and [technical decisions](DECISIONS.md) for the ranking rules.

From the repository root, run the backend tests and build the frontend after installing its dependencies. The Java tests run without a TMDB token.

```powershell
Set-Location backend
.\mvnw.cmd verify
Set-Location ../frontend
npm.cmd run build
```

## Credits

This independent portfolio project builds on [CineGestor](https://github.com/Grupo-progra-2/tpFinal), a Programming II project at Universidad Tecnológica Nacional (UTN) by [Regui9](https://github.com/Regui9), [Micaela612](https://github.com/Micaela612), [Magurno-prog](https://github.com/Magurno-prog) and [lauti1138](https://github.com/lauti1138).

[![TMDB](frontend/public/tmdb.svg)](https://www.themoviedb.org/)

This product uses the TMDB API but is not endorsed or certified by TMDB. Trailers are embedded through the [YouTube player](https://developers.google.com/youtube/player_parameters).
