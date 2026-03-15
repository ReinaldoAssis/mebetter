function validateResult(payload, fallbackChartType, fallbackTitle, limits) {
  if (!payload || typeof payload !== "object") {
    throw new Error("Resultado inválido: esperado objeto");
  }

  const chartType = payload.chartType || fallbackChartType;
  const titleRaw = payload.title || fallbackTitle;
  const title = String(titleRaw).slice(0, limits.maxTitleLength);
  const series = Array.isArray(payload.series) ? payload.series : null;

  if (!series) {
    throw new Error("Resultado inválido: 'series' deve ser um array");
  }

  if (series.length > limits.maxSeries) {
    throw new Error(`Resultado inválido: máximo de ${limits.maxSeries} séries`);
  }

  const safeSeries = series.map((s, index) => {
    const points = (Array.isArray(s.points) ? s.points : []).slice(0, limits.maxPointsPerSeries);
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
    const { code, records, params, chartType, title, limits } = event.data || {};

    if (typeof code !== "string" || !code.trim()) {
      throw new Error("Código JS não informado");
    }

    if (!Array.isArray(records)) {
      throw new Error("Registros inválidos para análise");
    }

    const safeLimits = {
      maxSeries: Number(limits?.maxSeries ?? 50),
      maxPointsPerSeries: Number(limits?.maxPointsPerSeries ?? 1000),
      maxTitleLength: Number(limits?.maxTitleLength ?? 200),
    };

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
      '"use strict"; const window=undefined, document=undefined, fetch=undefined, XMLHttpRequest=undefined, WebSocket=undefined, importScripts=undefined, self=undefined, globalThis=undefined, Function=undefined, eval=undefined, constructor=undefined, __proto__=undefined, prototype=undefined, navigator=undefined, localStorage=undefined, sessionStorage=undefined, indexedDB=undefined;\n' +
        code
    );

    const result = userFn(records, helpers, params || {});
    const valid = validateResult(result, chartType, title, safeLimits);

    self.postMessage({ ok: true, result: valid });
  } catch (error) {
    self.postMessage({
      ok: false,
      error: error instanceof Error ? error.message : "Erro ao executar função custom",
    });
  }
};
