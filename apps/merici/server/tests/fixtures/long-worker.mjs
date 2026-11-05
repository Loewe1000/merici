// Testhilfe für server/tests/workshop-hardening.test.ts: Kindprozess, der einen maßlosen Bericht liefert (lange Meldungen, sehr viele Meldungen)
process.on("message", () => {
  const issues = Array.from({ length: 500 }, (_, i) => ({ level: i % 2 ? "error" : "warning", where: "w".repeat(1000), message: "x".repeat(10_000) }));
  process.send({ report: { ok: false, issues, variety: [], samples: [] } });
});
process.send({ ready: true });
