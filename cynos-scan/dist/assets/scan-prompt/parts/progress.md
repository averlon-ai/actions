Write each `CODEX_SECURITY_SCAN_PROGRESS {...}` line on a line of its own in your response's text,
never with `text(...)` inside an `exec`: the host shows the scan's progress from your messages, and
an `exec` result is not one of them. Keep `filesTotal` the same in every line.

A progress line is a response's text, and a response that makes no tool call ends your turn and
the scan ("Finishing" below). So put every progress line in a response that also makes a tool call
(`spawn_agent`, `wait_agent` or `exec`), never in a response of its own.
