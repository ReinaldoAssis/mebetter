const MAX_JS_LENGTH = 8000;
const MAX_JS_LINES = 140;
const FORBIDDEN_TOKENS = [
  "constructor",
  "__proto__",
  "prototype",
  "Function(",
  "Function ",
  "eval(",
  "import(",
  "XMLHttpRequest",
  "WebSocket",
  "fetch(",
  "postMessage(",
  "navigator",
  "localStorage",
  "sessionStorage",
  "indexedDB",
];

export function validateCustomJsCode(code: string): string | null {
  const trimmed = code.trim();
  if (!trimmed) return "Função JS vazia.";
  if (trimmed.length > MAX_JS_LENGTH) return `Função JS muito grande (máx ${MAX_JS_LENGTH} caracteres).`;

  const lines = trimmed.split(/\r?\n/);
  if (lines.length > MAX_JS_LINES) {
    return `Função JS muito longa (máx ${MAX_JS_LINES} linhas).`;
  }

  const lower = trimmed.toLowerCase();
  const forbidden = FORBIDDEN_TOKENS.find((token) => lower.includes(token.toLowerCase()));
  if (forbidden) {
    return `Uso de token não permitido na função JS: ${forbidden}`;
  }

  return null;
}

export const ANALYTICS_WORKER_LIMITS = {
  maxSeries: 50,
  maxPointsPerSeries: 1000,
  maxTitleLength: 200,
  timeoutMs: 500,
};
