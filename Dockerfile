# 一个镜像：Go 后端 + 前台（web）+ 后台（admin）静态文件
# 在仓库根目录构建：docker compose build   运行：docker compose up -d

FROM node:22-alpine AS web
WORKDIR /web
COPY web/package.json web/package-lock.json ./
RUN npm ci
COPY web/index.html web/tsconfig.json web/vite.config.ts ./
COPY web/src ./src
COPY web/shared ./shared
RUN npx vite build

FROM node:22-alpine AS admin
WORKDIR /admin
COPY admin/package.json admin/package-lock.json ./
RUN npm ci
COPY admin/index.html admin/tsconfig.json admin/vite.config.ts ./
COPY admin/src ./src
RUN npx vite build

FROM golang:1.26-alpine AS api
WORKDIR /src
COPY backend/go.mod backend/go.sum ./
RUN go mod download
COPY backend ./
RUN CGO_ENABLED=0 go build -trimpath -ldflags="-s -w" -o /out/server ./cmd/server

FROM gcr.io/distroless/static-debian12:nonroot
WORKDIR /app
COPY --from=api /out/server /app/server
COPY --from=web /web/dist /app/web
COPY --from=admin /admin/dist /app/admin
ENV ADDR=0.0.0.0:8080 STATIC_DIR=/app/web ADMIN_STATIC_DIR=/app/admin TZ=Asia/Shanghai
EXPOSE 8080
ENTRYPOINT ["/app/server"]
