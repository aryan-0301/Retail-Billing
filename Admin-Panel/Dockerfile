FROM node:18-alpine AS build
WORKDIR /app

ARG VITE_API_BASE_URL
ARG VITE_BACKEND_URL
ARG VITE_WALLET_API_BASE_URL
ARG VITE_ADMIN_USERNAME
ARG VITE_ADMIN_PASSWORD

ENV VITE_API_BASE_URL=${VITE_API_BASE_URL}
ENV VITE_BACKEND_URL=${VITE_BACKEND_URL}
ENV VITE_WALLET_API_BASE_URL=${VITE_WALLET_API_BASE_URL}
ENV VITE_ADMIN_USERNAME=${VITE_ADMIN_USERNAME}
ENV VITE_ADMIN_PASSWORD=${VITE_ADMIN_PASSWORD}

COPY package.json package-lock.json ./
RUN npm ci

COPY . .
RUN npm run build

FROM nginx:alpine

RUN rm /etc/nginx/conf.d/default.conf

COPY nginx.conf /etc/nginx/conf.d/default.conf

COPY --from=build /app/dist /usr/share/nginx/html

<<<<<<< Updated upstream
=======
# Expose port
>>>>>>> Stashed changes
EXPOSE 80

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
    CMD wget --quiet --tries=1 --spider http://127.0.0.1:80/ || exit 1

CMD ["nginx", "-g", "daemon off;"]
