# 一个镜像：Go 后端 + 前端静态文件
# 构建：docker compose build   运行：docker compose up -d

FROM node:22-alpine AS web
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY index.html tsconfig.json vite.config.ts ./
COPY src ./src
COPY shared ./shared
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
COPY --from=web /app/dist /app/dist
ENV ADDR=0.0.0.0:8080 STATIC_DIR=/app/dist TZ=Asia/Shanghai
EXPOSE 8080
ENTRYPOINT ["/app/server"]
