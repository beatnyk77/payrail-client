"""Thin client for the PayRail payment rail validation API.

No dependencies: standard library only, Python 3.9+.

    from payrail_client import PayRail

    payrail = PayRail()
    verdict = payrail.validate(ifsc="HDFC0000001", currency="INR", amount_minor=250000)
    print(verdict["institution"]["name"], verdict["recommended_rail"])
"""

from __future__ import annotations

import json
import urllib.error
import urllib.request
from typing import Any, Mapping, Optional

__all__ = ["PayRail", "PayRailError", "DEFAULT_BASE_URL"]
__version__ = "0.1.1"

DEFAULT_BASE_URL = "https://payrail.foundersoffice.co"


class PayRailError(Exception):
    """Raised when PayRail answers with a non-2xx status or cannot be reached."""

    def __init__(self, message: str, status: Optional[int] = None, body: Any = None) -> None:
        super().__init__(message)
        self.status = status
        self.body = body


class PayRail:
    """A client for the PayRail API. The open endpoint takes no key."""

    def __init__(
        self,
        base_url: str = DEFAULT_BASE_URL,
        api_key: Optional[str] = None,
        timeout: float = 20.0,
    ) -> None:
        self.base_url = base_url.rstrip("/")
        self.api_key = api_key
        self.timeout = timeout

    def _request(self, path: str, method: str = "GET", payload: Any = None) -> Any:
        data = json.dumps(payload).encode("utf-8") if payload is not None else None
        headers = {
            "accept": "application/json",
            # urllib's default User-Agent is refused by the edge in front of
            # PayRail (Cloudflare error 1010), so identify the client instead.
            "user-agent": f"payrail-client-python/{__version__}",
        }
        if data is not None:
            headers["content-type"] = "application/json"
        if self.api_key:
            headers["authorization"] = f"Bearer {self.api_key}"

        request = urllib.request.Request(
            f"{self.base_url}{path}", data=data, headers=headers, method=method
        )
        try:
            with urllib.request.urlopen(request, timeout=self.timeout) as response:
                body = response.read().decode("utf-8")
                return json.loads(body) if body else None
        except urllib.error.HTTPError as error:
            raw = error.read().decode("utf-8", "replace")
            try:
                parsed: Any = json.loads(raw) if raw else None
            except ValueError:
                parsed = raw
            raise PayRailError(
                f"PayRail answered {error.code} on {path}", status=error.code, body=parsed
            ) from None
        except urllib.error.URLError as error:
            raise PayRailError(f"Could not reach PayRail on {path}: {error.reason}") from None

    def validate(self, payload: Optional[Mapping[str, Any]] = None, **fields: Any) -> dict:
        """Validate one payment identifier and return the verdict with rail reachability.

        Supply at least one of ifsc, iban, bic, aba_routing, sort_code (with
        account_number). Optional: currency, destination_country, amount_minor.

        A verdict with ``valid: False`` is a normal 200 response: the request was
        well formed, the identifier is not.
        """
        body = dict(payload) if payload else {}
        body.update(fields)
        if not body:
            raise PayRailError("validate() needs at least one identifier, for example ifsc='HDFC0000001'.")
        return self._request("/v1/validate", method="POST", payload=body)

    def data_sources(self) -> dict:
        """Every data source with its release, effective date and age in days."""
        return self._request("/v1/data-sources")

    def health(self) -> dict:
        """Liveness."""
        return self._request("/healthz")
