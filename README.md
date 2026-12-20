# ZAPP REEL

*Tune in. Discover cinema.*

[Live Demo](https://zapp-reel.vercel.app) · [Spring Boot API](https://zapp-reel-api.onrender.com/api/movies?period=month) · [API health](https://zapp-reel-api.onrender.com/health)

Open the demo and press **Power**. The free backend can take about a minute to wake up. The TV displays **Establishing signal…** while it reconnects.

ZAPP REEL turns a vintage television into a film guide. Each channel features a highly rated release from this month or this year. Tune the dial, explore the screen and play official trailers without an account. The application does not store or stream full films.

![ZAPP REEL on desktop, tuned to a film in the annual lineup](docs/images/desktop.jpg)

[Mobile screenshot](docs/images/mobile.jpg) · [Deployment guide](docs/DEPLOYMENT.md) · [CI runs](https://github.com/Regui9/cinegestor-2/actions)

## Features

- **Power** turns the television on or off. Click the screen to turn it on, or press P.
- **Tune** with the channel buttons, left and right arrow keys, a swipe across the glass or a drag on the dial.
- **Month / Year** selects films released from the start of the current calendar month or year through today (Spring server date). TMDB Discover ranks by descending average score with at least 100 votes. A period may have fewer than ten qualifying titles.
- **Play trailer** or press T to open the official YouTube player when a trailer is available. Escape closes it. Page scrolling pauses during playback.
- **Scroll** to move from the physical controls into the picture and select a numbered channel. GSAP ScrollTrigger synchronizes the camera with native scrolling. Scroll back to return to the set. Reduced motion keeps the physical controls in view.

Each lineup contains up to ten unique TMDB IDs. Films keep their rank when there is no official trailer. YouTube controls playback rights. If autoplay is blocked, press Play in the player. If embedding is restricted, try **Next official trailer** when offered or **Watch on YouTube**. A removed or private video may also be unavailable on YouTube.

### Earlier experiments retained outside the main navigation
- **Explore** supports title search, genre, year, minimum rating, runtime, sorting and pagination.
- **Movie details** include a synopsis, cast, release year, genres, runtime, rating, similar films and an official trailer when available.
- **What should I watch?** recommends up to 12 films. Runtime and minimum rating are hard limits. The Java ranking algorithm awards up to 30 points for mood, 30 for preferred genres, 25 for audience rating and 15 for viewing preferences.

## Architecture

The browser calls same-origin `/api` routes. A Next.js route handler reads `BACKEND_URL` at runtime and forwards supported requests to Spring Boot. Only Spring authenticates with TMDB. The browser loads artwork from TMDB's public image CDN and opens YouTube only after a playback request.

| Layer | Responsibilities and technologies |
| --- | --- |
| Frontend | Next.js App Router, React, TypeScript, CSS perspective and GSAP ScrollTrigger |
| REST API | Java 21, Spring Boot 3.5, Spring MVC, Bean Validation and Springdoc OpenAPI |
| Services | Catalog queries, filtering and weighted recommendations |
| Integration | Spring RestClient, Spring Cache, Caffeine and the YouTube IFrame Player API |
| Build and tests | Maven Wrapper, JUnit 5, Mockito and MockMvc |
| Delivery | Docker, Docker Compose and GitHub Actions |

No database is required. Each Spring process caches genres, film details and result pages for ten minutes, up to 256 entries per cache. Requests for the same key share the load. Failed calls are not cached. The TMDB client defaults to a three-second connection timeout and a seven-second read timeout.

## Docker Compose

Install Docker with Compose v2. Obtain a [TMDB API Read Access Token](https://www.themoviedb.org/settings/api). From the repository root, copy the template once and set `TMDB_TOKEN` in the ignored `.env` file. Do not include the Bearer prefix.

```powershell
Copy-Item .env.example .env
# Set the token in .env before starting the services.
docker compose up --build --detach --wait
docker compose ps
```

Open [ZAPP REEL](http://localhost:3000). Only the frontend publishes a port. Compose sets `BACKEND_URL=http://backend:8080` on the private network. Stop with `docker compose down`.

| Variable | Scope | Value |
| --- | --- | --- |
| `TMDB_TOKEN` | Spring | Required for live lineups. Keep it out of browser variables and image builds. |
| `BACKEND_URL` | Next.js server | Spring origin, including scheme and port when needed, without `/api`. |
| `WEB_PORT` | Compose | Host port for Next.js, default 3000. |
| `PORT` | Each standalone process | Assigned by the host. Defaults to 8080 for Spring and 3000 for Next.js. |

Both services return plain text `UP` on `GET /health` independently of TMDB. To check live credentials, open `/api/movies?period=month` through the frontend. For public HTTPS hosting, follow the [deployment guide](docs/DEPLOYMENT.md).

## Run locally without Docker

Install Git, JDK 21 and Node.js 24 with npm. Maven Wrapper is included. The examples use PowerShell.

1. Clone the repository.

```powershell
git clone --branch creative/on-air https://github.com/Regui9/cinegestor-2.git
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
$env:BACKEND_URL = 'http://127.0.0.1:8080'
npm.cmd ci
npm.cmd run dev
```

Open [ZAPP REEL](http://localhost:3000) in a standalone browser or explore the API in [Swagger UI](http://localhost:8080/swagger-ui/index.html). Without a token, catalog requests return HTTP 503. Restart Spring after changing the token. Stop each server with Ctrl+C and clear the backend session variable with `Remove-Item Env:TMDB_TOKEN`.

If a trailer stays black in VS Code's integrated browser, open the same page directly in Chrome. In local testing, two embeds stalled in the editor while the same first trailer played with audio in Chrome. The external YouTube link remains available.

On a cold start, **Establishing signal…** stays on the CRT while the catalog reconnects. Failed reads have up to five automatic retries, then a manual **Retry** option. See the [Render and Vercel setup](docs/DEPLOYMENT.md) for timeouts and live checks.

## API

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/api/genres` | List genre names and IDs |
| GET | `/api/movies?period=month` | ZAPP REEL lineup. Use `period=year` for the annual selection. The period takes precedence over catalog filters. |
| GET | `/api/shelves/{shelf}` | Browse trending, popular, top_rated or upcoming titles |
| GET | `/api/movies?genre=28&minutes=120&rating=7&page=1` | Discover movies or add `q` to search by title |
| GET | `/api/movies/{id}` | Film details and unique official YouTube IDs in `trailers`. The compatible `trailer` field holds the first ID or null. |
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

From the repository root, run the backend tests and build the frontend after installing its dependencies. The Java tests run without a TMDB token.

```powershell
Set-Location backend
.\mvnw.cmd verify
Set-Location ../frontend
npm.cmd run build
```

The [CI workflow](.github/workflows/ci.yml) builds both production images, runs Maven verification, waits for healthy containers and checks the homepage, favicon and API responses without a TMDB token. It does not deploy the application.

For a live playback check, switch periods, tune two channels and open a trailer. Confirm the video advances, pause and resume, then close it. Check that audio stops, scrolling resumes and the selected channel stays in place. Repeat with touch input and reduced motion. See [ROADMAP.md](ROADMAP.md) for the verification scope.

## Credits

This independent portfolio project builds on [CineGestor](https://github.com/Grupo-progra-2/tpFinal), a Programming II project at Universidad Tecnológica Nacional (UTN) by [Regui9](https://github.com/Regui9), [Micaela612](https://github.com/Micaela612), [Magurno-prog](https://github.com/Magurno-prog) and [lauti1138](https://github.com/lauti1138).

[![TMDB](frontend/public/tmdb.svg)](https://www.themoviedb.org/)

This product uses the TMDB API but is not endorsed or certified by TMDB. Trailers are embedded through the [YouTube player](https://developers.google.com/youtube/player_parameters).
