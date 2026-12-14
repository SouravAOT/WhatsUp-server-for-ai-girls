const fs = require("node:fs");
const path = require("node:path");

const dataDir = process.env.DATA_DIR || path.join(__dirname, "..", "data");
const queueFile = path.join(dataDir, "scheduled-jobs.json");

function ensureStorage() {
  fs.mkdirSync(dataDir, { recursive: true });
  if (!fs.existsSync(queueFile)) fs.writeFileSync(queueFile, "[]", "utf8");
}
function readJobs() {
  ensureStorage();
  try { return JSON.parse(fs.readFileSync(queueFile, "utf8")); }
  catch { return []; }
}
function writeJobs(jobs) {
  ensureStorage();
  const temp = `${queueFile}.tmp`;
  fs.writeFileSync(temp, JSON.stringify(jobs, null, 2), "utf8");
  fs.renameSync(temp, queueFile);
}
module.exports = { ensureStorage, readJobs, writeJobs };
