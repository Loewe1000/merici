// Testhilfe für server/tests/workshop-testrunner-reports.test.ts: Kindprozess, der absichtlich den Speicher füllt (V8 bricht mit FATAL ab)
process.send({ ready: true });
process.on("message", () => { const keep = []; for (;;) keep.push(new Array(5e6).fill(1.5)); });
