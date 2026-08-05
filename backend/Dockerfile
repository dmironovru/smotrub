FROM golang:1.21-alpine AS builder
WORKDIR /app
COPY go.mod ./
RUN go mod download
COPY . .
RUN go build -o main .

FROM alpine:latest
RUN apk --no-cache add ca-certificates netcat-openbsd ffmpeg
WORKDIR /root/
COPY --from=builder /app/main .
COPY --from=builder /app/wait-for-db.sh .
RUN chmod +x wait-for-db.sh
EXPOSE 8080
CMD ["./wait-for-db.sh", "./main"]
