"""PostgreSQL full-text search for the Persian catalogue."""

import re

from django.contrib.postgres.aggregates import StringAgg
from django.contrib.postgres.search import SearchQuery, SearchRank, SearchVector
from django.db.models import F, Func, OuterRef, Subquery, TextField, Value

from .models import BookAuthor

# Normalize both database text and user queries without modifying stored content.
SOURCE_CHARS = "يكى\u200c\u200d۰۱۲۳۴۵۶۷۸۹٠١٢٣٤٥٦٧٨٩"
TARGET_CHARS = "یکی  01234567890123456789"
DIACRITICS = "[\u0640\u064b-\u065f\u0670]"
TRANSLATION = str.maketrans(SOURCE_CHARS, TARGET_CHARS)


def search_tokens(value):
    normalized = re.sub(DIACRITICS, "", value.translate(TRANSLATION))
    return re.findall(r"[^\W_]+", normalized)


def _normalized_text(expression):
    translated = Func(
        expression,
        Value(SOURCE_CHARS),
        Value(TARGET_CHARS),
        function="TRANSLATE",
        output_field=TextField(),
    )
    stripped = Func(
        translated,
        Value(DIACRITICS),
        Value(""),
        Value("g"),
        function="REGEXP_REPLACE",
        output_field=TextField(),
    )
    return Func(
        stripped,
        Value("[^[:alnum:]]+"),
        Value(" "),
        Value("g"),
        function="REGEXP_REPLACE",
        output_field=TextField(),
    )


def search_books(queryset, tokens):
    # Aggregate authors separately so matching one author does not hide other
    # authors or multiply book/edition rows. Changes are visible immediately.
    names = (
        BookAuthor.objects.filter(book_id=OuterRef("pk"))
        .order_by()
        .values("book_id")
        .annotate(names=StringAgg("author__name", delimiter=" ", distinct=True))
        .values("names")[:1]
    )
    document = (
        SearchVector(_normalized_text(F("title")), config="simple", weight="A")
        + SearchVector(_normalized_text(Subquery(names)), config="simple", weight="B")
        + SearchVector(_normalized_text(F("publisher__name")), config="simple", weight="C")
        + SearchVector(_normalized_text(F("description")), config="simple", weight="D")
    )
    # Only extracted alphanumeric tokens enter the tsquery. Every term must
    # match; the last term can be incomplete to support the existing autocomplete.
    terms = [f"'{token}'" for token in tokens]
    if len(tokens[-1]) >= 2:
        terms[-1] += ":*"
    query = SearchQuery(" & ".join(terms), config="simple", search_type="raw")
    return (
        queryset.alias(search_document=document)
        .filter(search_document=query)
        .alias(search_rank=SearchRank(F("search_document"), query))
    )
