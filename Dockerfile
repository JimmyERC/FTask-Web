# Node builds, nginx serves the static files and forwards /api. See README, "Despliegue".
FROM node:24-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM nginx:1.29-alpine
# Origin of the API, without a path. It is read when the container starts.
ENV FTASK_API_URL=https://p01--ftask-api--zphkxgfgsvx5.code.run
# Makes the image read the DNS server of the container into NGINX_LOCAL_RESOLVERS.
ENV NGINX_ENTRYPOINT_LOCAL_RESOLVERS=1
# Without the filter, envsubst would also empty $uri, $host and the rest of nginx.
ENV NGINX_ENVSUBST_FILTER="^(FTASK_|NGINX_LOCAL_RESOLVERS)"
COPY nginx/security-headers.conf /etc/nginx/security-headers.conf
COPY nginx/default.conf.template /etc/nginx/templates/default.conf.template
COPY --from=build /app/dist/FTask-Web/browser /usr/share/nginx/html
EXPOSE 80
