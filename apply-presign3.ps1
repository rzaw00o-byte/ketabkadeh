$ErrorActionPreference = "Stop"
$p = "backend\apps\payments\views.py"
$c = [IO.File]::ReadAllText($p)
$old = @'
    client = Minio(
        settings.MINIO_PUBLIC_ENDPOINT,
        access_key=access,
        secret_key=secret,
        secure=False,
    )
'@
$new = @'
    client = Minio(
        settings.MINIO_PUBLIC_ENDPOINT,
        access_key=access,
        secret_key=secret,
        secure=False,
        region="us-east-1",
    )
'@
if ($c.Contains($old)) { [IO.File]::WriteAllText($p, $c.Replace($old, $new)); Write-Host "region pinned" } else { Write-Host "pattern not found" }