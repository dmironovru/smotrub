FROM golang:1.21-alpine AS builder

RUN apk --no-cache add git ca-certificates ffmpeg

WORKDIR /app

COPY go.mod ./
RUN go mod download

COPY . .

RUN go build -o main .

FROM alpine:latest

RUN apk --no-cache add ca-certificates netcat-openbsd ffmpeg

WORKDIR /root/

COPY --from=builder /app/main .

RUN mkdir -p /app/storage/videos /app/storage/thumbnails /app/storage/avatars

EXPOSE 8080

CMD ["./main"]
