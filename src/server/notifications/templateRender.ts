export function renderTemplate(template: string, payload: Record<string, unknown>) {
  return template.replace(/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g, (_m, key: string) => {
    const v = payload[key];
    if (v === undefined || v === null) return "";
    return String(v);
  });
}

