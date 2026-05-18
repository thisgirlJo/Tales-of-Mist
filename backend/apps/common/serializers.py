from rest_framework import serializers

from .report_models import Report


class ReportSerializer(serializers.ModelSerializer):
    class Meta:
        model = Report
        fields = ["id", "content_type", "content_id", "reason", "description", "created_at"]
        read_only_fields = ["id", "created_at"]
