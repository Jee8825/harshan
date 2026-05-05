import "dotenv/config";
import cors from "cors";
import express from "express";
import morgan from "morgan";
import { connectDb } from "./config/db.js";
import { errorHandler, notFound } from "./middleware/error.js";
import { adminRouter } from "./routes/admin.js";
import { authRouter } from "./routes/auth.js";
import { donationsRouter } from "./routes/donations.js";
import { requestsRouter } from "./routes/requests.js";
import { ensureLocalAdmin } from "./utils/bootstrap.js";

const app = express();
const port = process.env.PORT || 5050;
const clientOrigins = (process.env.CLIENT_ORIGIN || "http://127.0.0.1:5173,http://localhost:5173").split(",");

app.use(
  cors({
    origin(origin, callback) {
      if (!origin || clientOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(new Error("Not allowed by CORS."));
    },
    credentials: true
  })
);
app.use(express.json({ limit: "1mb" }));
app.use(morgan("dev"));

app.get("/api/health", (_req, res) => {
  res.json({ status: "ok", service: "Food Rescue Network API" });
});

app.use("/api/auth", authRouter);
app.use("/api/donations", donationsRouter);
app.use("/api/requests", requestsRouter);
app.use("/api/admin", adminRouter);

app.use(notFound);
app.use(errorHandler);

await connectDb();
await ensureLocalAdmin();

app.listen(port, () => {
  console.log(`API running on http://127.0.0.1:${port}/api`);
});
