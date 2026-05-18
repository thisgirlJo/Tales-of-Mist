from rest_framework import serializers

from .models import Notification


class NotificationSerializer(serializers.ModelSerializer):
    class Meta:
        model = Notification
        fields = [
            "id", "type", "title", "body", "is_read",
            "entity_type", "entity_id", "url", "created_at",
        ]
        read_only_fields = fields
