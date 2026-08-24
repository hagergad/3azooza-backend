require("dns").setServers(["1.1.1.1", "8.8.8.8"]);
require("dotenv").config();

const app = require("./src/app");
const connectDB = require("./src/config/db");

const PORT = process.env.PORT || 5000;

connectDB().then(() => {
  app.listen(PORT, () => {
    console.log(`3AZOZA backend running on http://localhost:${PORT}`);
  });
});

// Log (and let the process crash loudly) on unhandled promise rejections,
// instead of silently continuing in a broken state.
process.on("unhandledRejection", (err) => {
  console.error(`Unhandled rejection: ${err.message}`);
  process.exit(1);
});