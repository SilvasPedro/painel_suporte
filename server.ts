import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import insightsHandler from "./api/insights.js";

import chatHandler from "./api/chat.js";
import formatMarkdownHandler from "./api/format-markdown.js";
import notifyDmHandler from "./api/notify-dm.js";
import attachmentHandler from "./api/attachment.js";

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Middleware para JSON
  app.use(express.json({ limit: '2mb' }));
  app.use(express.urlencoded({ limit: '2mb', extended: true }));

  // API routes FIRST
  app.post("/api/insights", (req, res) => {
    insightsHandler(req, res);
  });

  app.post("/api/chat", (req, res) => {
    chatHandler(req, res);
  });

  // Formatar texto em Markdown com o Claude Haiku (qualquer pessoa logada)
  app.post("/api/format-markdown", (req, res) => {
    formatMarkdownHandler(req, res);
  });

  // Anexos dos chamados no Supabase Storage (envio assinado e remoção)
  app.post("/api/attachment", (req, res) => {
    attachmentHandler(req, res);
  });

  // Avisos por DM no Discord (precisa de DISCORD_BOT_TOKEN no ambiente)
  app.get("/api/notify-dm", (req, res) => {
    notifyDmHandler(req, res);
  });

  app.post("/api/notify-dm", (req, res) => {
    notifyDmHandler(req, res);
  });

  app.get("/api/health", (req, res) => {
    res.json({ status: "ok" });
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*all", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
