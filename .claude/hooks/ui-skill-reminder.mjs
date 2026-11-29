// PostToolUse hook: after an Edit/Write to a UI file (.tsx/.jsx under app/ or
// components/), inject a reminder to apply the accessibility + ux skills.
// Reads the tool payload as JSON on stdin; prints a hook JSON result (or nothing).
let data = "";
process.stdin.on("data", (c) => (data += c));
process.stdin.on("end", () => {
  try {
    const j = JSON.parse(data || "{}");
    const f = j?.tool_input?.file_path || j?.tool_response?.filePath || "";
    const isUi = /\.(tsx|jsx)$/.test(f) && /(app|components)/.test(f);
    if (isUi) {
      process.stdout.write(
        JSON.stringify({
          hookSpecificOutput: {
            hookEventName: "PostToolUse",
            additionalContext:
              "UI file changed — apply the `accessibility` (WCAG 2.2 AA) and `ux` skills to this edit: semantic HTML first, full keyboard operability with a visible focus indicator, real <label>s, text/non-text contrast (4.5:1 / 3:1), no meaning by color alone, and Nielsen's heuristics (feedback, loading/empty/error states, consistency, always an exit).",
          },
        }),
      );
    }
  } catch {
    // Malformed input — stay silent so the edit is never blocked.
  }
});
