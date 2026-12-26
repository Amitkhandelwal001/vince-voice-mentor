"""The meter decides if a call goes on, so check it without LiveKit or a web server."""

import asyncio
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent.parent / "src"))

from credits import ERROR, NO_CREDITS, REPLACED, UsageMeter, is_safe_url

MINUTE = 0.05


class FakeServer:
    """Behaves like web/lib/credits.ts for one call."""

    def __init__(self, balance: int, charged: int = 0) -> None:
        self.balance = balance
        self.charged = charged
        self.requests: list[int] = []
        self.failures: list[Exception | int] = []
        self.replaced = False

    async def post(self, path: str, body: dict) -> tuple[int, dict]:
        assert path == "/api/agent/usage"
        assert (body["userId"], body["roomName"]) == ("user_1", "practice_1")
        self.requests.append(body["minute"])
        if self.failures:
            failure = self.failures.pop(0)
            if isinstance(failure, Exception):
                raise failure
            return failure, {}
        if self.replaced:
            return 200, {"action": "stop", "reason": REPLACED, "balance": self.balance}
        if body["minute"] > self.charged:
            if self.balance < 1:
                return 200, {"action": "stop", "reason": NO_CREDITS, "balance": 0}
            self.balance -= 1
            self.charged = body["minute"]
        return 200, {
            "action": "continue",
            "balance": self.balance,
            "minutesCharged": self.charged,
        }


def meter(server: FakeServer) -> UsageMeter:
    return UsageMeter(
        post=server.post,
        user_id="user_1",
        room_name="practice_1",
        minute_seconds=MINUTE,
        first_patience=MINUTE,
        retry_seconds=MINUTE / 10,
    )


async def test_two_credits_last_two_minutes() -> None:
    server, balances = FakeServer(balance=2), []
    started = asyncio.get_running_loop().time()
    assert await meter(server).run(balances.append) == NO_CREDITS
    minutes = (asyncio.get_running_loop().time() - started) / MINUTE
    assert 2.0 <= minutes < 2.8
    assert server.requests == [1, 2, 3]
    assert balances == [1, 0, 0]


async def test_knows_if_the_student_can_go_on_in_the_chat() -> None:
    for chat in (True, False):

        async def post(_path: str, _body: dict, chat: bool = chat) -> tuple[int, dict]:
            return 200, {
                "action": "stop",
                "reason": NO_CREDITS,
                "balance": 0,
                "chat": chat,
            }

        m = UsageMeter(post, "user_1", "practice_1")
        assert await m.run(lambda _: None) == NO_CREDITS
        assert m.has_chat is chat


async def test_no_credits_stops_before_the_first_minute() -> None:
    server = FakeServer(balance=0)
    assert await meter(server).run(lambda _: None) == NO_CREDITS
    assert server.requests == [1]


async def test_retries_the_same_minute_after_a_failure() -> None:
    server = FakeServer(balance=1)
    server.failures = [ConnectionError("down"), 500, 429]
    assert await meter(server).run(lambda _: None) == NO_CREDITS
    assert server.requests == [1, 1, 1, 1, 2]
    assert server.charged == 1


async def test_ends_when_the_server_stays_away() -> None:
    server = FakeServer(balance=100)
    server.failures = [ConnectionError("down")] * 1000
    await asyncio.wait_for(meter(server).run(lambda _: None), MINUTE * 3)
    assert server.charged == 0


async def test_does_not_retry_a_refused_request() -> None:
    for status in (400, 403, 409):
        server = FakeServer(balance=100)
        server.failures = [status]
        assert await meter(server).run(lambda _: None) == ERROR
        assert server.requests == [1]


async def test_a_restarted_agent_goes_on_from_the_paid_minutes() -> None:
    server = FakeServer(balance=1, charged=3)
    assert await meter(server).run(lambda _: None) == NO_CREDITS
    assert server.requests == [1, 4, 5]


async def test_stops_when_another_call_replaced_this_one() -> None:
    server = FakeServer(balance=5)
    server.replaced = True
    assert await meter(server).run(lambda _: None) == REPLACED


def test_the_secret_is_only_sent_over_https_or_locally() -> None:
    assert is_safe_url("https://vince.example")
    assert is_safe_url("http://localhost:3000")
    assert is_safe_url("http://127.0.0.1:3000")
    assert not is_safe_url("http://vince.example")
    assert not is_safe_url("http://localhost.evil.example")
    assert not is_safe_url("vince.example")


async def test_cancelling_stops_the_charges() -> None:
    server = FakeServer(balance=100)
    task = asyncio.create_task(meter(server).run(lambda _: None))
    await asyncio.sleep(MINUTE * 1.5)
    task.cancel()
    await asyncio.sleep(MINUTE * 2)
    assert server.requests == [1, 2]
