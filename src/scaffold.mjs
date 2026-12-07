// Project scaffolding: `vibe-design init` copies the framework workflow files
// into a user project so the framework state, stage prompts, and project data
// live next to the product being designed.
import { cpSync, existsSync, writeFileSync, mkdirSync, readdirSync, statSync } from 'node:fs';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const PACKAGE_DIR = resolve(fileURLToPath(new URL('..', import.meta.url)));

// Workflow definition files copied into the target project.
const COPY = [
  '00_MASTER',
  '01_DESIGN_PROCESS',
  '02_QUALITY_ITERATION',
  '03_PROJECT_DATA',
  '04_ARTIFACTS',
];

export function scaffoldProject(targetDir) {
  const target = resolve(targetDir);
  mkdirSync(target, { recursive: true });

  for (const rel of COPY) {
    copyIfMissing(join(PACKAGE_DIR, rel), join(target, rel));
  }

  writeFileSync(join(target, 'AGENT.md'), AGENT_TEMPLATE);

  // Agent connection configs for the two most common hosts; codex uses a
  // global config file (see integrations/codex/README.md).
  if (!existsSync(join(target, '.pi', 'mcp.json'))) {
    mkdirSync(join(target, '.pi'), { recursive: true });
    writeFileSync(join(target, '.pi', 'mcp.json'), PI_CONFIG);
  }
  if (!existsSync(join(target, '.mcp.json'))) {
    writeFileSync(join(target, '.mcp.json'), CLAUDE_CONFIG);
  }

  return { target, copied: COPY };
}

// Copy files that do not exist yet in the target — re-running init never
// overwrites project data (03_PROJECT_DATA) or customized files.
function copyIfMissing(src, dest) {
  const st = statSync(src);
  if (st.isDirectory()) {
    mkdirSync(dest, { recursive: true });
    for (const entry of readdirSync(src)) {
      copyIfMissing(join(src, entry), join(dest, entry));
    }
    return;
  }
  if (!existsSync(dest)) cpSync(src, dest);
}

const CLAUDE_CONFIG = JSON.stringify(
  {
    mcpServers: {
      'vibe-design': {
        command: 'npx',
        args: ['-y', 'vibe-design', 'mcp'],
      },
    },
  },
  null,
  2
) + '\n';

const PI_CONFIG = JSON.stringify(
  {
    $schema: 'https://pi.dev/schemas/mcp.schema.json',
    mcpServers: {
      'vibe-design': {
        command: 'npx',
        args: ['-y', 'vibe-design', 'mcp'],
        cwd: '.',
        description: 'Vibe Design: state-driven UX/UI workflow (12 stages, human approval gates)',
      },
    },
  },
  null,
  2
) + '\n';

const AGENT_TEMPLATE = `# Vibe Design Framework

This project runs the AI-Driven UX/UI workflow. The process is controlled by
the Vibe Design MCP server (vibe-design), not by this file.

## Rules for the agent

1. Query \`get_project_status\` — the workflow is state-driven; execute only the
   current active stage.
2. Load the stage contract with \`get_stage_instructions\` before working.
3. Read \`get_framework_rules\` once at the start.
4. Produce the stage OUTPUT, verify the EXIT CRITERIA, then save with
   \`complete_stage\` (exit_criteria_confirmed: true).
5. Save detailed deliverables as files under \`04_ARTIFACTS/<stage>/\` and
   summaries into \`03_PROJECT_DATA/current-state.md\` as the stage prompt instructs.
6. NEVER edit \`00_MASTER/workflow-state.json\` or \`.state/\` directly — every
   state change goes through the MCP tools and the state machine guards.
7. \`approve_stage\` / \`reject_stage\` / \`validate_fail\` are HUMAN decisions —
   call them only when the human explicitly instructed to do so.

The workflow: DISCOVER → DEFINE → FLOW → STRUCTURE → WIREFRAME → DESIGN →
PROTOTYPE → GENERATE → SELF_CRITIQUE → HUMAN_REVIEW → IMPROVE → VALIDATE.
`;
