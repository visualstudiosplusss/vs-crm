# Two images: "migrate" updates the tables, "app" is the site. deploy/harmon builds both.
FROM docker.io/library/node:24-alpine AS deps
LABEL app=harmon
RUN apk add --no-cache openssl
WORKDIR /app
COPY package.json package-lock.json prisma.config.ts ./
COPY prisma ./prisma
RUN --mount=type=cache,target=/root/.npm npm ci --no-audit --no-fund

FROM deps AS migrate
CMD ["npx", "prisma", "migrate", "deploy"]

FROM deps AS build
# Public, and written into the pages, so it has to be known here.
ARG NEXT_PUBLIC_VAPID_PUBLIC_KEY=""
COPY . .
RUN STANDALONE=1 npm run build

FROM docker.io/library/node:24-alpine AS app
LABEL app=harmon
ENV NODE_ENV=production HOSTNAME=0.0.0.0 PORT=3000
WORKDIR /app
COPY --from=build --chown=node:node /app/.next/standalone ./
COPY --from=build --chown=node:node /app/.next/static ./.next/static
COPY --from=build --chown=node:node /app/public ./public
USER node
EXPOSE 3000
CMD ["node", "server.js"]
