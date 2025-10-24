// ============================================================================
// PERMISSION CONTROLLER
// ============================================================================

import { ApiResponse } from "@josephboadi/transport-shared";
import { Request, Response } from "express";
import PermissionService from "../services/permission.service";

export class PermissionController {
  private permissionService: PermissionService;

  constructor() {
    this.permissionService = new PermissionService();
  }

  // Role Management
  createRole = async (req: Request, res: Response): Promise<void> => {
    try {
      const createdBy = req.headers["x-user-id"] as string;

      if (!createdBy) {
        const response: ApiResponse = {
          success: false,
          error: {
            code: "USER_ID_REQUIRED",
            message: "User ID is required",
          },
        };
        res.status(400).json(response);
        return;
      }

      const result = await this.permissionService.createRole(
        req.body,
        createdBy
      );

      if (result.success) {
        res.status(201).json(result);
      } else {
        const statusCode = this.getStatusCodeFromError(result.error?.code);
        res.status(statusCode).json(result);
      }
    } catch (error: any) {
      console.error("Create role controller error:", error);
      const response: ApiResponse = {
        success: false,
        error: {
          code: "CREATE_ROLE_FAILED",
          message: "Failed to create role",
        },
      };
      res.status(500).json(response);
    }
  };

  getRoles = async (req: Request, res: Response): Promise<void> => {
    try {
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 20;
      const search = req.query.search as string;
      const includePermissions = req.query.includePermissions === "true";
      const isActive =
        req.query.isActive === "true"
          ? true
          : req.query.isActive === "false"
          ? false
          : undefined;

      const result = await this.permissionService.getRoles(
        page,
        limit,
        search,
        includePermissions,
        isActive
      );

      if (result.success) {
        res.status(200).json(result);
      } else {
        const statusCode = this.getStatusCodeFromError(result.error?.code);
        res.status(statusCode).json(result);
      }
    } catch (error: any) {
      console.error("Get roles controller error:", error);
      const response: ApiResponse = {
        success: false,
        error: {
          code: "GET_ROLES_FAILED",
          message: "Failed to get roles",
        },
      };
      res.status(500).json(response);
    }
  };

  getRoleById = async (req: Request, res: Response): Promise<void> => {
    try {
      const { id } = req.params;
      const includePermissions = req.query.includePermissions === "true";

      const result = await this.permissionService.getRoleById(
        id,
        includePermissions
      );

      if (result.success) {
        res.status(200).json(result);
      } else {
        const statusCode = this.getStatusCodeFromError(result.error?.code);
        res.status(statusCode).json(result);
      }
    } catch (error: any) {
      console.error("Get role controller error:", error);
      const response: ApiResponse = {
        success: false,
        error: {
          code: "GET_ROLE_FAILED",
          message: "Failed to get role",
        },
      };
      res.status(500).json(response);
    }
  };

  updateRole = async (req: Request, res: Response): Promise<void> => {
    try {
      const { id } = req.params;
      const updatedBy = req.headers["x-user-id"] as string;

      if (!updatedBy) {
        const response: ApiResponse = {
          success: false,
          error: {
            code: "USER_ID_REQUIRED",
            message: "User ID is required",
          },
        };
        res.status(400).json(response);
        return;
      }

      const result = await this.permissionService.updateRole(
        id,
        req.body,
        updatedBy
      );

      if (result.success) {
        res.status(200).json(result);
      } else {
        const statusCode = this.getStatusCodeFromError(result.error?.code);
        res.status(statusCode).json(result);
      }
    } catch (error: any) {
      console.error("Update role controller error:", error);
      const response: ApiResponse = {
        success: false,
        error: {
          code: "UPDATE_ROLE_FAILED",
          message: "Failed to update role",
        },
      };
      res.status(500).json(response);
    }
  };

  deleteRole = async (req: Request, res: Response): Promise<void> => {
    try {
      const { id } = req.params;
      const deletedBy = req.headers["x-user-id"] as string;

      if (!deletedBy) {
        const response: ApiResponse = {
          success: false,
          error: {
            code: "USER_ID_REQUIRED",
            message: "User ID is required",
          },
        };
        res.status(400).json(response);
        return;
      }

      const result = await this.permissionService.deleteRole(id, deletedBy);

      if (result.success) {
        res.status(200).json(result);
      } else {
        const statusCode = this.getStatusCodeFromError(result.error?.code);
        res.status(statusCode).json(result);
      }
    } catch (error: any) {
      console.error("Delete role controller error:", error);
      const response: ApiResponse = {
        success: false,
        error: {
          code: "DELETE_ROLE_FAILED",
          message: "Failed to delete role",
        },
      };
      res.status(500).json(response);
    }
  };

  // Permission Management
  createPermission = async (req: Request, res: Response): Promise<void> => {
    try {
      const createdBy = req.headers["x-user-id"] as string;

      if (!createdBy) {
        const response: ApiResponse = {
          success: false,
          error: {
            code: "USER_ID_REQUIRED",
            message: "User ID is required",
          },
        };
        res.status(400).json(response);
        return;
      }

      const result = await this.permissionService.createPermission(
        req.body,
        createdBy
      );

      if (result.success) {
        res.status(201).json(result);
      } else {
        const statusCode = this.getStatusCodeFromError(result.error?.code);
        res.status(statusCode).json(result);
      }
    } catch (error: any) {
      console.error("Create permission controller error:", error);
      const response: ApiResponse = {
        success: false,
        error: {
          code: "CREATE_PERMISSION_FAILED",
          message: "Failed to create permission",
        },
      };
      res.status(500).json(response);
    }
  };

  getPermissions = async (req: Request, res: Response): Promise<void> => {
    try {
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 20;
      const search = req.query.search as string;
      const resource = req.query.resource as string;

      const result = await this.permissionService.getPermissions(
        page,
        limit,
        search,
        resource
      );

      if (result.success) {
        res.status(200).json(result);
      } else {
        const statusCode = this.getStatusCodeFromError(result.error?.code);
        res.status(statusCode).json(result);
      }
    } catch (error: any) {
      console.error("Get permissions controller error:", error);
      const response: ApiResponse = {
        success: false,
        error: {
          code: "GET_PERMISSIONS_FAILED",
          message: "Failed to get permissions",
        },
      };
      res.status(500).json(response);
    }
  };

  getPermissionById = async (req: Request, res: Response): Promise<void> => {
    try {
      const { id } = req.params;

      const result = await this.permissionService.getPermissionById(id);

      if (result.success) {
        res.status(200).json(result);
      } else {
        const statusCode = this.getStatusCodeFromError(result.error?.code);
        res.status(statusCode).json(result);
      }
    } catch (error: any) {
      console.error("Get permission controller error:", error);
      const response: ApiResponse = {
        success: false,
        error: {
          code: "GET_PERMISSION_FAILED",
          message: "Failed to get permission",
        },
      };
      res.status(500).json(response);
    }
  };

  // User Role Management
  assignRoleToUser = async (req: Request, res: Response): Promise<void> => {
    try {
      const { userId } = req.params;
      const assignedBy = req.headers["x-user-id"] as string;

      if (!assignedBy) {
        const response: ApiResponse = {
          success: false,
          error: {
            code: "USER_ID_REQUIRED",
            message: "User ID is required",
          },
        };
        res.status(400).json(response);
        return;
      }

      const data = { ...req.body, userId };

      const result = await this.permissionService.assignRoleToUser(
        data,
        assignedBy
      );

      if (result.success) {
        res.status(201).json(result);
      } else {
        const statusCode = this.getStatusCodeFromError(result.error?.code);
        res.status(statusCode).json(result);
      }
    } catch (error: any) {
      console.error("Assign role controller error:", error);
      const response: ApiResponse = {
        success: false,
        error: {
          code: "ASSIGN_ROLE_FAILED",
          message: "Failed to assign role",
        },
      };
      res.status(500).json(response);
    }
  };

  revokeRoleFromUser = async (req: Request, res: Response): Promise<void> => {
    try {
      const { userId, roleId } = req.params;
      const revokedBy = req.headers["x-user-id"] as string;

      if (!revokedBy) {
        const response: ApiResponse = {
          success: false,
          error: {
            code: "USER_ID_REQUIRED",
            message: "User ID is required",
          },
        };
        res.status(400).json(response);
        return;
      }

      const data = {
        userId,
        roleId,
        contextType: req.query.contextType as string,
        contextId: req.query.contextId as string,
      };

      const result = await this.permissionService.revokeRoleFromUser(
        data,
        revokedBy
      );

      if (result.success) {
        res.status(200).json(result);
      } else {
        const statusCode = this.getStatusCodeFromError(result.error?.code);
        res.status(statusCode).json(result);
      }
    } catch (error: any) {
      console.error("Revoke role controller error:", error);
      const response: ApiResponse = {
        success: false,
        error: {
          code: "REVOKE_ROLE_FAILED",
          message: "Failed to revoke role",
        },
      };
      res.status(500).json(response);
    }
  };

  getUserRoles = async (req: Request, res: Response): Promise<void> => {
    try {
      const { userId } = req.params;

      const result = await this.permissionService.getUserRoles(userId);

      if (result.success) {
        res.status(200).json(result);
      } else {
        const statusCode = this.getStatusCodeFromError(result.error?.code);
        res.status(statusCode).json(result);
      }
    } catch (error: any) {
      console.error("Get user roles controller error:", error);
      const response: ApiResponse = {
        success: false,
        error: {
          code: "GET_USER_ROLES_FAILED",
          message: "Failed to get user roles",
        },
      };
      res.status(500).json(response);
    }
  };

  getUserPermissions = async (req: Request, res: Response): Promise<void> => {
    try {
      const { userId } = req.params;

      const result = await this.permissionService.getUserPermissions(userId);

      if (result.success) {
        res.status(200).json(result);
      } else {
        const statusCode = this.getStatusCodeFromError(result.error?.code);
        res.status(statusCode).json(result);
      }
    } catch (error: any) {
      console.error("Get user permissions controller error:", error);
      const response: ApiResponse = {
        success: false,
        error: {
          code: "GET_USER_PERMISSIONS_FAILED",
          message: "Failed to get user permissions",
        },
      };
      res.status(500).json(response);
    }
  };

  checkPermission = async (req: Request, res: Response): Promise<void> => {
    try {
      const { userId, permission, resourceType, resourceId } = req.body;
      const ipAddress = req.ip;
      const userAgent = req.get("User-Agent");

      const result = await this.permissionService.checkPermission(
        userId,
        permission,
        resourceType,
        resourceId,
        ipAddress,
        userAgent
      );

      if (result.success) {
        res.status(200).json(result);
      } else {
        const statusCode = this.getStatusCodeFromError(result.error?.code);
        res.status(statusCode).json(result);
      }
    } catch (error: any) {
      console.error("Check permission controller error:", error);
      const response: ApiResponse = {
        success: false,
        error: {
          code: "CHECK_PERMISSION_FAILED",
          message: "Failed to check permission",
        },
      };
      res.status(500).json(response);
    }
  };

  checkContextPermission = async (
    req: Request,
    res: Response
  ): Promise<void> => {
    try {
      const { userId, permission, contextType, contextId } = req.body;
      const ipAddress = req.ip;
      const userAgent = req.get("User-Agent");

      const result = await this.permissionService.checkContextPermission(
        userId,
        permission,
        contextType,
        contextId,
        ipAddress,
        userAgent
      );

      if (result.success) {
        res.status(200).json(result);
      } else {
        const statusCode = this.getStatusCodeFromError(result.error?.code);
        res.status(statusCode).json(result);
      }
    } catch (error: any) {
      console.error("Check context permission controller error:", error);
      const response: ApiResponse = {
        success: false,
        error: {
          code: "CHECK_CONTEXT_PERMISSION_FAILED",
          message: "Failed to check context permission",
        },
      };
      res.status(500).json(response);
    }
  };

  bulkAssignPermissionsToRole = async (
    req: Request,
    res: Response
  ): Promise<void> => {
    try {
      const { roleId } = req.params;
      const { permissionIds } = req.body;
      const grantedBy = req.headers["x-user-id"] as string;

      if (!grantedBy) {
        const response: ApiResponse = {
          success: false,
          error: {
            code: "USER_ID_REQUIRED",
            message: "User ID is required",
          },
        };
        res.status(400).json(response);
        return;
      }

      const result = await this.permissionService.bulkAssignPermissionsToRole(
        roleId,
        permissionIds,
        grantedBy
      );

      if (result.success) {
        res.status(200).json(result);
      } else {
        const statusCode = this.getStatusCodeFromError(result.error?.code);
        res.status(statusCode).json(result);
      }
    } catch (error: any) {
      console.error("Bulk assign permissions controller error:", error);
      const response: ApiResponse = {
        success: false,
        error: {
          code: "BULK_ASSIGN_PERMISSIONS_FAILED",
          message: "Failed to bulk assign permissions",
        },
      };
      res.status(500).json(response);
    }
  };

  removePermissionFromRole = async (
    req: Request,
    res: Response
  ): Promise<void> => {
    try {
      const { roleId, permissionId } = req.params;
      const removedBy = req.headers["x-user-id"] as string;

      if (!removedBy) {
        const response: ApiResponse = {
          success: false,
          error: {
            code: "USER_ID_REQUIRED",
            message: "User ID is required",
          },
        };
        res.status(400).json(response);
        return;
      }

      const result = await this.permissionService.removePermissionFromRole(
        roleId,
        permissionId,
        removedBy
      );

      if (result.success) {
        res.status(200).json(result);
      } else {
        const statusCode = this.getStatusCodeFromError(result.error?.code);
        res.status(statusCode).json(result);
      }
    } catch (error: any) {
      console.error("Remove permission from role controller error:", error);
      const response: ApiResponse = {
        success: false,
        error: {
          code: "REMOVE_PERMISSION_FROM_ROLE_FAILED",
          message: "Failed to remove permission from role",
        },
      };
      res.status(500).json(response);
    }
  };

  // Role Hierarchy
  getRoleHierarchy = async (req: Request, res: Response): Promise<void> => {
    try {
      const { roleId } = req.params;

      const result = await this.permissionService.getRoleHierarchy(roleId);

      if (result.success) {
        res.status(200).json(result);
      } else {
        const statusCode = this.getStatusCodeFromError(result.error?.code);
        res.status(statusCode).json(result);
      }
    } catch (error: any) {
      console.error("Get role hierarchy controller error:", error);
      const response: ApiResponse = {
        success: false,
        error: {
          code: "GET_ROLE_HIERARCHY_FAILED",
          message: "Failed to get role hierarchy",
        },
      };
      res.status(500).json(response);
    }
  };

  // Statistics
  getPermissionStats = async (req: Request, res: Response): Promise<void> => {
    try {
      const result = await this.permissionService.getPermissionStats();

      if (result.success) {
        res.status(200).json(result);
      } else {
        const statusCode = this.getStatusCodeFromError(result.error?.code);
        res.status(statusCode).json(result);
      }
    } catch (error: any) {
      console.error("Get permission stats controller error:", error);
      const response: ApiResponse = {
        success: false,
        error: {
          code: "GET_PERMISSION_STATS_FAILED",
          message: "Failed to get permission statistics",
        },
      };
      res.status(500).json(response);
    }
  };

  // Helper method to get status code from error code
  private getStatusCodeFromError(errorCode?: string): number {
    switch (errorCode) {
      case "VALIDATION_ERROR":
      case "USER_ID_REQUIRED":
        return 400;
      case "ROLE_NAME_EXISTS":
      case "PERMISSION_NAME_EXISTS":
      case "USER_ROLE_ALREADY_EXISTS":
        return 409;
      case "ROLE_NOT_FOUND":
      case "PERMISSION_NOT_FOUND":
      case "USER_ROLE_NOT_FOUND":
      case "ROLE_PERMISSION_NOT_FOUND":
        return 404;
      case "CANNOT_MODIFY_SYSTEM_ROLE":
      case "CANNOT_DELETE_SYSTEM_ROLE":
      case "ROLE_IN_USE":
        return 403;
      default:
        return 500;
    }
  }
}

export default PermissionController;
