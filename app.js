const express = require("express");
const syncRoutes = require("./routes/syncRoutes");
const { env } = require("./config/env");

const app = express();
app.use(express.json());

app.get("/health", (_req, res) => {
  res.json({ status: "ok", app: "converge-sync" });
});

app.use("/sync", syncRoutes);

app.listen(env.port, () => {
  console.log(`converge-sync running on port ${env.port}`);
});
