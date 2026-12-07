# Pi

## Подключение

Файл `.pi/mcp.json` в корне проекта (или `pi mcp add`):

```json
{
  "$schema": "https://pi.dev/schemas/mcp.schema.json",
  "mcpServers": {
    "vibe-design": {
      "command": "npx",
      "args": ["-y", "vibe-design", "mcp"],
      "cwd": ".",
      "description": "Vibe Design: state-driven UX/UI workflow (12 stages, human approval gates)"
    }
  }
}
```

Локальная разработка:

```json
{
  "mcpServers": {
    "vibe-design": {
      "command": "node",
      "args": ["/absolute/path/to/AI-Driven_UXUI_Framework/src/mcp/server.mjs"],
      "cwd": "."
    }
  }
}
```

Быстрая проверка подключения: `pi mcp list` — сервер должен появиться со
статусом connected и списком инструментов (`mcp__vibe-design__*`).

## Сценарий

В сессии Pi: «Let's create a fitness application». Агент начинает с
`get_project_status` и далее следует циклу: инструкции текущего этапа →
выполнение → `complete_stage` → при `pending_approval` останавливается и
спрашивает человека. Одобрение/отклонение проходит через те же инструменты
только после явной инструкции человека; все переходы проверяет State Machine.
