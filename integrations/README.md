# Integrations

Vibe Design подключается к AI-агентам как MCP-сервер (`vibe-design`).
Агент проектирует и думает; framework управляет процессом.

## Общий цикл работы агента

1. `get_project_status` — агент запрашивает текущее состояние
2. Framework возвращает состояние (этап, статус, approval)
3. `get_stage_instructions` — агент получает контракт текущего этапа
4. Агент выполняет этап (артефакты → `04_ARTIFACTS/`)
5. `complete_stage` — агент передаёт результат framework
6. State Machine проверяет условия завершения (output + exit criteria)
7. State Machine фиксирует завершение и `pending_approval`
8. После человеческого одобрения (`approve_stage`) начинается следующий этап

## Железное правило

Агент **не может** менять `workflow-state.json` или `.state/` напрямую.
Любое изменение состояния проходит только через инструменты MCP и гварды
State Machine. `workflow-state.json` — это экспортируемое зеркало базы данных,
которое перезаписывается при каждом переходе.

## Инструменты

`get_project_status`, `get_framework_rules`, `get_stage_instructions`,
`start_stage`, `complete_stage`, `approve_stage`, `reject_stage`,
`validate_fail`, `get_history`, `get_stage_outputs`.

## Платформы

| Папка | Хост | Конфиг |
| --- | --- | --- |
| `claude-code/` | Claude Code | `.mcp.json` в корне проекта |
| `codex/` | OpenAI Codex | `~/.codex/config.toml` (глобальный) |
| `pi/` | Pi | `.pi/mcp.json` в корне проекта |

Два способа подключения:

- **Опубликованный пакет:** `npx -y vibe-design mcp`
- **Локальная разработка:** `node <путь>/src/mcp/server.mjs` (сервер читает
  файлы workflow из cwd проекта; состояние хранится в `.state/workflow.db`)
