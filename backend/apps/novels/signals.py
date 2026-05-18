from django.contrib.postgres.search import SearchVector
from django.db.models.signals import post_save
from django.dispatch import receiver

from .models import Novel


@receiver(post_save, sender=Novel)
def update_search_vector(sender, instance, created, **kwargs):
    """Refresh the FTS vector after every Novel save."""
    Novel.objects.filter(pk=instance.pk).update(
        search_vector=(
            SearchVector("title", weight="A")
            + SearchVector("description", weight="B")
        )
    )
