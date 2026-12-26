"""Charges the student one credit at the start of every minute of a call.

The web app's server owns the credits. This module only reports each minute and does
what the answer says, so a call can't go on when the server says stop, or when it
can't be reached.
"""

from __future__ import annotations

import asyncio
import logging
import os
import time
from collections.abc import Awaitable, Callable
from dataclasses import dataclass
from typing import Any
from urllib.parse import urlsplit

import aiohttp

logger = logging.getLogger("mentor.credits")

# Why a call ended. The same names as CallEnd in web/prisma/schema.prisma.
HUNG_UP = "HUNG_UP"
NO_CREDITS = "NO_CREDITS"
REPLACED = "REPLACED"
ERROR = "ERROR"


def is_safe_url(url: str) -> bool:
    """The secret may only travel encrypted, or inside this computer."""
    parts = urlsplit(url)
    return parts.scheme == "https" or (
        parts.scheme == "http" and parts.hostname in ("localhost", "127.0.0.1", "::1")
    )


class AppServer:
    """The web app's API for the agent. The secret stays between the two servers."""

    def __init__(self, url: str, secret: str) -> None:
        self._url = url.rstrip("/")
        self._secret = secret
        self._http: aiohttp.ClientSession | None = None

    @classmethod
    def from_env(cls) -> AppServer:
        url = os.getenv("APP_URL", "")
        secret = os.getenv("AGENT_SHARED_SECRET", "")
        if not url or not secret:
            logger.error("APP_URL and AGENT_SHARED_SECRET must be set to take calls")
        elif not is_safe_url(url):
            logger.error("APP_URL must start with https://, or the secret can be read")
            url = ""  # Every report fails, so no call goes on for free.
        return cls(url, secret)

    async def post(self, path: str, body: dict[str, Any]) -> tuple[int, dict[str, Any]]:
        """Returns the status and the JSON body. Raises when there is no answer."""
        if self._http is None:
            self._http = aiohttp.ClientSession(
                timeout=aiohttp.ClientTimeout(total=8),
                headers={"x-agent-secret": self._secret},
            )
        # Redirects are refused, so the secret is only ever sent to APP_URL.
        async with self._http.post(
            f"{self._url}{path}", json=body, allow_redirects=False
        ) as response:
            if response.content_type == "application/json":
                return response.status, await response.json()
            return response.status, {}

    async def aclose(self) -> None:
        if self._http is not None:
            await self._http.close()


Post = Callable[[str, dict[str, Any]], Awaitable[tuple[int, dict[str, Any]]]]


@dataclass
class UsageMeter:
    post: Post
    user_id: str
    room_name: str
    minute_seconds: float = 60.0
    # The student hears nothing until the first minute is paid, so give up sooner there.
    first_patience: float = 10.0
    retry_seconds: float = 2.0
    # Set when the call has to stop: can the student go on in the text chat?
    has_chat: bool = False

    async def run(self, on_balance: Callable[[int], None]) -> str:
        """Charges minute after minute. Returns the reason when the call has to end."""
        minute = 1
        next_at = time.monotonic()
        while True:
            # An unpaid minute may last as long as itself: then the call ends.
            patience = self.first_patience if minute == 1 else self.minute_seconds
            answer = await self._charge(minute, patience)
            if answer is None:
                return ERROR
            on_balance(int(answer.get("balance", 0)))
            if answer.get("action") != "continue":
                self.has_chat = answer.get("chat") is True
                return str(answer.get("reason") or ERROR)

            # After a restart, minutes of this call may already be paid. Go on from there.
            minute = max(minute, int(answer.get("minutesCharged", minute))) + 1
            next_at += self.minute_seconds
            await asyncio.sleep(max(0.0, next_at - time.monotonic()))

    async def _charge(self, minute: int, patience: float) -> dict[str, Any] | None:
        give_up_at = time.monotonic() + patience
        body = {
            "userId": self.user_id,
            "roomName": self.room_name,
            "minute": minute,
        }
        while True:
            try:
                status, answer = await self.post("/api/agent/usage", body)
            except Exception as e:
                logger.warning("minute %d not charged yet: %r", minute, e)
            else:
                if status == 200:
                    return answer
                logger.warning(
                    "minute %d not charged: HTTP %d %s", minute, status, answer
                )
                if status < 500 and status != 429:
                    return None  # Our request is wrong. Sending it again won't help.
            if time.monotonic() + self.retry_seconds >= give_up_at:
                return None
            await asyncio.sleep(self.retry_seconds)
