// ============================================================================
// NOTIFICATION SERVICE - MAIN ENTRY POINT
// ============================================================================

import { Database } from "@josephboadi/transport-shared";
import app from "./app";
import config from "./config";

// Start server
async function start() {
  try {
    // Initialize database connection
    Database.getInstance();

    // Start the server
    app.listen(config.port, () => {
      console.log(`🔔 Notification Service running on port ${config.port}`);
      console.log(`📊 Environment: ${config.nodeEnv}`);
      console.log(`🔗 Health check: http://localhost:${config.port}/health`);
      console.log(`📧 Email Provider: ${config.emailProvider}`);
      console.log(`📱 SMS Provider: ${config.smsProvider}`);
      console.log(`🔔 Push Provider: ${config.pushProvider}`);
    });
  } catch (error) {
    console.error("Failed to start server:", error);
    process.exit(1);
  }
}

// Handle graceful shutdown
process.on("SIGTERM", async () => {
  console.log("SIGTERM received, shutting down gracefully");
  await Database.disconnect();
  process.exit(0);
});

process.on("SIGINT", async () => {
  console.log("SIGINT received, shutting down gracefully");
  await Database.disconnect();
  process.exit(0);
});

// Start the service
start();
