from rest_framework.response import Response
from rest_framework import status

from .exceptions import ApplicationError


class ServiceMixin:
    """
    Mixin for DRF views that delegates to a service layer.
    Catches ApplicationError and converts it to the appropriate HTTP response.
    """

    def handle_service_call(self, fn, *args, **kwargs):
        try:
            return fn(*args, **kwargs)
        except ApplicationError as exc:
            return Response(
                {"success": False, "error": {"code": exc.status_code, "detail": exc.message}},
                status=exc.status_code,
            )


class SuccessResponseMixin:
    """Wraps serializer data in a consistent {success, data} envelope."""

    def get_success_response(self, data, status_code=status.HTTP_200_OK):
        return Response({"success": True, "data": data}, status=status_code)
