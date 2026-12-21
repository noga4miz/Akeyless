"""B18: proof that the command evidence attached to Allure never carries a secret (fake values only, nothing real)."""
import base64
import json
import urllib.parse

import allure
import cli_helper
from cli_helper import mask, run_logged

FAKE = "fake-secret-value-123456"   # obviously fake


@allure.title("Masking hides secret values, encoded forms and secret flag values")
@allure.feature("Command evidence")
def test_mask_hides_fake_secret(monkeypatch):
    monkeypatch.setenv("FAKE_ACCESS_KEY", FAKE)          # name ends with KEY: on the secret list
    text = f"raw={FAKE} b64={base64.b64encode(FAKE.encode()).decode()} akeyless configure --access-key other-value-999"
    out = mask(text)
    assert FAKE not in out and "other-value-999" not in out and "ZmFrZS1z" not in out
    assert "--access-key ***" in out


@allure.title("run_logged attaches the masked command and output, and only the length for value commands")
@allure.feature("Command evidence")
def test_run_logged_attachments_are_masked(monkeypatch):
    attached = []
    monkeypatch.setattr(cli_helper.allure, "attach", lambda body, name=None, attachment_type=None: attached.append((name, body)))
    # the fake secret travels only in the environment and is echoed back by the command
    code, _ = run_logged(["sh", "-c", "echo $FAKE_PASSWORD; echo err >&2"], extra_env={"FAKE_PASSWORD": FAKE})
    assert code == 0
    names = [n for n, _ in attached]
    assert names == ["command", "exit code", "stdout", "stderr"]
    assert FAKE not in " ".join(b for _, b in attached)
    assert dict(attached)["stdout"].strip() == "***"
    # a value command shows lengths only
    attached.clear()
    run_logged(["echo", "get-secret-value", FAKE])
    assert dict(attached)["stdout"].startswith("(value not shown)")


@allure.title("Masking covers stderr, URL-encoded and JSON forms, and upper-case flags")
@allure.feature("Command evidence")
def test_mask_stderr_url_json_and_flag_case(monkeypatch):
    secret = "p@ss/word+very\"secret1"                  # characters that change in URL and JSON form
    monkeypatch.setenv("FAKE_PASSWORD", secret)
    attached = []
    monkeypatch.setattr(cli_helper.allure, "attach", lambda body, name=None, attachment_type=None: attached.append((name, body)))
    url, js = urllib.parse.quote(secret, safe=""), json.dumps(secret)
    _, out = run_logged(["sh", "-c", f"echo '{url}' >&2; echo '{js}'; echo x --AUTH-KEY abc123456"])
    shown = " ".join(b for _, b in attached) + out      # attachments AND the returned text
    assert secret not in shown and url not in shown and js[1:-1] not in shown
    assert "abc123456" not in dict(attached)["command"]   # the flag value is hidden in the shown command line
    assert "--AUTH-KEY ***" in mask("--AUTH-KEY abc123456")
