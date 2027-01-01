FROM node:24-bookworm-slim AS build
WORKDIR /app
RUN npm install --global pnpm@10
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN HUSKY=0 pnpm install --frozen-lockfile

COPY index.html tsconfig*.json vite.config.ts kubb.config.ts ./
COPY public ./public
COPY src ./src

ARG VITE_OIDC_AUTHORITY
ARG VITE_OIDC_CLIENT_ID
ARG VITE_OIDC_METADATA_URL
ARG VITE_OIDC_REDIRECT_URI
ARG VITE_OIDC_POST_LOGOUT_REDIRECT_URI
ARG VITE_OIDC_SCOPE
ARG VITE_OIDC_EXPIRING_NOTIFICATION_SECONDS
ARG VITE_API_BASE_URL
ARG VITE_REALTIME_HUB_PATH
RUN pnpm build

FROM nginxinc/nginx-unprivileged:stable-alpine
COPY deploy/docker/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist/ /srv/client/
