# مبلغ ارسال سفارش چاپی (تومان). سبد و سفارش از یک مقدار استفاده می‌کنند.
SHIPPING_FLAT = 50000
MAX_CART_QTY = 99


def max_quantity(edition):
    if not edition.book.is_active or not edition.in_stock:
        return 0
    if edition.format == "ebook":
        return 1
    return min(MAX_CART_QTY, edition.stock or 0)
