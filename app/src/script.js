export function parseScript(text) {
  const rawLines = text.split('\n');
  const lines = [];
  const wordCounts = {};
  const roleSet = new Set();
  const errors = [];

  rawLines.forEach((raw, idx) => {
    const lineNumber = idx + 1;
    if (!raw.trim()) return;

    const trimmed = raw.trim();
    if (trimmed.startsWith('[') && trimmed.endsWith(']')) {
      lines.push({
        type: 'direction',
        text: trimmed,
        raw: trimmed,
        index: idx,
      });
      return;
    }

    const colon = trimmed.indexOf(':');
    if (colon === -1) {
      lines.push({
        type: 'line',
        raw: trimmed,
        valid: false,
        error: `Line ${lineNumber} is missing a colon.`,
        index: idx,
      });
      errors.push({ line: lineNumber, raw: trimmed });
      return;
    }

    const role = trimmed.slice(0, colon).trim().toUpperCase();
    const lineText = trimmed.slice(colon + 1).trim();

    if (!role || role.length > 24) {
      lines.push({
        type: 'line',
        raw: trimmed,
        valid: false,
        error: `Line ${lineNumber} needs a role name of 1–24 characters.`,
        index: idx,
      });
      errors.push({ line: lineNumber, raw: trimmed });
      return;
    }

    if (!lineText) {
      lines.push({
        type: 'line',
        raw: trimmed,
        valid: false,
        error: `Line ${lineNumber} has no dialogue.`,
        index: idx,
      });
      errors.push({ line: lineNumber, raw: trimmed });
      return;
    }

    const wordCount = lineText.split(/\s+/).filter(Boolean).length;
    lines.push({
      type: 'line',
      role,
      text: lineText,
      raw: trimmed,
      valid: true,
      index: idx,
    });
    roleSet.add(role);
    wordCounts[role] = (wordCounts[role] || 0) + wordCount;
  });

  const roles = Array.from(roleSet);

  return { lines, roles, wordCounts, errors };
}
