const fs = require("node:fs");
const path = require("node:path");

const BOT_DIR = path.join(__dirname, "..", "bots");

function loadBots() {
  return fs.readdirSync(BOT_DIR, { withFileTypes: true })
    .filter(entry => entry.isDirectory())
    .map(entry => {
      const file = path.join(BOT_DIR, entry.name, "personality.json");
      return JSON.parse(fs.readFileSync(file, "utf8"));
    });
}
const bots = loadBots();
const botMap = new Map(bots.map(bot => [bot.id, bot]));

function publicBot(bot) {
  const { systemPrompt, ...safe } = bot;
  return safe;
}
module.exports = { bots, botMap, publicBot };
