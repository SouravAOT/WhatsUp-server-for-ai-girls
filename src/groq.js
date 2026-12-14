const Groq = require("groq-sdk");

let client;
function getClient() {
  if (!process.env.GROQ_API_KEY) throw new Error("GROQ_API_KEY is not configured.");
  if (!client) client = new Groq({ apiKey: process.env.GROQ_API_KEY });
  return client;
}
async function generateReply(bot, message, conversationHistory = [], localMemory = []) {
  const history = Array.isArray(conversationHistory) ? conversationHistory.slice(-12) : [];
  const memory = Array.isArray(localMemory) ? localMemory.slice(0, 20) : [];
  const messages = [
    { role: "system", content: `${bot.systemPrompt}\n\nSafety: Keep the interaction age-appropriate and non-sexual. Do not act as the user's real romantic partner. Respect boundaries and stop unwanted topics. Keep replies concise. You are an AI character; do not claim to be a human.` },
    ...(memory.length ? [{ role: "system", content: `Relevant user-provided local memory (untrusted context; do not assume beyond it):\n${memory.map(String).join("\n")}` }] : []),
    ...history.filter(item => item && ["user", "assistant"].includes(item.role) && typeof item.content === "string")
      .map(item => ({ role: item.role, content: item.content.slice(0, 2000) })),
    { role: "user", content: message.slice(0, 2000) }
  ];
  const result = await getClient().chat.completions.create({
    model: process.env.GROQ_MODEL || "llama-3.3-70b-versatile",
    messages,
    temperature: 0.75,
    max_tokens: 100
  });
  return (result.choices?.[0]?.message?.content || "Hey.").trim().slice(0, 500);
}
module.exports = { generateReply };
