from django.db.models import F
from django.db.models.signals import post_delete, post_save
from django.dispatch import receiver

from apps.novels.models import Novel
from .models import Bookmark, Chapter


@receiver(post_save, sender=Chapter)
def update_chapter_count_on_save(sender, instance, created, **kwargs):
    if created and instance.status == Chapter.Status.PUBLISHED:
        Novel.objects.filter(pk=instance.novel_id).update(chapter_count=F("chapter_count") + 1)
        # Fan out a "new chapter" notification to every bookmarker (async)
        from apps.notifications.tasks import send_new_chapter_notifications
        send_new_chapter_notifications.delay(
            novel_id=str(instance.novel_id),
            chapter_id=str(instance.id),
            chapter_title=instance.title,
            novel_title=instance.novel.title,
        )


@receiver(post_delete, sender=Chapter)
def update_chapter_count_on_delete(sender, instance, **kwargs):
    Novel.objects.filter(pk=instance.novel_id, chapter_count__gt=0).update(
        chapter_count=F("chapter_count") - 1
    )


@receiver(post_save, sender=Bookmark)
def increment_bookmark_count(sender, instance, created, **kwargs):
    if created:
        Novel.objects.filter(pk=instance.novel_id).update(bookmark_count=F("bookmark_count") + 1)


@receiver(post_delete, sender=Bookmark)
def decrement_bookmark_count(sender, instance, **kwargs):
    Novel.objects.filter(pk=instance.novel_id, bookmark_count__gt=0).update(
        bookmark_count=F("bookmark_count") - 1
    )
