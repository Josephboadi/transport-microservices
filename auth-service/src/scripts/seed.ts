// ============================================================================
// SEED SCRIPT FOR AUTH SERVICE
// Creates a super-admin user for initial system setup
// ============================================================================

import { Database, Utils } from "@josephboadi/transport-shared";

async function seedSuperAdmin() {
  console.log("🌱 Starting to seed super-admin user...");

  const prisma = Database.getInstance();

  try {
    // Super admin user details
    const superAdminData = {
      email: "admin@transportapp.com",
      firstName: "Super",
      lastName: "Admin",
      userType: "SYSTEM" as const,
      status: "ACTIVE" as const,
      emailVerified: true,
      phoneVerified: true,
    };

    const password = "Admin123!"; // This will be hashed

    // Hash the password
    const passwordHash = await Utils.hashPassword(password);

    // Check if super admin already exists
    const existingUser = await prisma.user.findUnique({
      where: { email: superAdminData.email },
    });

    if (existingUser) {
      console.log("✅ Super admin user already exists, skipping creation");
      return;
    }

    // Create the super admin user
    const superAdminUser = await prisma.user.create({
      data: {
        ...superAdminData,
        passwordHash,
      },
    });

    console.log("✅ Super admin user created successfully");

    // Find the super_admin role (should exist from permission-service seed)
    const superAdminRole = await prisma.role.findUnique({
      where: { name: "super_admin" },
    });

    if (!superAdminRole) {
      console.log(
        "⚠️  Super admin role not found. Please run permission-service seed first."
      );
      return;
    }

    // Assign super_admin role to the user
    await prisma.userRole.create({
      data: {
        userId: superAdminUser.id,
        roleId: superAdminRole.id,
        assignedBy: superAdminUser.id, // Self-assigned
      },
    });

    console.log("✅ Super admin role assigned successfully");

    // Print summary
    console.log("\n📊 Super Admin User Created:");
    console.log(`Email: ${superAdminData.email}`);
    console.log(`Password: ${password}`);
    console.log(`Name: ${superAdminData.firstName} ${superAdminData.lastName}`);
    console.log(`User ID: ${superAdminUser.id}`);
    console.log(`Role: ${superAdminRole.displayName}`);

    console.log(
      "\n⚠️  IMPORTANT: Change the default password after first login!"
    );
    console.log(
      "🔐 Use this account to create additional admin users and manage the system."
    );
  } catch (error) {
    console.error("❌ Error seeding super-admin user:", error);
    throw error;
  }
}

// Run the seed script
if (require.main === module) {
  seedSuperAdmin()
    .then(() => {
      console.log("✨ Super-admin seeding completed successfully");
      process.exit(0);
    })
    .catch((error) => {
      console.error("💥 Super-admin seeding failed:", error);
      process.exit(1);
    });
}

export { seedSuperAdmin };
