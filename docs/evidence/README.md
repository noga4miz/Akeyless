# Evidence

Redacted outputs and screenshots that back the claims in the docs. No file contains a key or a secret value. Only files used by a kept document are tracked in git; the other screenshots (console tour, CLI session, B7 login steps, older Allure and CI pictures) stay on disk for the presentation and are git-ignored.

| File | What it shows |
|---|---|
| `cli-help.md` | Text of `akeyless -h` and related help (CLI 1.158.0) |
| `api-keys-cli-check.md`, `.raw.txt` | What each API key may do, checked with the CLI (redacted raw output behind it) |
| `gateway-allowed-access-help.md` | Local `--help` of the `gateway-*-allowed-access` commands |
| `dynamic-secret-run.md` | The Dynamic Secret runs: 401, 403, then the final success |
| `ci-demo-1-docs-only.png`, `ci-demo-2-code-smoke.png`, `ci-demo-3-tests-all.png`, `ci-pr30-code-smoke.png`, `ci-docs-automerge-run.png` | GitHub run pages of the CI scope demos (used by `docs/ci-walkthrough.html`) |
| `github-actions-secrets.png`, `github-actions-variables.png` | Names of the repo Secrets and Variables (GitHub never shows Secret values) |
| `tests/t-*.png` (39) | One screenshot per UI test case, from real runs (used by `docs/tests-explained.html`) |
| `../ci-walkthrough-img/` (14) | Pictures of the CI walkthrough page; `ci-02` to `ci-07` are rendered from the job log (banner says so) |
