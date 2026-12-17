---
name: agent-progress
description: Track progress for multi-step tasks with a live checklist. Use when planning and executing several steps, including implementation and testing. Skip simple questions and trivial edits.
---

Use the Agent Progress MCP tools (server key `agent_progress` or `progress` in Antigravity, possibly prefixed by the host) for a single execution per task. If the task is already tracked, continue that execution. Call create_execution before work with a flat list of concise main tasks and stable IDs. Give the card a concise title summarizing the goal, for example “I’ll verify the checkout flow before release.” Include verification. Save the returned id as executionId.

Give each write a unique requestId. Reuse it only for identical retries. Update each task immediately with update_task or batch simultaneous transitions with update_tasks. Keep one task running unless work actually overlaps. Use add_task for discovered work. Record failures, retries and blockers honestly. Never invent progress. Verify outcomes before marking completed.

Use get_execution on resume. Call finish_execution when finished. Do not duplicate the checklist in chat when the widget is visible. Use a short text checklist if the tools are unavailable.
