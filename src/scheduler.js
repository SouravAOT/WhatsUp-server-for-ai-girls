const crypto = require("node:crypto");
const { readJobs, writeJobs } = require("./storage");

function randomInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}
function chooseDelay(bot, { isFirstMessage, rapportLevel = 0, longGap = false }) {
  const timing = bot.timing;
  if (bot.id === "sanzana") {
    return isFirstMessage ? randomInt(timing.firstMinSeconds, timing.firstMaxSeconds)
      : randomInt(timing.followupMinSeconds, timing.followupMaxSeconds);
  }
  if (bot.id === "payel" && (isFirstMessage || longGap)) {
    return randomInt(timing.returnMinSeconds, timing.returnMaxSeconds);
  }
  if (bot.id === "cutie-megha" && rapportLevel >= timing.closeRapportThreshold) {
    return randomInt(timing.closeMinSeconds, timing.closeMaxSeconds);
  }
  return randomInt(timing.normalMinSeconds, timing.normalMaxSeconds);
}
function createJob({ userId, botId, reply, delaySeconds }) {
  const jobs = readJobs();
  const now = Date.now();
  const job = {
    id: crypto.randomUUID(), userId, botId, reply,
    createdAt: new Date(now).toISOString(),
    scheduledFor: new Date(now + delaySeconds * 1000).toISOString(),
    status: "pending"
  };
  jobs.push(job);
  writeJobs(jobs);
  return job;
}
function findJob(jobId) {
  return readJobs().find(job => job.id === jobId) || null;
}
function listJobs(userId) {
  return readJobs().filter(job => job.userId === userId);
}
function acknowledgeJob(jobId, userId) {
  const jobs = readJobs();
  const job = jobs.find(item => item.id === jobId && item.userId === userId);
  if (!job) return null;
  job.status = "delivered";
  job.deliveredAt = new Date().toISOString();
  writeJobs(jobs);
  return job;
}
module.exports = { chooseDelay, createJob, findJob, listJobs, acknowledgeJob };
