// Vibe Design MCP server.
// Exposes the framework to AI agents (Claude Code, Codex, Pi) over the Model
// Context Protocol. The agent designs and thinks; the framework controls the
// process. Every state change goes through the state machine — the agent
// cannot modify workflow-state.json directly (it is only an exported mirror).
import { resolve } from 'node:path';
import { McpServer } from '@modelcontextprotocol/server';
import { StdioServerTransport } from '@modelcontextprotocol/server/stdio';
import * as z from 'zod/v4';
import { createFramework } from '../framework.mjs';

const WORKSPACE = resolve(process.env.VIBE_DESIGN_WORKSPACE || process.cwd());
const framework = createFramework(WORKSPACE);

const server = new McpServer({
  name: 'vibe-design',
  version: '1.0.0',
  instructions: `Vibe Design — a state-driven UX/UI design workflow framework.

The workflow has 12 stages in 2 phases (DISCOVER → DEFINE → FLOW → STRUCTURE →
WIREFRAME → DESIGN → PROTOTYPE → GENERATE → SELF_CRITIQUE → HUMAN_REVIEW →
IMPROVE → VALIDATE). The state machine enforces the sequence technically:
stages cannot be skipped, gated stages require human approval, and IMPROVE
cannot start without an APPROVED HUMAN_REVIEW.

Rules for the agent:
1. Execute only the current active stage from get_project_status.
2. Load the stage contract with get_stage_instructions before working.
3. Produce the required OUTPUT fields and verify the EXIT CRITERIA.
4. Save the result with complete_stage (exit_criteria_confirmed: true).
5. NEVER edit workflow-state.json or the .state database directly — every
   state change goes through these tools and the state machine guards.
6. Approve/reject tools represent the human's decision. Only call them when
   the human explicitly instructed to approve or reject a stage.`,
});

// --- Status & context -------------------------------------------------------

server.registerTool(
  'get_project_status',
  {
    description:
      'Return the current workflow state: phase, active stage, status, completed stages, pending approval, next action, iteration.',
    inputSchema: z.object({}),
    annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
  },
  async () => {
    const s = framework.status();
    return {
      content: [{ type: 'text', text: JSON.stringify(s, null, 2) }],
      structuredContent: { state: s },
    };
  }
);

server.registerTool(
  'get_framework_rules',
  {
    description: 'Return the binding global rules of the framework (state discipline, approval, artifacts).',
    inputSchema: z.object({}),
    annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
  },
  async () => {
    const rules = framework.readWorkflowFile('00_MASTER/global-rules.md');
    return { content: [{ type: 'text', text: rules ?? 'global-rules.md not found' }] };
  }
);

server.registerTool(
  'get_stage_instructions',
  {
    description:
      'Load the stage prompt (contract: INPUT, INSTRUCTIONS, OUTPUT, EXIT CRITERIA, HANDOFF). Defaults to the current active stage. Viewing is not executing.',
    inputSchema: z.object({ stage: z.string().optional().describe('Stage id; defaults to the current active stage') }),
    annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
  },
  async ({ stage }) => {
    const s = framework.status();
    const id = stage ?? s.current_stage;
    if (!id) {
      return { content: [{ type: 'text', text: 'Workflow is complete. No active stage.' }] };
    }
    const prompt = framework.stagePrompt(id);
    if (!prompt) {
      const known = framework.stageIds.join(', ');
      return { content: [{ type: 'text', text: `Unknown stage "${id}". Known stages: ${known}` }], isError: true };
    }
    const header = `Current stage: ${s.current_stage} (status ${s.status}, iteration ${s.iteration})\n\n`;
    return { content: [{ type: 'text', text: header + prompt }] };
  }
);

// --- Stage execution ----------------------------------------------------------

server.registerTool(
  'start_stage',
  {
    description:
      'Start the current active stage. Rejected by the state machine if the stage is not current, the previous stage is not completed, approval is pending, or a hard guard applies.',
    inputSchema: z.object({ stage: z.string().describe('Stage id; must be the current active stage') }),
    annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false },
  },
  async ({ stage }) => {
    const res = framework.startStage(stage);
    if (!res.ok) return { content: [{ type: 'text', text: res.error }], isError: true };
    return {
      content: [{ type: 'text', text: `Stage ${stage} started.` }],
      structuredContent: { state: res.state },
    };
  }
);

server.registerTool(
  'complete_stage',
  {
    description:
      'Save the stage output to the framework database and finish the stage. Requires exit_criteria_confirmed: true — the agent must verify the EXIT CRITERIA from the stage prompt first. Gated stages then wait for human approval; others auto-advance.',
    inputSchema: z.object({
      stage: z.string().describe('Stage id; must be the current active stage'),
      output: z.string().describe('Full text of the stage deliverables (summary of all OUTPUT fields)'),
      exit_criteria_confirmed: z.boolean().describe('true only if every EXIT CRITERION of the stage prompt is satisfied'),
    }),
    annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false },
  },
  async ({ stage, output, exit_criteria_confirmed }) => {
    const res = framework.completeStage({ stage, output, exitCriteriaChecked: exit_criteria_confirmed === true });
    if (!res.ok) return { content: [{ type: 'text', text: res.error }], isError: true };
    const approvalNote = res.state.pending_approval
      ? `\n\n⛔ Human approval required for ${stage}. The workflow will not advance until the human approves via approve_stage (or rejects via reject_stage).`
      : '';
    return {
      content: [{ type: 'text', text: `Stage ${stage} completed and saved to the database.${approvalNote}` }],
      structuredContent: { state: res.state },
    };
  }
);

// --- Human approval interface ---------------------------------------------------

server.registerTool(
  'approve_stage',
  {
    description:
      'HUMAN DECISION. Approve the completed stage and advance the workflow. Call only when the human explicitly instructed approval. The state machine rejects this call if no approval is pending.',
    annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false },
    inputSchema: z.object({
      stage: z.string().describe('Stage id awaiting approval'),
      note: z.string().optional().describe('Optional human note'),
    }),
  },
  async ({ stage, note }) => {
    const res = framework.approveStage({ stage, note });
    if (!res.ok) return { content: [{ type: 'text', text: res.error }], isError: true };
    return {
      content: [{ type: 'text', text: `Stage ${stage} approved by human.` }],
      structuredContent: { state: res.state },
    };
  }
);

server.registerTool(
  'reject_stage',
  {
    description:
      'HUMAN DECISION. Reject the completed stage with actionable feedback; the stage is reworked and iteration increases. Call only when the human explicitly instructed rejection.',
    annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false },
    inputSchema: z.object({
      stage: z.string().describe('Stage id awaiting approval'),
      feedback: z.string().describe('Actionable items to fix'),
    }),
  },
  async ({ stage, feedback }) => {
    const res = framework.rejectStage({ stage, feedback });
    if (!res.ok) return { content: [{ type: 'text', text: res.error }], isError: true };
    return {
      content: [{ type: 'text', text: `Stage ${stage} rejected. Rework required.` }],
      structuredContent: { state: res.state },
    };
  }
);

server.registerTool(
  'validate_fail',
  {
    description:
      'HUMAN DECISION after a FAIL validation report. The only allowed backward transition: VALIDATE → IMPROVE (iteration + 1).',
    inputSchema: z.object({ reason: z.string().describe('Why validation failed') }),
    annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false },
  },
  async ({ reason }) => {
    const res = framework.failValidate({ reason });
    if (!res.ok) return { content: [{ type: 'text', text: res.error }], isError: true };
    return {
      content: [{ type: 'text', text: 'Validation failed. Back to IMPROVE.' }],
      structuredContent: { state: res.state },
    };
  }
);

// --- Records --------------------------------------------------------------------

server.registerTool(
  'get_history',
  {
    description: 'Return the transition history of the workflow from the database.',
    inputSchema: z.object({ limit: z.number().int().min(1).max(200).optional().describe('Number of recent events (default 25)') }),
    annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
  },
  async ({ limit }) => {
    const rows = framework.history(limit ?? 25);
    const lines = rows.map((r) => {
      const t = r.from_status && r.to_status ? ` (${r.from_status} → ${r.to_status})` : '';
      return `[${r.ts}] ${r.stage ?? '-'} | ${r.event}${t} | iter ${r.iteration} | ${r.note}`;
    });
    return { content: [{ type: 'text', text: lines.length ? lines.join('\n') : '(no transitions yet)' }] };
  }
);

server.registerTool(
  'get_stage_outputs',
  {
    description: 'Return previously saved stage outputs from the database (inputs for later stages).',
    inputSchema: z.object({ stage: z.string().optional().describe('Filter by stage id') }),
    annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
  },
  async ({ stage }) => {
    const rows = framework.outputs(stage);
    const text = rows
      .map((r) => `--- ${r.stage} (iteration ${r.iteration}, saved ${r.saved_at}) ---\n${r.output}`)
      .join('\n\n');
    return { content: [{ type: 'text', text: text || '(no outputs saved yet)' }] };
  }
);

// --- Bootstrap -------------------------------------------------------------------

const transport = new StdioServerTransport();
await server.connect(transport);
