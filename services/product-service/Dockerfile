# Dockerfile
FROM golang:1.23-alpine AS builder

RUN apk add --no-cache git

WORKDIR /app

# copia arquivos de módulo e baixa dependências em cache
COPY go.mod go.sum ./
RUN go mod download

# copia o código-fonte
COPY . .

# garante que go.mod/go.sum sejam atualizados conforme o código
RUN go mod tidy

# compila binário estático para Linux
ENV CGO_ENABLED=0
RUN GOOS=linux GOARCH=amd64 go build -ldflags="-s -w" -o product-service main.go

# imagem de runtime leve
FROM alpine:3.19

RUN apk --no-cache add ca-certificates

WORKDIR /root/

COPY --from=builder /app/product-service .

EXPOSE 8080

CMD ["./product-service"]
