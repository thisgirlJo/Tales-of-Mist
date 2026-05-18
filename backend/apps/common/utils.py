import hashlib
import secrets
import string


def generate_token(length: int = 64) -> str:
    """Generate a cryptographically secure random token."""
    alphabet = string.ascii_letters + string.digits
    return "".join(secrets.choice(alphabet) for _ in range(length))


def hash_ip(ip_address: str) -> str:
    """One-way hash of an IP address for analytics without storing PII."""
    return hashlib.sha256(ip_address.encode()).hexdigest()


def get_client_ip(request) -> str:
    x_forwarded_for = request.META.get("HTTP_X_FORWARDED_FOR")
    if x_forwarded_for:
        return x_forwarded_for.split(",")[0].strip()
    return request.META.get("REMOTE_ADDR", "")
