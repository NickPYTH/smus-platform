FROM node:24-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY . .
RUN npm run build

FROM nginx:1.29-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY nginx-ssl.conf /etc/nginx/nginx-ssl.conf
COPY nginx-hinata-http.conf /etc/nginx/nginx-hinata-http.conf
COPY nginx-hinata-ssl.conf /etc/nginx/nginx-hinata-ssl.conf
COPY docker-entrypoint-ssl.sh /docker-entrypoint-ssl.sh
RUN chmod +x /docker-entrypoint-ssl.sh
COPY --from=build /app/dist /usr/share/nginx/html
ENTRYPOINT ["/docker-entrypoint-ssl.sh"]
CMD ["nginx", "-g", "daemon off;"]
