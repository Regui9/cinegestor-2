# Publishing ZAPP REEL

## Live services

| Service | Production origin | Health |
| --- | --- | --- |
| Next.js on Vercel Hobby | [ZAPP REEL](https://zapp-reel.vercel.app) | [Frontend health](https://zapp-reel.vercel.app/health) |
| Spring Boot on Render Free | [Monthly lineup](https://zapp-reel-api.onrender.com/api/movies?period=month) | [Backend health](https://zapp-reel-api.onrender.com/health) |

Both services deployed [391ebb8](https://github.com/Regui9/cinegestor-2/commit/391ebb8cf6ce56f416d00919563ef89a0174f4de) from `creative/on-air`. The Vercel project is `zapp-reel` with `BACKEND_URL=https://zapp-reel-api.onrender.com` in Production. The original Vercel domain remains an alias. The Render Blueprint was created from the public Git URL. Check the deployed commit on Render after backend changes. If automatic deployment is unavailable, use **Manual Deploy → Deploy latest commit** after CI passes.

## A. Render Free and Vercel Hobby

Use `Regui9/cinegestor-2` on `creative/on-air` for both services. Check [CI](https://github.com/Regui9/cinegestor-2/actions) for the exact commit. Keep the [TMDB API Read Access Token](https://www.themoviedb.org/settings/api) in the Spring runtime only. Stop if a provider requires a card or a paid plan.

### Spring Boot on Render

1. In the [Render dashboard](https://dashboard.render.com/), choose **New → Blueprint**, connect the GitHub repository and select the branch above. Use [render.yaml](../render.yaml) at the repository root. Review the single Free Docker web service. Update an existing service instead of creating a duplicate.
2. Enter `TMDB_TOKEN` without the Bearer prefix at the [Blueprint prompt](https://render.com/docs/blueprint-spec). For existing services use **Environment**. Apply the deployment. The service root is `backend`, Dockerfile path `./Dockerfile`, context `.` and health check `/health`. Spring reads Render's `PORT`. Leave the start command empty.
3. Copy the assigned HTTPS origin. Run the API checks below before connecting Vercel. The Blueprint requests automatic deployments after passing CI when a connected Git provider supports them.

[Render Free](https://render.com/docs/free) can sleep after 15 minutes without inbound traffic. Waking up can take about a minute. Next.js limits each upstream request to 11 seconds. The CRT shows **Establishing signal…** and retries failed reads up to five times over roughly 65 seconds. The final request can take another 12 seconds. If **Retry** persists, check the deployment and credentials. A healthy process can still return 503 for a missing or rejected token. There are no scheduled keep-alive requests.

### Next.js on Vercel

1. In [Vercel](https://vercel.com/new), import the repository in a personal [Hobby](https://vercel.com/docs/plans/hobby) workspace for an eligible demo. Set **Root Directory** to `frontend` and **Framework Preset** to **Next.js**. Keep framework build and output defaults. The server handles `/api` and `/health`.
2. Set the **Production** variable `BACKEND_URL` to the Render HTTPS origin without a trailing slash or `/api`. Never add TMDB credentials here.
3. Check the [production branch](https://vercel.com/docs/git) under **Settings → Environments → Production → Branch Tracking**. Set `creative/on-air`. If import initially selected `main`, open **Deployments → Deployments actions → Create Deployment**, select `creative/on-air`, check the commit and choose **Deploy to Production**. Redeploy the correct branch after environment changes.
4. Check the assigned production domain in a signed-out browser. Share it only after the public checks pass.

### API checks

Run in PowerShell for each assigned HTTPS origin. The movie detail endpoint includes the official trailer IDs.

```powershell
$base = Read-Host 'HTTPS origin without trailing slash'
if ((Invoke-RestMethod "$base/health") -ne 'UP') { throw 'Health check failed' }
foreach ($period in 'month','year') {
    $result = Invoke-RestMethod "$base/api/movies?period=$period" -TimeoutSec 90
    if ($null -eq $result.movies) { throw 'Missing lineup' }
    $ids = @($result.movies | ForEach-Object { $_.id })
    if ($ids.Count -gt 10 -or @($ids | Sort-Object -Unique).Count -ne $ids.Count) { throw 'Invalid lineup' }
    foreach ($id in $ids) {
        $detail = Invoke-RestMethod "$base/api/movies/$id"
        if ($detail.movie.id -ne $id -or $null -eq $detail.trailers) { throw 'Invalid detail' }
        $videos = $detail.trailers
        if ($detail.trailer -ne $videos[0] -or @($videos | Sort-Object -Unique).Count -ne $videos.Count -or ($videos -notmatch '^[A-Za-z0-9_-]{11}$')) { throw 'Invalid trailers' }
    }
    "$period OK ($($ids.Count) films)"
}
```

If the Next.js check hits a cold backend, repeat after the service wakes. A valid period can be empty. Use a populated period for player checks.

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
