# Claude Code

## Подключение

Вариант A — команда (запишет конфиг в проект):

```bash
cd <project>
claude mcp add --scope project vibe-design -- npx -y vibe-design mcp
```

Вариант B — файл `.mcp.json` в корне проекта:

```json
{
  "mcpServers": {
    "vibe-design": {
      "command": "npx",
      "args": ["-y", "vibe-design", "mcp"]
    }
  }
}
```

Локальная разработка (пакет не опубликован) — укажите абсолютный путь:

```json
{
  "mcpServers": {
    "vibe-design": {
      "command": "node",
      "args": ["/absolute/path/to/AI-Driven_UXUI_Framework/src/mcp/server.mjs"]
    }
  }
}
```

Сервер запускается с cwd = корень проекта, поэтому framework читает
workflow-файлы проекта и хранит состояние в `.state/workflow.db` проекта.

## Сценарий

Пользователь открывает Claude Code в папке проекта и пишет:

> Let's create a fitness application.

Claude вызывает `get_project_status`, получает текущий этап (DISCOVER),
загружает `get_stage_instructions`, выполняет этап и завершает его через
`complete_stage`. Для гейтов с одобрением Claude останавливается и просит
человека: «DISCOVER завершён — одобрить?». Только после явной инструкции
человека агент вызывает `approve_stage`, и State Machine переводит workflow
на следующий этап.
