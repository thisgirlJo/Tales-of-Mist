from django.apps import AppConfig


class NovelsConfig(AppConfig):
    default_auto_field = "django.db.models.BigAutoField"
    name = "apps.novels"
    label = "novels"

    def ready(self):
        import apps.novels.signals  # noqa: F401
