// ============================================================================
// SEED SCRIPT FOR PERMISSION SERVICE
// Creates default roles and permissions for the transport platform
// ============================================================================

import { Database } from "@josephboadi/transport-shared";

async function seedPermissions() {
  console.log("🌱 Starting to seed permissions...");

  const prisma = Database.getInstance();

  try {
    // Create default permissions
    const permissions = [
      // System permissions
      {
        name: "system.manage",
        displayName: "System Management",
        description: "Full system administration",
        resource: "system",
        action: "manage",
      },

      // User permissions
      {
        name: "users.create",
        displayName: "Create Users",
        description: "Create new user accounts",
        resource: "users",
        action: "create",
      },
      {
        name: "users.read",
        displayName: "View Users",
        description: "View user information",
        resource: "users",
        action: "read",
      },
      {
        name: "users.update",
        displayName: "Update Users",
        description: "Update user information",
        resource: "users",
        action: "update",
      },
      {
        name: "users.delete",
        displayName: "Delete Users",
        description: "Delete user accounts",
        resource: "users",
        action: "delete",
      },

      // Role permissions
      {
        name: "roles.create",
        displayName: "Create Roles",
        description: "Create new roles",
        resource: "roles",
        action: "create",
      },
      {
        name: "roles.read",
        displayName: "View Roles",
        description: "View role information",
        resource: "roles",
        action: "read",
      },
      {
        name: "roles.update",
        displayName: "Update Roles",
        description: "Update role information",
        resource: "roles",
        action: "update",
      },
      {
        name: "roles.delete",
        displayName: "Delete Roles",
        description: "Delete roles",
        resource: "roles",
        action: "delete",
      },
      {
        name: "roles.assign",
        displayName: "Assign Roles",
        description: "Assign roles to users",
        resource: "roles",
        action: "assign",
      },

      // Permission permissions
      {
        name: "permissions.create",
        displayName: "Create Permissions",
        description: "Create new permissions",
        resource: "permissions",
        action: "create",
      },
      {
        name: "permissions.read",
        displayName: "View Permissions",
        description: "View permission information",
        resource: "permissions",
        action: "read",
      },
      {
        name: "permissions.update",
        displayName: "Update Permissions",
        description: "Update permission information",
        resource: "permissions",
        action: "update",
      },
      {
        name: "permissions.delete",
        displayName: "Delete Permissions",
        description: "Delete permissions",
        resource: "permissions",
        action: "delete",
      },

      // Location permissions
      {
        name: "locations.create",
        displayName: "Create Locations",
        description: "Create pickup/dropoff locations",
        resource: "locations",
        action: "create",
      },
      {
        name: "locations.read",
        displayName: "View Locations",
        description: "View location information",
        resource: "locations",
        action: "read",
      },
      {
        name: "locations.update",
        displayName: "Update Locations",
        description: "Update location information",
        resource: "locations",
        action: "update",
      },
      {
        name: "locations.delete",
        displayName: "Delete Locations",
        description: "Delete locations",
        resource: "locations",
        action: "delete",
      },

      // Route permissions
      {
        name: "routes.create",
        displayName: "Create Routes",
        description: "Create new routes",
        resource: "routes",
        action: "create",
      },
      {
        name: "routes.read",
        displayName: "View Routes",
        description: "View route information",
        resource: "routes",
        action: "read",
      },
      {
        name: "routes.update",
        displayName: "Update Routes",
        description: "Update route information",
        resource: "routes",
        action: "update",
      },
      {
        name: "routes.delete",
        displayName: "Delete Routes",
        description: "Delete routes",
        resource: "routes",
        action: "delete",
      },

      // Trip permissions
      {
        name: "trips.create",
        displayName: "Create Trips",
        description: "Create new trips",
        resource: "trips",
        action: "create",
      },
      {
        name: "trips.read",
        displayName: "View Trips",
        description: "View trip information",
        resource: "trips",
        action: "read",
      },
      {
        name: "trips.update",
        displayName: "Update Trips",
        description: "Update trip information",
        resource: "trips",
        action: "update",
      },
      {
        name: "trips.delete",
        displayName: "Delete Trips",
        description: "Delete trips",
        resource: "trips",
        action: "delete",
      },
      {
        name: "trips.update_status",
        displayName: "Update Trip Status",
        description: "Update trip status",
        resource: "trips",
        action: "update_status",
      },

      // Booking permissions
      {
        name: "bookings.create",
        displayName: "Create Bookings",
        description: "Create new bookings",
        resource: "bookings",
        action: "create",
      },
      {
        name: "bookings.read",
        displayName: "View Bookings",
        description: "View booking information",
        resource: "bookings",
        action: "read",
      },
      {
        name: "bookings.update",
        displayName: "Update Bookings",
        description: "Update booking information",
        resource: "bookings",
        action: "update",
      },
      {
        name: "bookings.delete",
        displayName: "Delete Bookings",
        description: "Delete bookings",
        resource: "bookings",
        action: "delete",
      },
      {
        name: "bookings.refund",
        displayName: "Refund Bookings",
        description: "Process booking refunds",
        resource: "bookings",
        action: "refund",
      },

      // Driver permissions
      {
        name: "drivers.create",
        displayName: "Create Drivers",
        description: "Create new drivers",
        resource: "drivers",
        action: "create",
      },
      {
        name: "drivers.read",
        displayName: "View Drivers",
        description: "View driver information",
        resource: "drivers",
        action: "read",
      },
      {
        name: "drivers.update",
        displayName: "Update Drivers",
        description: "Update driver information",
        resource: "drivers",
        action: "update",
      },
      {
        name: "drivers.delete",
        displayName: "Delete Drivers",
        description: "Delete drivers",
        resource: "drivers",
        action: "delete",
      },
      {
        name: "drivers.assign",
        displayName: "Assign Drivers",
        description: "Assign drivers to trips",
        resource: "drivers",
        action: "assign",
      },

      // Vehicle permissions
      {
        name: "vehicles.create",
        displayName: "Create Vehicles",
        description: "Create new vehicles",
        resource: "vehicles",
        action: "create",
      },
      {
        name: "vehicles.read",
        displayName: "View Vehicles",
        description: "View vehicle information",
        resource: "vehicles",
        action: "read",
      },
      {
        name: "vehicles.update",
        displayName: "Update Vehicles",
        description: "Update vehicle information",
        resource: "vehicles",
        action: "update",
      },
      {
        name: "vehicles.delete",
        displayName: "Delete Vehicles",
        description: "Delete vehicles",
        resource: "vehicles",
        action: "delete",
      },

      // Analytics permissions
      {
        name: "analytics.read",
        displayName: "View Analytics",
        description: "View analytics and reports",
        resource: "analytics",
        action: "read",
      },
      {
        name: "analytics.export",
        displayName: "Export Analytics",
        description: "Export analytics data",
        resource: "analytics",
        action: "export",
      },

      // Support permissions
      {
        name: "support.create",
        displayName: "Create Support Tickets",
        description: "Create support tickets",
        resource: "support",
        action: "create",
      },
      {
        name: "support.read",
        displayName: "View Support Tickets",
        description: "View support tickets",
        resource: "support",
        action: "read",
      },
      {
        name: "support.update",
        displayName: "Update Support Tickets",
        description: "Update support tickets",
        resource: "support",
        action: "update",
      },

      // Passenger specific permissions
      {
        name: "passengers.verify",
        displayName: "Verify Passengers",
        description: "Verify passenger boarding",
        resource: "passengers",
        action: "verify",
      },
    ];

    console.log(`Creating ${permissions.length} permissions...`);

    for (const permission of permissions) {
      await prisma.permission.upsert({
        where: { name: permission.name },
        update: permission,
        create: permission,
      });
    }

    console.log("✅ Permissions created successfully");

    // Create default roles
    const roles = [
      {
        name: "super_admin",
        displayName: "Super Admin",
        description: "Full system administration with all permissions",
        isSystemRole: true,
      },
      {
        name: "platform_admin",
        displayName: "Platform Administrator",
        description: "Platform administration with most permissions",
        isSystemRole: true,
      },
      {
        name: "route_manager",
        displayName: "Route Manager",
        description: "Manages routes and driver assignments",
        isSystemRole: true,
      },
      {
        name: "customer_service",
        displayName: "Customer Service",
        description: "Handles customer support and bookings",
        isSystemRole: true,
      },
      {
        name: "driver",
        displayName: "Driver",
        description: "Bus driver with trip management permissions",
        isSystemRole: true,
      },
      {
        name: "passenger",
        displayName: "Passenger",
        description: "Regular passenger with booking permissions",
        isSystemRole: true,
      },
    ];

    console.log(`Creating ${roles.length} roles...`);

    const createdRoles = [];

    for (const role of roles) {
      const createdRole = await prisma.role.upsert({
        where: { name: role.name },
        update: role,
        create: role,
      });
      createdRoles.push(createdRole);
    }

    console.log("✅ Roles created successfully");

    // Assign permissions to roles
    console.log("Assigning permissions to roles...");

    // Get all permissions
    const allPermissions = await prisma.permission.findMany();
    const permissionMap = new Map(allPermissions.map((p) => [p.name, p.id]));

    // Super Admin - All permissions
    const superAdminRole = createdRoles.find((r) => r.name === "super_admin");
    if (superAdminRole) {
      await prisma.rolePermission.createMany({
        data: allPermissions.map((permission) => ({
          roleId: superAdminRole.id,
          permissionId: permission.id,
        })),
        skipDuplicates: true,
      });
      console.log("✅ Super Admin permissions assigned");
    }

    // Platform Admin - Most permissions except system management
    const platformAdminRole = createdRoles.find(
      (r) => r.name === "platform_admin"
    );
    if (platformAdminRole) {
      const platformAdminPermissions = allPermissions.filter(
        (p) => p.name !== "system.manage"
      );

      await prisma.rolePermission.createMany({
        data: platformAdminPermissions.map((permission) => ({
          roleId: platformAdminRole.id,
          permissionId: permission.id,
        })),
        skipDuplicates: true,
      });
      console.log("✅ Platform Admin permissions assigned");
    }

    // Route Manager - Route, trip, driver, and location permissions
    const routeManagerRole = createdRoles.find(
      (r) => r.name === "route_manager"
    );
    if (routeManagerRole) {
      const routeManagerPermissions = [
        "locations.read",
        "routes.create",
        "routes.read",
        "routes.update",
        "trips.create",
        "trips.read",
        "trips.update",
        "drivers.read",
        "drivers.assign",
        "vehicles.read",
        "analytics.read",
      ]
        .map((name) => permissionMap.get(name))
        .filter(Boolean);

      await prisma.rolePermission.createMany({
        data: routeManagerPermissions.map((permissionId) => ({
          roleId: routeManagerRole.id,
          permissionId: permissionId as string,
        })),
        skipDuplicates: true,
      });
      console.log("✅ Route Manager permissions assigned");
    }

    // Customer Service - User, booking, and support permissions
    const customerServiceRole = createdRoles.find(
      (r) => r.name === "customer_service"
    );
    if (customerServiceRole) {
      const customerServicePermissions = [
        "users.read",
        "users.update",
        "bookings.read",
        "bookings.update",
        "bookings.refund",
        "trips.read",
        "support.create",
        "support.read",
        "support.update",
      ]
        .map((name) => permissionMap.get(name))
        .filter(Boolean);

      await prisma.rolePermission.createMany({
        data: customerServicePermissions.map((permissionId) => ({
          roleId: customerServiceRole.id,
          permissionId: permissionId as string,
        })),
        skipDuplicates: true,
      });
      console.log("✅ Customer Service permissions assigned");
    }

    // Driver - Trip and passenger permissions
    const driverRole = createdRoles.find((r) => r.name === "driver");
    if (driverRole) {
      const driverPermissions = [
        "trips.read",
        "trips.update_status",
        "passengers.verify",
      ]
        .map((name) => permissionMap.get(name))
        .filter(Boolean);

      await prisma.rolePermission.createMany({
        data: driverPermissions.map((permissionId) => ({
          roleId: driverRole.id,
          permissionId: permissionId as string,
        })),
        skipDuplicates: true,
      });
      console.log("✅ Driver permissions assigned");
    }

    // Passenger - Booking and viewing permissions
    const passengerRole = createdRoles.find((r) => r.name === "passenger");
    if (passengerRole) {
      const passengerPermissions = [
        "bookings.create",
        "bookings.read",
        "trips.read",
        "locations.read",
        "routes.read",
      ]
        .map((name) => permissionMap.get(name))
        .filter(Boolean);

      await prisma.rolePermission.createMany({
        data: passengerPermissions.map((permissionId) => ({
          roleId: passengerRole.id,
          permissionId: permissionId as string,
        })),
        skipDuplicates: true,
      });
      console.log("✅ Passenger permissions assigned");
    }

    console.log("🎉 Permission seeding completed successfully!");

    // Print summary
    const summary = await prisma.$queryRaw`
      SELECT 
        r.name as role_name,
        r."displayName" as role_display_name,
        COUNT(rp."permissionId") as permission_count
      FROM roles r
      LEFT JOIN role_permissions rp ON r.id = rp."roleId"
      GROUP BY r.id, r.name, r."displayName"
      ORDER BY r.name
    `;

    console.log("\n📊 Role Summary:");
    console.table(summary);
  } catch (error) {
    console.error("❌ Error seeding permissions:", error);
    throw error;
  }
}

// Run the seed script
if (require.main === module) {
  seedPermissions()
    .then(() => {
      console.log("✨ Seeding completed successfully");
      process.exit(0);
    })
    .catch((error) => {
      console.error("💥 Seeding failed:", error);
      process.exit(1);
    });
}

export { seedPermissions };
