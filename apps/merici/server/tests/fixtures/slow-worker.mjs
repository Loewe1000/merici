// Testhilfe für server/tests/workshop-testrunner-reports.test.ts: Kindprozess, der nach template.delay Millisekunden einen leeren Bericht liefert
process.on("message", (job) => {
  const ms = Number(job.template?.delay ?? 0);
  setTimeout(() => process.send({ report: { ok: true, issues: [], variety: [], samples: [] } }), ms);
});
process.send({ ready: true });
