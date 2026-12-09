
FROM golang:1.24-bookworm AS builder

ARG MINIO_VERSION=RELEASE.2025-10-15T17-29-55Z

ENV GOPROXY="https://proxy.golang.org|direct"

RUN mkdir -p /out \
    && CGO_ENABLED=0 GOBIN=/out go install "github.com/minio/minio@${MINIO_VERSION}" \
    && /out/minio --version

FROM debian:bookworm-slim

COPY --from=builder /out/minio /usr/local/bin/minio

COPY --from=builder /etc/ssl/certs/ca-certificates.crt \
    /etc/ssl/certs/ca-certificates.crt

EXPOSE 9000 9001

ENTRYPOINT ["/usr/local/bin/minio"]

CMD ["server", "/data", "--console-address", ":9001"]
