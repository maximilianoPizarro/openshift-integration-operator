FROM registry.access.redhat.com/ubi9/nodejs-22:latest AS build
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

FROM registry.access.redhat.com/ubi9/nginx-126:latest
USER 0
COPY --from=build /app/dist /opt/app-root/src
COPY nginx.conf /etc/nginx/nginx.conf
RUN chown -R 1001:0 /opt/app-root/src /etc/nginx/nginx.conf \
  && chmod -R g+rwX /opt/app-root/src
USER 1001
EXPOSE 8080
CMD ["nginx", "-g", "daemon off;"]
