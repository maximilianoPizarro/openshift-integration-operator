/** Minimal YAML dumper for plain JSON-compatible values (Spec/Status tabs). */
export function toYaml(value: unknown, indent = 0): string {
  const pad = '  '.repeat(indent);
  if (value === null || value === undefined) {
    return 'null';
  }
  if (typeof value === 'string') {
    if (value.includes('\n') || /[:#{}[\],&*?|<>=!%@`]/.test(value) || value.trim() !== value) {
      const escaped = value.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
      if (value.includes('\n')) {
        const lines = value.split('\n');
        return `|\n${lines.map(l => `${'  '.repeat(indent + 1)}${l}`).join('\n')}`;
      }
      return `"${escaped}"`;
    }
    return value === '' ? '""' : value;
  }
  if (typeof value === 'number' || typeof value === 'boolean') {
    return String(value);
  }
  if (Array.isArray(value)) {
    if (value.length === 0) return '[]';
    return value
      .map(item => {
        if (item !== null && typeof item === 'object' && !Array.isArray(item)) {
          const nested = toYaml(item, indent + 1);
          const lines = nested.split('\n');
          return `${pad}- ${lines[0]}\n${lines.slice(1).join('\n')}`.trimEnd();
        }
        return `${pad}- ${toYaml(item, indent + 1)}`;
      })
      .join('\n');
  }
  if (typeof value === 'object') {
    const entries = Object.entries(value as Record<string, unknown>);
    if (entries.length === 0) return '{}';
    return entries
      .map(([k, v]) => {
        if (v !== null && typeof v === 'object') {
          const nested = toYaml(v, indent + 1);
          if (nested === '{}' || nested === '[]') {
            return `${pad}${k}: ${nested}`;
          }
          return `${pad}${k}:\n${nested}`;
        }
        return `${pad}${k}: ${toYaml(v, indent + 1)}`;
      })
      .join('\n');
  }
  return String(value);
}
