const express = require("express");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3000;
const BOT_TOKEN = process.env.BOT_TOKEN;

app.use(express.json({ limit: "20kb" }));

app.get("/style.css", (_req, res) => {
  res.sendFile(path.join(__dirname, "style.css"));
});

app.get("/script.js", (_req, res) => {
  res.sendFile(path.join(__dirname, "script.js"));
});

let ownerChatId = null;
let offset = 0;
let polling = false;
let submitted = false;

async function telegram(method, body) {
  const response = await fetch(`https://api.telegram.org/bot${BOT_TOKEN}/${method}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body)
  });
  const data = await response.json();
  if (!data.ok) throw new Error(data.description || "Telegram API error");
  return data.result;
}

async function pollTelegram() {
  if (!BOT_TOKEN || polling) return;
  polling = true;

  while (true) {
    try {
      const updates = await telegram("getUpdates", {
        offset,
        timeout: 25,
        allowed_updates: ["message"]
      });

      for (const update of updates) {
        offset = update.update_id + 1;
        const message = update.message;
        if (!message || !message.chat || !message.text) continue;

        if (message.text.trim().startsWith("/start")) {
          ownerChatId = message.chat.id;
          await telegram("sendMessage", {
            chat_id: ownerChatId,
            text: "🎄 Бот новогоднего сюрприза подключён! Когда Леся закончит квиз, её ответы придут сюда."
          });
        }
      }
    } catch (error) {
      console.error("Telegram polling error:", error.message);
      await new Promise(resolve => setTimeout(resolve, 4000));
    }
  }
}

app.get("/api/status", (_req, res) => {
  res.json({ botConfigured: Boolean(BOT_TOKEN), ownerConnected: Boolean(ownerChatId) });
});

app.post("/api/submit", async (req, res) => {
  if (!BOT_TOKEN) {
    return res.status(503).json({ error: "Бот ещё не подключён на сервере." });
  }
  if (!ownerChatId) {
    return res.status(503).json({ error: "Сначала владелец сайта должен нажать Start у Telegram-бота." });
  }
  if (submitted) {
    return res.status(409).json({ error: "Этот сюрприз уже был отправлен." });
  }

  const answers = req.body && req.body.answers;
  if (!answers || typeof answers !== "object") {
    return res.status(400).json({ error: "Ответы не найдены." });
  }

  const labels = {
    freeDay: "Идеальный свободный день",
    mood: "Чего сейчас хочется",
    date: "Выбор свидания",
    extra: "Дополнение"
  };
  const lines = Object.entries(labels)
    .filter(([key]) => typeof answers[key] === "string" && answers[key].trim())
    .map(([key, label]) => `${label}: ${answers[key].trim().slice(0, 250)}`);

  const message = [
    "🎁 ЛЕСЯ ПРОШЛА НОВОГОДНИЙ КВИЗ!",
    "",
    ...lines,
    "",
    "✨ Теперь можно придумать приятный вечер в Баку."
  ].join("\n");

  try {
    await telegram("sendMessage", { chat_id: ownerChatId, text: message });
    submitted = true;
    res.json({ ok: true });
  } catch (error) {
    console.error("Send error:", error.message);
    res.status(502).json({ error: "Не получилось отправить ответ в Telegram. Попробуйте позже." });
  }
});

app.get("*", (_req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

app.listen(PORT, () => {
  console.log(`Сайт запущен на порту ${PORT}`);
  pollTelegram();
});
