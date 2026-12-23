"""Use Shiny's asynchronous transport contract, including session-local flushes."""

import asyncio

import pytest

from shinyglass import update_glass_theme


class Session:
    def __init__(self):
        self.pending = []
        self.sent = []

    def on_flushed(self, callback, once=True):
        assert once is True
        self.pending.append(callback)

    async def flush(self):
        callbacks, self.pending = self.pending, []
        for callback in callbacks:
            await callback()

    async def send_custom_message(self, kind, payload):
        await asyncio.sleep(0)
        self.sent.append((kind, payload))


def test_async_session_flushes_once_in_registration_order():
    a, b = Session(), Session()
    update_glass_theme(a, preset="dark", tokens={"radius": "18px"})
    update_glass_theme(b, primary="#ff00ff")
    update_glass_theme(a, intensity=0)
    assert not a.sent and not b.sent
    asyncio.run(a.flush())
    asyncio.run(a.flush())
    assert a.sent == [
        ("shinyglass", {"preset": "dark", "tokens": {"--glass-radius": "18px"}}),
        ("glassPreset", "dark"),
        ("shinyglass", {"intensity": 0}),
    ]
    assert not b.sent
    asyncio.run(b.flush())
    assert b.sent == [("shinyglass", {"primary": "#ff00ff"})]


def test_empty_and_invalid_changes_do_not_register_work():
    session = Session()
    update_glass_theme(session)
    with pytest.raises(ValueError):
        update_glass_theme(session, density="tight")
    with pytest.raises(ValueError):
        update_glass_theme(session, tokens={"radius": "<style>"})
    assert not session.pending


def test_installed_schema_and_live_options_match():
    import inspect
    import json
    from shinyglass._assets import static_dir

    schema = json.loads((static_dir() / "protocol.json").read_text(encoding="utf-8"))
    fields = schema["properties"]
    assert set(inspect.signature(update_glass_theme).parameters) == set(fields) | {"session"}
    session = Session()
    for name, spec in fields.items():
        if spec["type"] == "boolean" or "enum" in spec:
            with pytest.raises(ValueError):
                update_glass_theme(session, **{name: "invalid-option"})
    assert not session.pending
    update_glass_theme(
        session, primary="purple", text_size="larger", contrast="more",
        transparency="reduce", specular=False, nav_morph=False, intensity=0,
        tokens={"radius": "28px"}
    )
    asyncio.run(session.flush())
    assert session.sent == [("shinyglass", {
        "primary": "#AF52DE", "text_size": "larger", "contrast": "more",
        "transparency": "reduce", "specular": False, "nav_morph": False,
        "intensity": 0, "tokens": {"--glass-radius": "28px"}
    })]
