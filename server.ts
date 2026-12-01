import "dotenv/config";
import express from "express";
import http from "http";
import path from "path";
import { createServer as createViteServer } from "vite";
import cors from "cors";
import { initialize, verify, webhook } from "./server/paystack";
import { sendEmailRoute } from "./server/sendEmailRoute";
import { welcome } from "./server/welcome";
import { health } from "./server/health";
import { cancelBookingRoute } from "./server/bookings";
import { authSignup, authResend, authForgot } from "./server/authEmail";

async function startServer() {
  const app = express();
  const httpServer = http.createServer(app);
  const PORT = Number(process.env.PORT) || 3000;

  app.use(cors());
  // API routes (same handlers are exposed as Vercel functions under /api)
  app.post("/api/paystack/webhook", express.raw({ type: "*/*" }), webhook);
  app.use(express.json());
  app.post("/api/paystack/initialize", initialize);
  app.get("/api/paystack/verify", verify);
  app.post("/api/send-email", sendEmailRoute);
  app.post("/api/welcome", welcome);
  app.get("/api/health", health);
  app.post("/api/bookings/cancel", cancelBookingRoute);
  app.post("/api/auth/signup", authSignup);
  app.post("/api/auth/resend", authResend);
  app.post("/api/auth/forgot", authForgot);

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const isHmrDisabled = process.env.DISABLE_HMR === "true";
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        ...(isHmrDisabled ? { hmr: false, ws: false } : { hmr: { server: httpServer } }),
      },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    // Production: serve static files. Express 4 compat.
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  httpServer.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
