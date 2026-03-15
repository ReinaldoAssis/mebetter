function validateResult(payload, fallbackChartType, fallbackTitle) {
  if (!payload || typeof payload !== "object") {
    throw new Error("Resultado inválido: esperado objeto");
  }

  const chartType = payload.chartType || fallbackChartType;
  const title = payload.title || fallbackTitle;
  const series = Array.isArray(payload.series) ? payload.series : null;

  if (!series) {
    throw new Error("Resultado inválido: 'series' deve ser um array");
  }

  const safeSeries = series.map((s, index) => {
    const points = Array.isArray(s.points) ? s.points : [];
    return {
      name: typeof s.name === "string" && s.name.trim() ? s.name : `Serie ${index + 1}`,
      points: points
        .map((p) => ({
          x: String(p?.x ?? ""),
          y: Number(p?.y ?? 0),
        }))
        .filter((p) => Number.isFinite(p.y)),
    };
  });

  return {
    chartType,
    title,
    series: safeSeries,
  };
}

self.onmessage = (event) => {
  try {
    const { code, records, params, chartType, title } = event.data || {};

    if (typeof code !== "string" || !code.trim()) {
      throw new Error("Código JS não informado");
    }

    if (!Array.isArray(records)) {
      throw new Error("Registros inválidos para análise");
    }

    const helpers = {
      groupByDay(items) {
        const map = new Map();
        for (const item of items) {
          const key = new Date(item.logged_at).toISOString().slice(0, 10);
          const list = map.get(key) || [];
          list.push(item);
          map.set(key, list);
        }
        return map;
      },
      parseHour(value) {
        if (!value || typeof value !== "string" || !value.includes(":")) return NaN;
        const [h, m] = value.split(":").map((n) => Number(n));
        if (!Number.isFinite(h) || !Number.isFinite(m)) return NaN;
        return h + m / 60;
      },
      diffHours(start, end) {
        if (!Number.isFinite(start) || !Number.isFinite(end)) return NaN;
        let result = end - start;
        if (result < 0) result += 24;
        return result;
      },
    };

    // Basic sandboxing for MVP.
    const userFn = new Function(
      "records",
      "helpers",
      "params",
      '"use strict"; const window=undefined, document=undefined, fetch=undefined, XMLHttpRequest=undefined, WebSocket=undefined, importScripts=undefined, self=undefined, globalThis=undefined;\n' +
        code
    );

    const result = userFn(records, helpers, params || {});
    const valid = validateResult(result, chartType, title);

    self.postMessage({ ok: true, result: valid });
  } catch (error) {
    self.postMessage({
      ok: false,
      error: error instanceof Error ? error.message : "Erro ao executar função custom",
    });
  }
};
