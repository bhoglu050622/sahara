import http from "node:http";
import type { AddressInfo } from "node:net";

/** In-memory stand-in for the Upstash REST API (just the commands Sahara uses). */
export async function startMockUpstash() {
  const hashes = new Map<string, Map<string, string>>();
  const strings = new Map<string, string>();
  const run = (cmd: string[]): unknown => {
    const [op, k, ...rest] = cmd;
    const name = op.toUpperCase();
    if (name === "HGETALL") return [...(hashes.get(k) ?? new Map()).entries()].flat();
    if (name === "HSET") {
      const h = hashes.get(k) ?? new Map<string, string>();
      hashes.set(k, h);
      let added = 0;
      for (let i = 0; i < rest.length; i += 2) {
        if (!h.has(rest[i])) added++;
        h.set(rest[i], rest[i + 1]);
      }
      return added;
    }
    if (name === "HDEL") {
      const h = hashes.get(k);
      let n = 0;
      for (const f of rest) if (h?.delete(f)) n++;
      return n;
    }
    if (name === "GET") return strings.has(k) ? strings.get(k)! : null;
    if (name === "SET") {
      const nx = rest.slice(1).some((x) => String(x).toUpperCase() === "NX");
      if (nx && strings.has(k)) return null;
      strings.set(k, rest[0]);
      return "OK";
    }
    if (name === "DEL") return Number(hashes.delete(k) || strings.delete(k));
    throw new Error(`mock upstash: unsupported ${name}`);
  };
  const server = http.createServer((req, res) => {
    let body = "";
    req.on("data", (c) => (body += c));
    req.on("end", () => {
      try {
        const parsed = JSON.parse(body || "[]");
        const out = req.url?.startsWith("/pipeline") || req.url?.startsWith("/multi-exec")
          ? (parsed as string[][]).map((c) => ({ result: run(c.map(String)) }))
          : { result: run((parsed as unknown[]).map(String)) };
        res.writeHead(200, { "Content-Type": "application/json" });
        res.end(JSON.stringify(out));
      } catch (e) {
        res.writeHead(400, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ error: (e as Error).message }));
      }
    });
  });
  await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
  const { port } = server.address() as AddressInfo;
  return {
    url: `http://127.0.0.1:${port}`,
    hashes,
    strings,
    close: () => new Promise<void>((r) => server.close(() => r())),
  };
}
