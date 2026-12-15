import logging

logger = logging.getLogger("hiringlens")
# HTTPX INFO output includes the request URL and query string.
logging.getLogger("httpx").setLevel(logging.WARNING)
