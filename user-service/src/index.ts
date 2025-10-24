// ============================================================================
// USER SERVICE ENTRY POINT
// ============================================================================

import App from "./app";

const app = new App();
app.start().catch((error) => {
  console.error("Failed to start user service:", error);
  process.exit(1);
});
