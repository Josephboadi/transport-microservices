// ============================================================================
// TRIP SERVICE
// ============================================================================

import dotenv from "dotenv";
import cron from "node-cron";

dotenv.config();

import { Database } from "@josephboadi/transport-shared";
import app from "./app";

// Scheduled tasks for trip management
function setupScheduledTasks() {
  // Auto-complete trips that are past their scheduled time
  cron.schedule("*/5 * * * *", async () => {
    try {
      const { Database } = require("@josephboadi/transport-shared");
      const prisma = Database.getInstance();

      const now = new Date();
      const yesterday = new Date(now.getTime() - 24 * 60 * 60 * 1000);

      // Find trips that should be auto-completed
      const tripsToComplete = await prisma.trip.findMany({
        where: {
          status: "IN_PROGRESS",
          scheduledDate: {
            lt: yesterday,
          },
        },
      });

      for (const trip of tripsToComplete) {
        await prisma.trip.update({
          where: { id: trip.id },
          data: {
            status: "COMPLETED",
            completedAt: now,
          },
        });

        console.log(`Auto-completed trip: ${trip.tripCode}`);
      }
    } catch (error) {
      console.error("Error in auto-complete task:", error);
    }
  });
}

// Start server
async function start() {
  try {
    Database.getInstance();
    setupScheduledTasks();

    app.listen(process.env.PORT, () => {
      console.log(`🚀 Trip Service running on port ${process.env.PORT}`);
      console.log(`📊 Environment: ${process.env.NODE_ENV}`);
      console.log(
        `🔗 Health check: http://localhost:${process.env.PORT}/health`
      );
      console.log(`⏰ Scheduled tasks enabled`);
    });
  } catch (error) {
    console.error("Failed to start server:", error);
    process.exit(1);
  }
}

start();
