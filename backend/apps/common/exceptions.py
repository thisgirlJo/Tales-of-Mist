from rest_framework import status
from rest_framework.response import Response
from rest_framework.views import exception_handler


def custom_exception_handler(exc, context):
    """
    Wraps DRF's default handler to produce a consistent error envelope:
    {"success": false, "error": {"code": ..., "detail": ...}}
    """
    response = exception_handler(exc, context)

    if response is not None:
        error_payload = {
            "success": False,
            "error": {
                "code": response.status_code,
                "detail": response.data,
            },
        }
        response.data = error_payload

    return response


class ApplicationError(Exception):
    """Base class for domain-level errors raised from the service layer."""

    default_message = "An unexpected error occurred."
    default_status = status.HTTP_400_BAD_REQUEST

    def __init__(self, message: str = None, status_code: int = None):
        self.message = message or self.default_message
        self.status_code = status_code or self.default_status
        super().__init__(self.message)


class NotFoundError(ApplicationError):
    default_message = "Resource not found."
    default_status = status.HTTP_404_NOT_FOUND


class PermissionDeniedError(ApplicationError):
    default_message = "You do not have permission to perform this action."
    default_status = status.HTTP_403_FORBIDDEN


class ConflictError(ApplicationError):
    default_message = "A conflict occurred with the current state of the resource."
    default_status = status.HTTP_409_CONFLICT


class PaymentError(ApplicationError):
    default_message = "A payment error occurred."
    default_status = status.HTTP_402_PAYMENT_REQUIRED
