FROM golang:1.22-alpine AS builder

RUN apk --no-cache add git ca-certificates ffmpeg

WORKDIR /app

COPY go.mod go.sum ./
RUN go mod download

COPY . .

RUN CGO_ENABLED=0 go build -o main .

FROM alpine:3.20

RUN apk --no-cache add ca-certificates ffmpeg \
    && addgroup -S app && adduser -S -G app app

WORKDIR /app

COPY --from=builder /app/main .

RUN mkdir -p /app/storage/videos /app/storage/thumbnails /app/storage/avatars \
    && chown -R app:app /app/storage

USER app

EXPOSE 8080

CMD ["./main"]
