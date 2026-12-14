const express = require("express");
const helmet = require("helmet");
const morgan = require("morgan");
const { requireAppToken } = require("./auth");
const { botMap, bots, publicBot } = require("./bots");
const { generateReply } = require("./groq");
const { chooseDelay, createJob, findJob, listJobs, acknowledgeJob } = require("./scheduler");
const { ensureStorage } = require("./storage");

ensureStorage();
const app = express();
app.use(helmet());
app.use(express.json({ limit: "64kb" }));
app.use(morgan("combined"));

app.get("/health", (_req, res) => res.json({ ok: true, service: "whatsup-ai-backend" }));
app.use("/v1", requireAppToken);

app.get("/v1/bots", (_req, res) => res.json({ bots: bots.map(publicBot) }));

app.post("/v1/chat", async (req, res) => {
  try {
    const { userId, botId, message, conversationHistory = [], localMemory = [], isFirstMessage = false, rapportLevel = 0, longGap = false } = req.body || {};
    if (typeof userId !== "string" || !userId.trim() || userId.length > 128)
      return res.status(400).json({ error: "A valid userId is required." });
    if (typeof message !== "string" || !message.trim() || message.length > 2000)
      return res.status(400).json({ error: "Message must contain 1–2000 characters." });
    const bot = botMap.get(botId);
    if (!bot) return res.status(404).json({ error: "Bot not found." });
    const safeRapport = Math.max(0, Math.min(100, Number(rapportLevel) || 0));
    const reply = await generateReply(bot, message.trim(), conversationHistory, localMemory);
    const delaySeconds = chooseDelay(bot, { isFirstMessage: Boolean(isFirstMessage), rapportLevel: safeRapport, longGap: Boolean(longGap) });
    const job = createJob({ userId: userId.trim(), botId, reply, delaySeconds });
    res.status(202).json({
      jobId: job.id,
      status: "scheduled",
      scheduledFor: job.scheduledFor,
      delaySeconds,
      note: "The reply is queued. The app should fetch it when due; closed-app push delivery requires FCM integration."
    });
  } catch (error) {
    console.error("chat_error", error.message);
    res.status(500).json({ error: "Could not generate or schedule a reply." });
  }
});

app.get("/v1/jobs/:jobId", (req, res) => {
  const job = findJob(req.params.jobId);
  if (!job || job.userId !== req.query.userId) return res.status(404).json({ error: "Job not found." });
  if (job.status === "pending" && Date.now() >= Date.parse(job.scheduledFor)) {
    return res.json({ jobId: job.id, status: "ready", reply: job.reply, botId: job.botId });
  }
  return res.json({ jobId: job.id, status: job.status, scheduledFor: job.scheduledFor });
});

app.get("/v1/jobs", (req, res) => {
  const userId = req.query.userId;
  if (typeof userId !== "string" || !userId) return res.status(400).json({ error: "userId is required." });
  const items = listJobs(userId).map(job => ({
    jobId: job.id, botId: job.botId, status: job.status, scheduledFor: job.scheduledFor
  }));
  res.json({ jobs: items });
});

app.post("/v1/jobs/:jobId/ack", (req, res) => {
  const { userId } = req.body || {};
  if (typeof userId !== "string" || !userId) return res.status(400).json({ error: "userId is required." });
  const job = acknowledgeJob(req.params.jobId, userId);
  if (!job) return res.status(404).json({ error: "Job not found." });
  res.json({ ok: true, status: job.status });
});

app.use((err, _req, res, _next) => {
  console.error("unhandled_error", err);
  res.status(500).json({ error: "Internal server error." });
});

const port = Number(process.env.PORT || 3000);
app.listen(port, () => console.log(`WhatsUp AI backend listening on ${port}`));
