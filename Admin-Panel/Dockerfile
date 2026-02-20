# ================================
# Admin Panel - Production Dockerfile
# ================================

# ---------- Build Stage ----------
FROM node:18-alpine AS build
WORKDIR /app

# Accept build arguments for Vite env vars
ARG VITE_API_BASE_URL
ARG VITE_BACKEND_URL
ARG VITE_WALLET_API_BASE_URL
ARG VITE_ADMIN_USERNAME
ARG VITE_ADMIN_PASSWORD

# Set as environment variables for the build process
ENV VITE_API_BASE_URL=${VITE_API_BASE_URL}
ENV VITE_BACKEND_URL=${VITE_BACKEND_URL}
ENV VITE_WALLET_API_BASE_URL=${VITE_WALLET_API_BASE_URL}
ENV VITE_ADMIN_USERNAME=${VITE_ADMIN_USERNAME}
ENV VITE_ADMIN_PASSWORD=${VITE_ADMIN_PASSWORD}

# Copy package files and install dependencies
COPY package.json package-lock.json ./
RUN npm ci

# Copy source code and build
COPY . .
RUN npm run build

# ---------- Runtime Stage ----------
FROM nginx:alpine

# Remove default nginx config
RUN rm /etc/nginx/conf.d/default.conf

# Copy custom nginx config
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Copy built assets from build stage
COPY --from=build /app/dist /usr/share/nginx/html

# Expose port
EXPOSE 5173

# Health check
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
    CMD wget --no-verbose --tries=1 --spider http://localhost:5173/ || exit 1

# Nginx runs as non-root by default in alpine image
CMD ["nginx", "-g", "daemon off;"]
