// ============================================================================
// AUTH SERVICE ENTRY POINT
// ============================================================================

import App from "./app";

// Start the application
const app = new App();
app.start().catch((error) => {
  console.error("Failed to start auth service:", error);
  process.exit(1);
});
