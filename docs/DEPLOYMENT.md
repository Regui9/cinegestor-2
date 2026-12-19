# Publishing ZAPP REEL

Use **Render Free** for a low-traffic portfolio demo or **Docker Compose on an existing server** for an always-on installation. Both paths use the same Dockerfiles. Neither requires a database.

Start with a passing [CI run](https://github.com/Regui9/cinegestor-2/actions) on `creative/on-air`. Obtain an API Read Access Token from [TMDB](https://www.themoviedb.org/settings/api). Keep the raw value in the backend runtime environment only. Never put it in the frontend, Git, a URL or a Dockerfile.

## A. Render Free

1. Sign in to the [Render dashboard](https://dashboard.render.com/). Choose **New → Web Service** and connect `Regui9/cinegestor-2` through GitHub. Select `creative/on-air`. Use a unique service name.
2. Create the backend first. Repeat the same steps for the frontend in the same region. For each, choose **Docker**, **Free**, leave the start command empty and set **Health Check Path** to `/health`. Paths are relative to each [root directory](https://render.com/docs/monorepo-support). Leave the platform-provided `PORT` in place.

| Render setting | Backend | Frontend |
| --- | --- | --- |
| Root Directory | `backend` | `frontend` |
| Dockerfile Path | `./Dockerfile` | `./Dockerfile` |
| Docker Build Context Directory | `.` | `.` |
| Environment | `TMDB_TOKEN` | `BACKEND_URL` |

3. For the backend, set `TMDB_TOKEN` without the `Bearer` prefix. Click **Deploy Web Service**. Once live, open its HTTPS URL followed by `/health`, then `/api/movies?period=month`. Both should return HTTP 200. The first returns plain text `UP` and the second returns a JSON lineup.
4. Set the frontend's `BACKEND_URL` to the exact HTTPS origin assigned to the backend, with no trailing slash or `/api`. Free web services cannot receive private-network requests, so this option exposes Spring publicly. Deploy the frontend and share its HTTPS URL.
5. For future pushes, select [After CI Checks Pass](https://render.com/docs/deploys) for each service or turn off automatic deployments and deploy manually.

[Render Free limits](https://render.com/docs/free) include 750 running hours per workspace per calendar month. Two simultaneously running services consume those hours in 375 hours. Bandwidth and build limits also apply. Services sleep after 15 minutes of inactivity and can take about a minute to wake, longer than the app's timeout. If the first request fails, wait for Spring to wake and select **Retry**. This tier suits demos with intermittent traffic. Keep payment details unset and stop if the provider requests billing information.

## B. Existing Linux host with Docker Compose and Caddy

This option keeps Spring on the Compose network. Hosting and domain costs depend on infrastructure you already have.

1. Point your domain's DNS at the server. Allow inbound TCP ports 80 and 443 for [Caddy's automatic HTTPS](https://caddyserver.com/docs/automatic-https). Install Docker with Compose and [Caddy](https://caddyserver.com/docs/install) on the host.
2. Check out `creative/on-air`. From the repository root in Bash, run the following. The token must be available each time Compose recreates the backend.

```bash
read -rsp 'TMDB read token: ' TMDB_TOKEN
echo
export TMDB_TOKEN
export WEB_PORT=127.0.0.1:3000
docker compose up --build --detach --wait
docker compose ps
unset TMDB_TOKEN
```

3. Add this block to `/etc/caddy/Caddyfile`, replacing the example domain, then run `sudo systemctl reload caddy`. Verify that only the frontend port is published on loopback. Spring stays reachable from Next.js at `http://backend:8080`.

```caddyfile
cinema.example.org {
    reverse_proxy 127.0.0.1:3000
}
```

## Verify on the public origin

- Open `/health`, `/api/movies?period=month` and `/api/movies?period=year` on the frontend HTTPS origin. Health checks confirm process availability. The lineup endpoints also exercise the proxy and TMDB credentials. Empty lineups are valid.
- Test power, channel switching and two or more trailers on desktop and a phone. Check that playback requires a gesture and that closing stops audio and restores the same channel and scroll position.
- Inspect a YouTube embed request in the browser network panel. Its `origin` should match the public frontend origin. Preserve [YouTube's required player identification](https://developers.google.com/youtube/terms/required-minimum-functionality) with `strict-origin-when-cross-origin`. A proxy or extension that strips `Referer` can cause error 153. Use the YouTube link when embedding is restricted.
