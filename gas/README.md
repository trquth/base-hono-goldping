# Google Apps Script scheduler

Pushes the gold prices to Telegram several times a day by calling the Worker's `POST /notify` (`{"target":"chat"}`): one message with every board and the menu buttons to the private chat. The Worker's own cron already sends at 08:00 Vietnam time; this script adds more pushes.

| File | What |
|---|---|
| `Code.gs` | `pushPrices` (called by the triggers), `installTriggers`, `removeTriggers`, `checkSetup` |
| `appsscript.json` | Manifest: time zone `Asia/Ho_Chi_Minh`, V8, scopes for `UrlFetchApp` and triggers |

## Schedule

`SCHEDULE` in `Code.gs` (default `{hour: 7, minute: 0}`, `{hour: 13, minute: 30}`, `{hour: 20, minute: 0}`): one daily trigger per entry, Vietnam time. Apps Script fires a trigger "near" its minute (within about 15 minutes after it), so 13:30 runs between 13:30 and 13:45. Keep 08:00 out of the list while the Worker's cron (`0 1 * * *` = 08:00) runs, or that push is sent twice. To change the times, edit `SCHEDULE` and run `installTriggers` again (it replaces the old triggers).

## Setup

1. Go to [script.google.com](https://script.google.com) → **New project**, name it e.g. "Gold Ping scheduler".
2. Replace `Code.gs` with this folder's `Code.gs`. In **Project Settings**, tick **Show "appsscript.json" manifest file in editor**, then replace it with this folder's `appsscript.json`.
3. **Project Settings → Script Properties**:

   | Property | Value |
   |---|---|
   | `API_KEY` | the Worker's `API_KEY` (the same value as the GitHub secret `API_KEY` and `.env`) |
   | `WORKER_URL` (optional) | defaults to `https://goldping.tranquthien.workers.dev` |

4. In the editor, run **`checkSetup`** and authorize when asked. The log should show `GET /health → 200` and `GET /prices → 200 (API_KEY accepted)`; nothing is sent to Telegram.
5. Run **`pushPrices`** once: one message arrives in the chat.
6. Run **`installTriggers`**: **Triggers** (clock icon) lists three `pushPrices` triggers.

With [clasp](https://github.com/google/clasp) instead: `cd gas && npx @google/clasp@3.4.1 create --type standalone --title "Gold Ping scheduler" && npx @google/clasp@3.4.1 push`, then steps 3 to 6. `clasp create` writes `.clasp.json` (the script id, gitignored); it holds no secret. After that, GitHub Actions can push for you (below).

## Push from GitHub Actions

`.github/workflows/gas.yml` ("Push Apps Script") pushes `Code.gs` and `appsscript.json` to the Apps Script project. It runs only when you start it, on `main`:

```bash
pnpm gas:push           # gh workflow run gas.yml --ref main
pnpm gas:push --watch   # and follow the run
pnpm manage gas         # same, from the menu
```

or Actions → Push Apps Script → Run workflow. It pushes what is on `origin/main`, so commit and push your `gas/` changes first (the script warns when they differ). `pnpm gas:push` needs the GitHub CLI: `brew install gh`, then `gh auth login`. Before the push the workflow writes `package.json`'s version into `Code.gs` (`var VERSION = 'dev';` in the repository becomes e.g. `'0.1.1'`); `pushPrices` logs it with each push and `checkSetup` shows it next to the Worker's version. Installed triggers keep running and use the new code. One-time setup:

1. Create the Apps Script project (Setup, steps 1 to 3 above) and copy its **Script ID** (Project Settings → IDs).
2. On your machine: `npx @google/clasp@3.4.1 login`. It opens Google sign-in and writes `~/.clasprc.json`. Also enable the Apps Script API for your account at [script.google.com/home/usersettings](https://script.google.com/home/usersettings), or clasp cannot push.
3. In GitHub → Settings → Secrets and variables → Actions:

   | Kind | Name | Value |
   |---|---|---|
   | Secret | `CLASPRC_JSON` | the whole contents of `~/.clasprc.json` (it holds a Google refresh token: never share or print it) |
   | Variable (or secret) | `GAS_SCRIPT_ID` | the Script ID, at the repository level: not under Settings → Environments |

4. Run `pnpm gas:push` once, then run `installTriggers` in the editor if not done yet.

`.env.example` lists `GAS_SCRIPT_ID` and `CLASPRC_JSON` as a local reference only: they are not Worker bindings and the workflow reads them from GitHub, never from `.env`.

The workflow writes the credentials owner-only, never prints them and removes them at the end; `gas/.clasp.json` is generated from `GAS_SCRIPT_ID` (gitignored) and `gas/.claspignore` keeps this README out of the push. If the run stops with "Missing: GAS_SCRIPT_ID", the ID is under an Environment or has another name: add it on the repository's Actions page, named exactly `GAS_SCRIPT_ID`. If the push fails with an authentication error, the refresh token expired or was revoked: run `clasp login` again and update `CLASPRC_JSON`.

## Using an existing project (e.g. Gold Price Daily)

A push replaces **every** file of the target project with `Code.gs` and `appsscript.json`. To turn the old Apps Script project (Gold Price Daily) into the scheduler:

1. **Back it up**: Overview (ⓘ) → **Make a copy**.
2. Set the repository **variable** `GAS_SCRIPT_ID` to its Script ID (Project Settings → IDs), and delete any **secret** `GAS_SCRIPT_ID`: a secret with the same value makes GitHub mask the id (`***`) in the run.
3. `pnpm gas:push --watch`, then reload the editor: only `Code.gs` and `appsscript.json` remain.
4. **Triggers**: delete the old ones (their functions no longer exist), then set `API_KEY` in Script Properties, run `checkSetup` and `installTriggers`.
5. The old web app (`doPost`) is gone: point Telegram at the Worker with `pnpm webhook`. The old code held the bot token in plain text and the project history keeps it: revoke that token with @BotFather if you have not.

## Telegram report

After every push, the workflow's last job ("Report the result") sends the outcome to Telegram through base-hono-buzz's `notify.yml`, like the Worker deploy: "Gold Ping · Apps Script", the pushed version and the editor link on success, the failed stage on failure. It uses the same repository secret `NOTIFY_API_KEY` (buzz's key); without it the report is skipped quietly and the push still succeeds.

## Where did my push go?

1. Open the run (Actions → Push Apps Script). Its summary shows the version, the files and the project link; in the log, "Push with clasp" should list `Code.gs` and `appsscript.json` as pushed.
2. Open that link, or in your project check **Project Settings → IDs → Script ID** equals `GAS_SCRIPT_ID`. The link is shown only when `GAS_SCRIPT_ID` is a repository variable, with the Script ID's last 6 characters to compare. If it reads `***`, the same value is also saved as a secret: delete the secret and keep the variable.
3. **Reload the editor page**: it does not refresh by itself. `Code.gs` should start with `var VERSION = '<version>';`.
4. The workflow pushes `origin/main`: commit and push your `gas/` changes before `pnpm gas:push`.

`clasp push --force` replaces **every** file of the target project. If `GAS_SCRIPT_ID` pointed at another project, its files were replaced: restore them from that project's version history (File → Project history) and fix `GAS_SCRIPT_ID`.

## Failures

`pushPrices` logs the status and error code, never the key, then throws so Apps Script emails you the failure (Triggers → notifications):

| Status | Meaning |
|---|---|
| 401 `UNAUTHORIZED` | `API_KEY` differs from the Worker's: update the Script Property |
| 503 `NOT_CONFIGURED` | the Worker has no `TELEGRAM_BOT_TOKEN` or `TELEGRAM_CHAT_ID` |
| 502 `PROVIDER_ERROR` / `TELEGRAM_ERROR` | no provider answered, or Telegram failed; the next run retries |

When `API_KEY` is rotated, update the Script Property too. To stop the pushes, run `removeTriggers`.
