from celery import shared_task

from .services import create_and_push


@shared_task
def send_new_chapter_notifications(novel_id, chapter_id, chapter_title, novel_title):
    """Notify everyone who has bookmarked the novel that a new chapter dropped."""
    # Lazy import to avoid app-loading order issues
    from apps.chapters.models import Bookmark

    bookmarker_ids = Bookmark.objects.filter(novel_id=novel_id).values_list("user_id", flat=True).distinct()
    for user_id in bookmarker_ids:
        create_and_push(
            recipient_id=str(user_id),
            notif_type="new_chapter",
            title=f"New chapter: {chapter_title}",
            body=f"A new chapter is out for {novel_title}.",
            entity_type="chapter",
            entity_id=chapter_id,
            url=f"/novels/{novel_id}/chapters/{chapter_id}",
        )


@shared_task
def send_comment_reply_notification(recipient_id, commenter_username, comment_id, chapter_id):
    create_and_push(
        recipient_id=recipient_id,
        notif_type="comment_reply",
        title=f"{commenter_username} replied to your comment",
        body="",
        entity_type="comment",
        entity_id=comment_id,
        url=f"/chapters/{chapter_id}#comment-{comment_id}",
    )
