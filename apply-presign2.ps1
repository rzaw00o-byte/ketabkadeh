$ErrorActionPreference = "Stop"
$p = "backend\apps\payments\views.py"
$c = [IO.File]::ReadAllText($p)
$new = @'
def _presigned(object_name):
    import os

    access = settings.AWS_ACCESS_KEY_ID or os.environ.get("MINIO_ROOT_USER", "")
    secret = settings.AWS_SECRET_ACCESS_KEY or os.environ.get("MINIO_ROOT_PASSWORD", "")
    client = Minio(
        settings.MINIO_PUBLIC_ENDPOINT,
        access_key=access,
        secret_key=secret,
        secure=False,
    )
    return client.presigned_get_object(
        settings.AWS_STORAGE_BUCKET_NAME, object_name, expires=timedelta(minutes=5)
    )


'@
$pattern = '(?s)def _presigned\(object_name\):.*?(?=\nclass InitiateView)'
$c2 = [regex]::Replace($c, $pattern, $new.Replace('$', '$$'))
if ($c2 -eq $c) { Write-Host "no change"; exit 1 }
[IO.File]::WriteAllText($p, $c2)
Write-Host "presign rewritten robust"