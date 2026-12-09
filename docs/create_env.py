
import argparse
import secrets
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]


def main():
    parser = argparse.ArgumentParser(
        description="Generate isolated Ketabkadeh environment files."
    )

    parser.add_argument(
        "environment",
        choices=["staging", "production"],
    )

    parser.add_argument("--tls-dir")

    args = parser.parse_args()

    production = args.environment == "production"
    name = args.environment

    if production and not args.tls_dir:
        parser.error("--tls-dir is required for production")

    site_url = (
        "https://127.0.0.1:18443"
        if production
        else "http://127.0.0.1:18081"
    )

    minio_url = (
        "https://127.0.0.1:19004"
        if production
        else "http://127.0.0.1:19002"
    )

    values = {
        "DJANGO_SETTINGS_MODULE": f"config.settings.{name}",
        "SECRET_KEY": secrets.token_urlsafe(64),
        "ALLOWED_HOSTS": "localhost,127.0.0.1,backend",
        "POSTGRES_DB": f"ketabkadeh_{name}",
        "POSTGRES_USER": f"ketabkadeh_{name}",
        "POSTGRES_PASSWORD": secrets.token_urlsafe(32),
        "POSTGRES_HOST": "db",
        "POSTGRES_PORT": "5432",
        "REDIS_URL": "redis://redis:6379/0",
        "MINIO_ENDPOINT": "minio:9000",
        "MINIO_PUBLIC_URL": minio_url,
        "MINIO_PUBLIC_ENDPOINT": minio_url.split("://", 1)[1],
        "MINIO_ACCESS_KEY": f"{name}-admin",
        "MINIO_SECRET_KEY": secrets.token_urlsafe(32),
        "MINIO_BUCKET": f"ketabkadeh-{name}",
        "MINIO_DATA_VOLUME": f"ketabkadeh_{name}_miniodata",
        "JWT_SIGNING_KEY": secrets.token_urlsafe(64),
        "JWT_ACCESS_MINUTES": "15",
        "JWT_REFRESH_DAYS": "7",
        "AUTH_COOKIE_SECURE": str(production).lower(),
        "PAYMENT_SANDBOX_ENABLED": str(not production).lower(),
        "SECURE_SSL_REDIRECT": "true",
        "SECURE_HSTS_INCLUDE_SUBDOMAINS": "false",
        "SECURE_HSTS_PRELOAD": "false",
        "NEXT_PUBLIC_SITE_URL": site_url,
        "API_INTERNAL_URL": (
            "http://nginx:8080/api/v1"
            if production
            else "http://backend:8000/api/v1"
        ),
        "USE_MOCK_API": "false",
    }

    if production:
        tls_dir = args.tls_dir.replace("\\", "/")

        if any(c in tls_dir for c in ("'", "\n", "\r")):
            parser.error("Invalid TLS directory")

        values["PRODUCTION_TLS_DIR"] = f"'{tls_dir}'"

    target = ROOT / f"{name}.env"

    try:
        with target.open("x", encoding="utf-8", newline="\n") as file:
            file.write("# Generated environment - do not commit\n\n")

            for key, value in values.items():
                file.write(f"{key}={value}\n")

    except FileExistsError:
        parser.exit(
            1,
            f"{target.name} already exists. Nothing overwritten.\n",
        )

    print(f"{target.name} created successfully.")


if __name__ == "__main__":
    main()
