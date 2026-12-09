
"""ساخت اسکلت پوشه‌ها طبق ساختار سند استاد (بخش ۷).

اجرا از ریشه مخزن:
    py -3.12 make_structure.py

پوشه frontend عمداً ساخته نمی‌شود؛ زیرا create-next-app
باید خودش آن را بسازد.

فایل‌های موجود بازنویسی نمی‌شوند.
"""

from pathlib import Path

ROOT = Path(__file__).resolve().parent

DIRS = [
    "backend/config/settings",
    "backend/apps/accounts",
    "backend/apps/catalog",
    "backend/apps/reviews",
    "backend/apps/cart",
    "backend/apps/orders",
    "backend/apps/payments",
    "backend/apps/seo",
    "backend/tests",
    "nginx",
    ".github/workflows",
    "docs",
]


def main() -> None:
    """ایجاد پوشه‌ها و فایل‌های اولیه بدون بازنویسی فایل‌های موجود."""

    for directory in DIRS:
        path = ROOT / directory
        path.mkdir(parents=True, exist_ok=True)

        if not any(path.iterdir()):
            (path / ".gitkeep").touch()

    for name in ("base", "development", "staging", "production"):
        settings_file = ROOT / f"backend/config/settings/{name}.py"

        if not settings_file.exists():
            settings_file.touch()

    gitignore = ROOT / ".gitignore"

    if not gitignore.exists():
        gitignore.write_text(
            ".env\n"
            "*.env\n"
            "!.env.example\n"
            "\n"
            "__pycache__/\n"
            "*.pyc\n"
            ".venv/\n"
            "venv/\n"
            "\n"
            "node_modules/\n"
            ".next/\n"
            "\n"
            ".DS_Store\n"
            ".idea/\n"
            "\n"
            "backend/staticfiles/\n"
            "cj.txt\n",
            encoding="utf-8",
        )

    print("ساخت اسکلت پروژه با موفقیت انجام شد.")
    print("فایل‌های موجود بازنویسی نشدند.")
    print("برای بررسی تغییرات، دستور git status --short را اجرا کنید.")


if __name__ == "__main__":
    main()
