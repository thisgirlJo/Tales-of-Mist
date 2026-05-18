from asgiref.sync import async_to_sync
from channels.layers import get_channel_layer

from .models import Notification


def push_notification(notification: Notification) -> None:
    """Send a notification to the recipient's WebSocket group."""
    channel_layer = get_channel_layer()
    if channel_layer is None:
        return
    async_to_sync(channel_layer.group_send)(
        f"notifications_{notification.recipient_id}",
        {
            "type": "notification.message",
            "data": {
                "id": str(notification.id),
                "type": notification.type,
                "title": notification.title,
                "body": notification.body,
                "url": notification.url,
                "created_at": notification.created_at.isoformat(),
                "is_read": notification.is_read,
            },
        },
    )


def create_and_push(
    *,
    recipient_id,
    notif_type: str,
    title: str,
    body: str = "",
    entity_type: str = "",
    entity_id=None,
    url: str = "",
) -> Notification:
    notif = Notification.objects.create(
        recipient_id=recipient_id,
        type=notif_type,
        title=title,
        body=body,
        entity_type=entity_type,
        entity_id=entity_id,
        url=url,
    )
    push_notification(notif)
    return notif
