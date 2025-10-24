// ============================================================================
// PERMISSION ROUTES
// ============================================================================

import {
  assignRoleSchema,
  bulkAssignPermissionsSchema,
  checkPermissionSchema,
  createPermissionSchema,
  createRoleSchema,
  updateRoleSchema,
} from "@josephboadi/transport-shared";
import { Router } from "express";
import PermissionController from "../controllers/permission.controller";
import { validateRequest } from "../middleware/validation.middleware";

const router = Router();
const permissionController = new PermissionController();

// Role Management Routes
router.post(
  "/roles",
  validateRequest(createRoleSchema),
  permissionController.createRole
);
router.get("/roles", permissionController.getRoles);
router.get("/roles/:id", permissionController.getRoleById);
router.put(
  "/roles/:id",
  validateRequest(updateRoleSchema),
  permissionController.updateRole
);
router.delete("/roles/:id", permissionController.deleteRole);

// Role Hierarchy
router.get("/roles/:id/hierarchy", permissionController.getRoleHierarchy);

// Permission Management Routes
router.post(
  "/permissions",
  validateRequest(createPermissionSchema),
  permissionController.createPermission
);
router.get("/permissions", permissionController.getPermissions);
router.get("/permissions/:id", permissionController.getPermissionById);

// User Role Management Routes
router.post(
  "/users/:userId/roles",
  validateRequest(assignRoleSchema),
  permissionController.assignRoleToUser
);
router.delete(
  "/users/:userId/roles/:roleId",
  permissionController.revokeRoleFromUser
);
router.get("/users/:userId/roles", permissionController.getUserRoles);
router.get(
  "/users/:userId/permissions",
  permissionController.getUserPermissions
);

// Permission Checking Routes
router.post(
  "/permissions/check",
  validateRequest(checkPermissionSchema),
  permissionController.checkPermission
);
router.post(
  "/permissions/check-context",
  permissionController.checkContextPermission
);

// Role Permission Management Routes
router.post(
  "/roles/:roleId/permissions",
  validateRequest(bulkAssignPermissionsSchema),
  permissionController.bulkAssignPermissionsToRole
);
router.delete(
  "/roles/:roleId/permissions/:permissionId",
  permissionController.removePermissionFromRole
);

// Statistics Routes
router.get("/permissions/stats", permissionController.getPermissionStats);

export default router;
