# OpenAI Codex

## Подключение

Codex хранит MCP-серверы в глобальном конфиге `~/.codex/config.toml`:

```toml
[mcp_servers.vibe-design]
command = "npx"
args = ["-y", "vibe-design", "mcp"]
env = { "VIBE_DESIGN_WORKSPACE" = "/absolute/path/to/your/project" }
```

Локальная разработка:

```toml
[mcp_servers.vibe-design]
command = "node"
args = ["/absolute/path/to/AI-Driven_UXUI_Framework/src/mcp/server.mjs"]
env = { "VIBE_DESIGN_WORKSPACE" = "/absolute/path/to/your/project" }
```

Codex не гарантирует cwd = проект, поэтому путь к проекту задаётся явно
через `VIBE_DESIGN_WORKSPACE`. Если переменная не задана, сервер использует
свой cwd, а workflow-файлы берёт из бандла пакета.

## Сценарий

В Codex: «Let's create a fitness application». Агент ведёт процесс через
инструменты `vibe-design` (статус → инструкции этапа → выполнение →
`complete_stage`). Этапы с гейтом останавливаются на `pending_approval` —
агент сообщает человеку и ждёт явного одобрения перед `approve_stage`.
