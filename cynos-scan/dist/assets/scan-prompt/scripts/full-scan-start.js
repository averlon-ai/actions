// @exec: {"yield_time_ms": 60000, "max_output_tokens": 90000}
const sh = (cmd, max = 60000) =>
  tools.exec_command({ cmd, yield_time_ms: 60000, max_output_tokens: max });
const [refs, policy, kb] = await Promise.all([
  // scan-results.md is the SDK handoff the message that started this scan names for checkpoints.
  sh(
    `cd "$CODEX_SECURITY_PLUGIN_ROOT" && for f in references/scan-runtime.md references/finding-detail-fields.md skills/security-scan/references/scan-results.md; do echo "=== $f ==="; cat "$f"; done`
  ),
  // The repository root's inherited SECURITY.md, as that message asks: empty when it has none.
  sh(
    `"$CODEX_SECURITY_PLUGIN_ROOT/scripts/launch_codex_security_mcp" --helper resolve-security-md --repo "$CODEX_SECURITY_REPOSITORY" --scope . --out -`,
    20000
  ),
  sh(
    `env | grep '^CODEX_SECURITY' | sort; echo "=== KNOWLEDGE BASE ==="; ls -1 "$CODEX_SECURITY_KNOWLEDGE_BASE"; cat "$CODEX_SECURITY_KNOWLEDGE_BASE"/*code-graph*; echo "=== BRIEFS ==="; ls -1 "{{KB_INDEX}}/packets"`
  ),
]);
text(refs.output);
text('=== SECURITY.md POLICY (repository root) ===\n' + (policy.output.trim() || '(none)'));
text(kb.output);
