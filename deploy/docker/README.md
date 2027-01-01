# Production deployment with Docker Compose

Run these commands from a checkout on the Docker host with Docker Compose v2 installed.

```sh
cd deploy/docker
cp .env.example .env
```

Edit `.env` before starting the service.

- Set `VITE_OIDC_AUTHORITY` to the public HTTPS issuer URL and check the client ID.
- Set `VITE_API_BASE_URL` if the API uses a different origin. The browser connects directly to the API and SignalR hub. Allow the app's origin on those services.
- Register the public app URL with a trailing slash (for example, `https://app.example.com/`) for both login and logout redirects unless you override them.

All `VITE_*` values are public and compiled into the JavaScript bundle. Keep secrets out of these settings. Run the following commands from this directory for the first deployment and after changing code or settings.

```sh
docker compose up -d --build --wait
docker compose ps
```

Point an HTTPS reverse proxy on the host at `http://127.0.0.1:8080` and serve the app at the domain root. Adjust `CLIENT_PORT` and the proxy upstream together if the port is taken. Compose runs only the static frontend.

Use `docker compose logs --tail=100 client` for diagnostics and `docker compose down` to stop and remove the service.
