from django.db.models import F
from django.db.models.signals import post_delete, post_save
from django.dispatch import receiver

from .models import Comment, CommentLike


@receiver(post_save, sender=CommentLike)
def increment_like_count(sender, instance, created, **kwargs):
    if created:
        Comment.objects.filter(pk=instance.comment_id).update(like_count=F("like_count") + 1)


@receiver(post_delete, sender=CommentLike)
def decrement_like_count(sender, instance, **kwargs):
    Comment.objects.filter(pk=instance.comment_id, like_count__gt=0).update(
        like_count=F("like_count") - 1
    )


@receiver(post_save, sender=Comment)
def notify_parent_author(sender, instance, created, **kwargs):
    """When a reply is posted, notify the parent comment's author."""
    if not created or not instance.parent_id:
        return
    if instance.parent.user_id == instance.user_id:
        return  # don't notify self
    # Lazy import to avoid circular dependency
    from apps.notifications.tasks import send_comment_reply_notification

    send_comment_reply_notification.delay(
        recipient_id=str(instance.parent.user_id),
        commenter_username=instance.user.username,
        comment_id=str(instance.id),
        chapter_id=str(instance.chapter_id),
    )
