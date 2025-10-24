// ============================================================================
// API GATEWAY ENTRY POINT
// ============================================================================

import App from "./app";

// // Handle graceful shutdown
process.on("SIGTERM", async () => {
  console.log("Received SIGTERM, shutting down gracefully...");
  const app = new App();
  await app.shutdown();
  process.exit(0);
});

process.on("SIGINT", async () => {
  console.log("Received SIGINT, shutting down gracefully...");
  const app = new App();
  await app.shutdown();
  process.exit(0);
});

// Start the application
const app = new App();
app.start().catch((error) => {
  console.error("Failed to start API Gateway:", error);
  process.exit(1);
});
