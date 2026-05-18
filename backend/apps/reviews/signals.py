from decimal import Decimal

from django.db.models import Avg, Count, F
from django.db.models.signals import post_delete, post_save
from django.dispatch import receiver

from apps.novels.models import Novel
from .models import Review, ReviewLike


def _recompute_rating(novel_id):
    aggr = Review.objects.filter(novel_id=novel_id, is_deleted=False).aggregate(
        avg=Avg("rating"), n=Count("id")
    )
    Novel.objects.filter(pk=novel_id).update(
        avg_rating=Decimal(aggr["avg"] or 0).quantize(Decimal("0.01")),
        rating_count=aggr["n"] or 0,
    )


@receiver(post_save, sender=Review)
def update_avg_rating_on_save(sender, instance, **kwargs):
    _recompute_rating(instance.novel_id)


@receiver(post_delete, sender=Review)
def update_avg_rating_on_delete(sender, instance, **kwargs):
    _recompute_rating(instance.novel_id)


@receiver(post_save, sender=ReviewLike)
def increment_review_like(sender, instance, created, **kwargs):
    if created:
        Review.objects.filter(pk=instance.review_id).update(like_count=F("like_count") + 1)


@receiver(post_delete, sender=ReviewLike)
def decrement_review_like(sender, instance, **kwargs):
    Review.objects.filter(pk=instance.review_id, like_count__gt=0).update(
        like_count=F("like_count") - 1
    )
