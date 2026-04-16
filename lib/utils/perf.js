export function logPerf(label, start) {
    const ms = Date.now() - start;
    console.log(`[PERF] ${label}: ${ms}ms`);
  }

  export function startPerf() {
    return Date.now();
  }