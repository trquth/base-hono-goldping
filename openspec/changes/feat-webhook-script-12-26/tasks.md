# Tasks

## 1. Script

- [x] 1.1 `scripts/set-webhook.sh`: Worker URL resolution, `API_KEY` from the shell or `.env` through stdin, POST `/telegram/set-webhook` then GET `/telegram/webhook-info`, `--webhook-url`, `--info`, `--help`, a hint per failed status
- [x] 1.2 `"webhook": "bash scripts/set-webhook.sh"` in `package.json`
- [x] 1.3 `webhook` action in `scripts/manage.sh`
- [x] 1.4 `WORKER_URL` in `.env.example`

## 2. Docs and checks

- [x] 2.1 Docs: `README.md`, `docs/deployment.md`, `docs/openspec.md`, `CLAUDE.md`
- [x] 2.2 `bash -n scripts/set-webhook.sh`, `pnpm typecheck && pnpm build`
