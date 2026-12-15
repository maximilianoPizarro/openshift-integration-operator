# Base images come from Red Hat Hardened Images (https://images.redhat.com):
# the registry.access.redhat.com/hi/ namespace, same registry as UBI and with
# no subscription or extra credentials. They are CIS-benchmark hardened at
# build time and distroless, and they are markedly smaller than the UBI
# equivalents (compressed): hi/nodejs:22 52.4 MB vs ubi9/nodejs-22 227.9 MB,
# hi/static 2.7 MB vs ubi9-micro 6.9 MB.

# Stage 1: Build the bridge SPA and vendor the Camel catalog
FROM registry.access.redhat.com/hi/nodejs:22 AS build
USER 0
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --legacy-peer-deps
COPY . .
RUN mkdir -p public/camel-catalog \
  && cp -a node_modules/@kaoto/camel-catalog/dist/camel-catalog/. public/camel-catalog/ \
  && npm run build \
  && mkdir -p dist/camel-catalog \
  && cp -a public/camel-catalog/. dist/camel-catalog/

# Stage 2: Build the static file server
FROM registry.access.redhat.com/hi/go:1.25 AS gobuilder
WORKDIR /src
COPY go.mod serve.go ./
RUN CGO_ENABLED=0 GOOS=linux GOARCH=amd64 go build -ldflags="-s -w" -o serve serve.go

# Stage 3: Minimal runtime
#
# hi/static instead of ubi9/nginx-126 (110.8 MB compressed). nginx was only
# serving a static directory with an SPA fallback and a /health endpoint, all
# of which serve.go does in ~70 lines with no shell, no package manager and no
# nginx CVE surface. This mirrors console-plugin/Dockerfile.
FROM registry.access.redhat.com/hi/static:latest
COPY --from=gobuilder /src/serve /usr/local/bin/serve
COPY --from=build /app/dist /opt/app-root/src
EXPOSE 8080
ENTRYPOINT ["serve"]
