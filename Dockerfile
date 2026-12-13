# Fishstick: build the app with Node, then serve the static files with nginx.
#
#   docker compose up --build        -> app on http://localhost:8080
#   docker compose run --rm test     -> run the test suite
#
# Stages:
#   dev   : Node + dependencies + source. Used to run the tests and the benchmark.
#   build : produces the static site in /app/dist.
#   final : small nginx image that serves /app/dist (the default target).

FROM node:22-alpine AS dev
WORKDIR /app
# Install dependencies first so Docker can cache this layer between code changes.
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY . .
CMD ["npm", "test"]

FROM dev AS build
RUN npm run build

FROM nginx:1.27-alpine
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
