import django_filters

from .models import Novel


class NovelFilter(django_filters.FilterSet):
    status = django_filters.ChoiceFilter(choices=Novel.Status.choices)
    genre = django_filters.CharFilter(field_name="genres__slug", lookup_expr="iexact")
    tag = django_filters.CharFilter(field_name="tags__slug", lookup_expr="iexact")
    author = django_filters.CharFilter(field_name="author__username", lookup_expr="iexact")
    is_premium = django_filters.BooleanFilter()
    is_featured = django_filters.BooleanFilter()
    min_rating = django_filters.NumberFilter(field_name="avg_rating", lookup_expr="gte")

    class Meta:
        model = Novel
        fields = ["status", "genre", "tag", "author", "is_premium", "is_featured"]
