# Base images come from Red Hat Hardened Images (https://images.redhat.com):
# the registry.access.redhat.com/hi/ namespace, same registry as UBI and with
# no subscription or extra credentials. They are CIS-benchmark hardened at
# build time and distroless, and they are markedly smaller than the UBI
# equivalents (compressed): hi/nodejs 52.4 MB vs ubi9/nodejs-* ~228 MB,
# hi/static 2.7 MB vs ubi9-micro 6.9 MB.

# Stage 1: Build frontend assets with Node/webpack
FROM registry.access.redhat.com/hi/nodejs:24 AS frontend
USER 0
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --legacy-peer-deps
COPY . .
RUN chmod -R a+x node_modules/.bin && node node_modules/webpack/bin/webpack.js --mode production

# Stage 2: Build Go static server
FROM registry.access.redhat.com/hi/go:1.25 AS gobuilder
WORKDIR /src
COPY go.mod serve.go ./
RUN CGO_ENABLED=0 GOOS=linux GOARCH=amd64 go build -ldflags="-s -w" -o serve serve.go

# Stage 3: Minimal runtime
FROM registry.access.redhat.com/hi/static:latest
COPY --from=gobuilder /src/serve /usr/local/bin/serve
COPY --from=frontend /app/dist /opt/app-root/src
EXPOSE 9443
ENTRYPOINT ["serve"]
