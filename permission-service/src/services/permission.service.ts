// ============================================================================
// PERMISSION SERVICE
// ============================================================================

import {
  ApiResponse,
  assignRoleSchema,
  createPermissionSchema,
  createRoleSchema,
  Database,
  revokeRoleSchema,
  updateRoleSchema,
} from "@josephboadi/transport-shared";

export class PermissionService {
  private prisma = Database.getInstance();

  // Role Management
  async createRole(data: any, createdBy: string): Promise<ApiResponse> {
    try {
      const validatedData: any = createRoleSchema.parse(data);

      // Check if role name already exists
      const existingRole = await this.prisma.role.findUnique({
        where: { name: validatedData.name },
      });

      if (existingRole) {
        return {
          success: false,
          error: {
            code: "ROLE_NAME_EXISTS",
            message: "Role name already exists",
          },
        };
      }

      const role: any = await this.prisma.role.create({
        data: {
          name: validatedData.name,
          displayName: validatedData.displayName,
          description: validatedData.description,
          parentRoleId: validatedData.parentRoleId,
          isSystemRole: validatedData.isSystemRole || false,
        },
      } as any);

      // Assign permissions if provided
      if (
        validatedData.permissionIds &&
        validatedData.permissionIds.length > 0
      ) {
        await this.prisma.rolePermission.createMany({
          data: validatedData.permissionIds.map((permissionId: any) => ({
            roleId: role.id,
            permissionId,
            grantedBy: createdBy,
          })),
        });
      }

      // Create audit log
      await Database.createAuditLog(
        createdBy,
        "ROLE_CREATED",
        "role",
        role.id,
        null,
        validatedData
      );

      return {
        success: true,
        data: role,
      };
    } catch (error: any) {
      console.error("Create role error:", error);
      return {
        success: false,
        error: {
          code: "CREATE_ROLE_FAILED",
          message: "Failed to create role",
        },
      };
    }
  }

  async getRoles(
    page: number = 1,
    limit: number = 20,
    search?: string,
    includePermissions?: boolean,
    isActive?: boolean
  ): Promise<ApiResponse> {
    try {
      const { skip, take } = Database.getPaginationParams(page, limit);

      // Build where clause
      const where: any = {};
      if (search) {
        where.OR = [
          { name: { contains: search, mode: "insensitive" } },
          { displayName: { contains: search, mode: "insensitive" } },
          { description: { contains: search, mode: "insensitive" } },
        ];
      }

      if (isActive !== undefined) {
        where.isActive = isActive;
      }

      const [roles, total] = await Promise.all([
        this.prisma.role.findMany({
          where,
          skip,
          take,
          include: {
            permissions: includePermissions
              ? {
                  include: {
                    permission: true,
                  },
                }
              : false,
            parentRole: {
              select: {
                id: true,
                name: true,
                displayName: true,
              },
            },
            childRoles: {
              select: {
                id: true,
                name: true,
                displayName: true,
              },
            },
          },
          orderBy: {
            createdAt: "desc",
          },
        } as any),
        this.prisma.role.count({ where }),
      ]);

      return {
        success: true,
        data: {
          roles,
          meta: {
            page,
            limit,
            total,
            totalPages: Math.ceil(total / limit),
            hasNext: page < Math.ceil(total / limit),
            hasPrev: page > 1,
          },
        },
      };
    } catch (error: any) {
      console.error("Get roles error:", error);
      return {
        success: false,
        error: {
          code: "GET_ROLES_FAILED",
          message: "Failed to get roles",
        },
      };
    }
  }

  async getRoleById(
    id: string,
    includePermissions?: boolean
  ): Promise<ApiResponse> {
    try {
      const role = await this.prisma.role.findUnique({
        where: { id },
        include: {
          permissions: includePermissions
            ? {
                include: {
                  permission: true,
                },
              }
            : false,
          parentRole: {
            select: {
              id: true,
              name: true,
              displayName: true,
            },
          },
          childRoles: {
            select: {
              id: true,
              name: true,
              displayName: true,
            },
          },
          userRoles: {
            include: {
              user: {
                select: {
                  id: true,
                  firstName: true,
                  lastName: true,
                  email: true,
                },
              },
              assigner: {
                select: {
                  id: true,
                  firstName: true,
                  lastName: true,
                },
              },
            },
          },
        },
      } as any);

      if (!role) {
        return {
          success: false,
          error: {
            code: "ROLE_NOT_FOUND",
            message: "Role not found",
          },
        };
      }

      return {
        success: true,
        data: role,
      };
    } catch (error: any) {
      console.error("Get role error:", error);
      return {
        success: false,
        error: {
          code: "GET_ROLE_FAILED",
          message: "Failed to get role",
        },
      };
    }
  }

  async updateRole(
    id: string,
    data: any,
    updatedBy: string
  ): Promise<ApiResponse> {
    try {
      const validatedData: any = updateRoleSchema.parse(data);

      const existingRole = await this.prisma.role.findUnique({
        where: { id },
      });

      if (!existingRole) {
        return {
          success: false,
          error: {
            code: "ROLE_NOT_FOUND",
            message: "Role not found",
          },
        };
      }

      // Check if role is system role and prevent certain updates
      if (existingRole.isSystemRole && validatedData.isSystemRole === false) {
        return {
          success: false,
          error: {
            code: "CANNOT_MODIFY_SYSTEM_ROLE",
            message: "Cannot modify system role status",
          },
        };
      }

      const updatedRole = await this.prisma.role.update({
        where: { id },
        data: validatedData,
      });

      // Create audit log
      await Database.createAuditLog(
        updatedBy,
        "ROLE_UPDATED",
        "role",
        id,
        existingRole,
        validatedData
      );

      return {
        success: true,
        data: updatedRole,
      };
    } catch (error: any) {
      console.error("Update role error:", error);
      return {
        success: false,
        error: {
          code: "UPDATE_ROLE_FAILED",
          message: "Failed to update role",
        },
      };
    }
  }

  async deleteRole(id: string, deletedBy: string): Promise<ApiResponse> {
    try {
      const existingRole = await this.prisma.role.findUnique({
        where: { id },
      });

      if (!existingRole) {
        return {
          success: false,
          error: {
            code: "ROLE_NOT_FOUND",
            message: "Role not found",
          },
        };
      }

      // Check if role is system role
      if (existingRole.isSystemRole) {
        return {
          success: false,
          error: {
            code: "CANNOT_DELETE_SYSTEM_ROLE",
            message: "Cannot delete system role",
          },
        };
      }

      // Check if role is assigned to any users
      const userRolesCount = await this.prisma.userRole.count({
        where: { roleId: id, isActive: true },
      });

      if (userRolesCount > 0) {
        return {
          success: false,
          error: {
            code: "ROLE_IN_USE",
            message: "Cannot delete role that is assigned to users",
          },
        };
      }

      await this.prisma.role.delete({
        where: { id },
      });

      // Create audit log
      await Database.createAuditLog(
        deletedBy,
        "ROLE_DELETED",
        "role",
        id,
        existingRole,
        null
      );

      return {
        success: true,
        data: { message: "Role deleted successfully" },
      };
    } catch (error: any) {
      console.error("Delete role error:", error);
      return {
        success: false,
        error: {
          code: "DELETE_ROLE_FAILED",
          message: "Failed to delete role",
        },
      };
    }
  }

  // Permission Management
  async createPermission(data: any, createdBy: string): Promise<ApiResponse> {
    try {
      const validatedData = createPermissionSchema.parse(data);

      // Check if permission name already exists
      const existingPermission = await this.prisma.permission.findUnique({
        where: { name: validatedData.name },
      });

      if (existingPermission) {
        return {
          success: false,
          error: {
            code: "PERMISSION_NAME_EXISTS",
            message: "Permission name already exists",
          },
        };
      }

      const permission = await this.prisma.permission.create({
        data: validatedData,
      });

      // Create audit log
      await Database.createAuditLog(
        createdBy,
        "PERMISSION_CREATED",
        "permission",
        permission.id,
        null,
        validatedData
      );

      return {
        success: true,
        data: permission,
      };
    } catch (error: any) {
      console.error("Create permission error:", error);
      return {
        success: false,
        error: {
          code: "CREATE_PERMISSION_FAILED",
          message: "Failed to create permission",
        },
      };
    }
  }

  async getPermissions(
    page: number = 1,
    limit: number = 20,
    search?: string,
    resource?: string
  ): Promise<ApiResponse> {
    try {
      const { skip, take } = Database.getPaginationParams(page, limit);

      // Build where clause
      const where: any = {};
      if (search) {
        where.OR = [
          { name: { contains: search, mode: "insensitive" } },
          { displayName: { contains: search, mode: "insensitive" } },
          { description: { contains: search, mode: "insensitive" } },
          { resource: { contains: search, mode: "insensitive" } },
          { action: { contains: search, mode: "insensitive" } },
        ];
      }

      if (resource) {
        where.resource = resource;
      }

      const [permissions, total] = await Promise.all([
        this.prisma.permission.findMany({
          where,
          skip,
          take,
          orderBy: {
            resource: "asc",
            action: "asc",
          },
        }),
        this.prisma.permission.count({ where }),
      ]);

      return {
        success: true,
        data: {
          permissions,
          meta: {
            page,
            limit,
            total,
            totalPages: Math.ceil(total / limit),
            hasNext: page < Math.ceil(total / limit),
            hasPrev: page > 1,
          },
        },
      };
    } catch (error: any) {
      console.error("Get permissions error:", error);
      return {
        success: false,
        error: {
          code: "GET_PERMISSIONS_FAILED",
          message: "Failed to get permissions",
        },
      };
    }
  }

  async getPermissionById(id: string): Promise<ApiResponse> {
    try {
      const permission = await this.prisma.permission.findUnique({
        where: { id },
        include: {
          rolePermissions: {
            include: {
              role: {
                select: {
                  id: true,
                  name: true,
                  displayName: true,
                },
              },
            },
          },
        },
      });

      if (!permission) {
        return {
          success: false,
          error: {
            code: "PERMISSION_NOT_FOUND",
            message: "Permission not found",
          },
        };
      }

      return {
        success: true,
        data: permission,
      };
    } catch (error: any) {
      console.error("Get permission error:", error);
      return {
        success: false,
        error: {
          code: "GET_PERMISSION_FAILED",
          message: "Failed to get permission",
        },
      };
    }
  }

  // User Role Management
  async assignRoleToUser(data: any, assignedBy: string): Promise<ApiResponse> {
    try {
      const validatedData = assignRoleSchema.parse(data);

      // Check if user exists
      const user = await this.prisma.user.findUnique({
        where: { id: validatedData.userId },
      });

      if (!user) {
        return {
          success: false,
          error: {
            code: "USER_NOT_FOUND",
            message: "User not found",
          },
        };
      }

      // Check if role exists
      const role = await this.prisma.role.findUnique({
        where: { id: validatedData.roleId },
      });

      if (!role) {
        return {
          success: false,
          error: {
            code: "ROLE_NOT_FOUND",
            message: "Role not found",
          },
        };
      }

      // Check if user already has this role
      const existingUserRole = await this.prisma.userRole.findFirst({
        where: {
          userId: validatedData.userId,
          roleId: validatedData.roleId,
          contextType: validatedData.contextType,
          contextId: validatedData.contextId,
        },
      });

      if (existingUserRole) {
        return {
          success: false,
          error: {
            code: "USER_ROLE_ALREADY_EXISTS",
            message: "User already has this role",
          },
        };
      }

      const userRole = await this.prisma.userRole.create({
        data: {
          userId: validatedData.userId,
          roleId: validatedData.roleId,
          contextType: validatedData.contextType,
          contextId: validatedData.contextId,
          assignedBy,
          expiresAt: validatedData.expiresAt
            ? new Date(validatedData.expiresAt)
            : null,
        },
      });

      // Create audit log
      await Database.createAuditLog(
        assignedBy,
        "ROLE_ASSIGNED",
        "user_role",
        userRole.id,
        null,
        validatedData
      );

      return {
        success: true,
        data: userRole,
      };
    } catch (error: any) {
      console.error("Assign role error:", error);
      return {
        success: false,
        error: {
          code: "ASSIGN_ROLE_FAILED",
          message: "Failed to assign role",
        },
      };
    }
  }

  async revokeRoleFromUser(data: any, revokedBy: string): Promise<ApiResponse> {
    try {
      const validatedData = revokeRoleSchema.parse(data);

      const userRole = await this.prisma.userRole.findFirst({
        where: {
          userId: validatedData.userId,
          roleId: validatedData.roleId,
          contextType: validatedData.contextType,
          contextId: validatedData.contextId,
        },
      });

      if (!userRole) {
        return {
          success: false,
          error: {
            code: "USER_ROLE_NOT_FOUND",
            message: "User role assignment not found",
          },
        };
      }

      await this.prisma.userRole.delete({
        where: { id: userRole.id },
      });

      // Create audit log
      await Database.createAuditLog(
        revokedBy,
        "ROLE_REVOKED",
        "user_role",
        userRole.id,
        userRole,
        null
      );

      return {
        success: true,
        data: { message: "Role revoked successfully" },
      };
    } catch (error: any) {
      console.error("Revoke role error:", error);
      return {
        success: false,
        error: {
          code: "REVOKE_ROLE_FAILED",
          message: "Failed to revoke role",
        },
      };
    }
  }

  async getUserRoles(userId: string): Promise<ApiResponse> {
    try {
      const userRoles = await this.prisma.userRole.findMany({
        where: {
          userId,
          isActive: true,
          OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }],
        },
        include: {
          role: {
            include: {
              permissions: {
                include: {
                  permission: true,
                },
              },
            },
          },
          assigner: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
            },
          },
        },
        orderBy: {
          createdAt: "desc",
        },
      } as any);

      return {
        success: true,
        data: {
          userId,
          roles: userRoles,
        },
      };
    } catch (error: any) {
      console.error("Get user roles error:", error);
      return {
        success: false,
        error: {
          code: "GET_USER_ROLES_FAILED",
          message: "Failed to get user roles",
        },
      };
    }
  }

  async getUserPermissions(userId: string): Promise<ApiResponse> {
    try {
      const userRoles = await this.prisma.userRole.findMany({
        where: {
          userId,
          isActive: true,
          OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }],
        },
        include: {
          role: {
            include: {
              permissions: {
                include: {
                  permission: true,
                },
              },
            },
          },
        },
      } as any);

      const permissions = userRoles.flatMap((ur: any) =>
        ur.role.permissions.map((rp: any) => rp.permission)
      );

      // Remove duplicates
      const uniquePermissions = permissions.filter(
        (permission, index, self) =>
          index === self.findIndex((p) => p.id === permission.id)
      );

      return {
        success: true,
        data: {
          userRoles,
          permissions: uniquePermissions,
        },
      };
    } catch (error: any) {
      console.error("Get user permissions error:", error);
      return {
        success: false,
        error: {
          code: "GET_USER_PERMISSIONS_FAILED",
          message: "Failed to get user permissions",
        },
      };
    }
  }

  async checkPermission(
    userId: string,
    permissionName: string,
    resourceType?: string,
    resourceId?: string,
    ipAddress?: string,
    userAgent?: string
  ): Promise<ApiResponse> {
    try {
      const userPermissions = await this.getUserPermissions(userId);

      if (!userPermissions.success) {
        return userPermissions;
      }

      const hasPermission = userPermissions.data.permissions.some(
        (permission: any) => permission.name === permissionName
      );

      // Create permission audit log
      await Database.createPermissionAuditLog(
        userId,
        permissionName,
        resourceType as string,
        resourceId as any,
        "CHECK",
        hasPermission,
        ipAddress,
        userAgent
      );

      return {
        success: true,
        data: {
          hasPermission,
          permission: userPermissions.data.permissions.find(
            (p: any) => p.name === permissionName
          ),
        },
      };
    } catch (error: any) {
      console.error("Check permission error:", error);
      return {
        success: false,
        error: {
          code: "CHECK_PERMISSION_FAILED",
          message: "Failed to check permission",
        },
      };
    }
  }

  async bulkAssignPermissionsToRole(
    roleId: string,
    permissionIds: string[],
    grantedBy: string
  ): Promise<ApiResponse> {
    try {
      // Check if role exists
      const role = await this.prisma.role.findUnique({
        where: { id: roleId },
      });

      if (!role) {
        return {
          success: false,
          error: {
            code: "ROLE_NOT_FOUND",
            message: "Role not found",
          },
        };
      }

      // Create role permissions
      await this.prisma.rolePermission.createMany({
        data: permissionIds.map((permissionId) => ({
          roleId,
          permissionId,
          grantedBy,
        })),
        skipDuplicates: true,
      });

      // Create audit log
      await Database.createAuditLog(
        grantedBy,
        "PERMISSIONS_BULK_ASSIGNED",
        "role",
        roleId,
        null,
        {
          roleId,
          permissionIds,
        }
      );

      return {
        success: true,
        data: {
          message: `Successfully assigned ${permissionIds.length} permissions to role`,
          count: permissionIds.length,
        },
      };
    } catch (error: any) {
      console.error("Bulk assign permissions error:", error);
      return {
        success: false,
        error: {
          code: "BULK_ASSIGN_PERMISSIONS_FAILED",
          message: "Failed to bulk assign permissions",
        },
      };
    }
  }

  async removePermissionFromRole(
    roleId: string,
    permissionId: string,
    removedBy: string
  ): Promise<ApiResponse> {
    try {
      const rolePermission = await this.prisma.rolePermission.findUnique({
        where: {
          roleId_permissionId: {
            roleId,
            permissionId,
          },
        },
      });

      if (!rolePermission) {
        return {
          success: false,
          error: {
            code: "ROLE_PERMISSION_NOT_FOUND",
            message: "Role permission assignment not found",
          },
        };
      }

      await this.prisma.rolePermission.delete({
        where: { id: rolePermission.id },
      });

      // Create audit log
      await Database.createAuditLog(
        removedBy,
        "PERMISSION_REMOVED_FROM_ROLE",
        "role_permission",
        rolePermission.id,
        rolePermission,
        null
      );

      return {
        success: true,
        data: { message: "Permission removed from role successfully" },
      };
    } catch (error: any) {
      console.error("Remove permission from role error:", error);
      return {
        success: false,
        error: {
          code: "REMOVE_PERMISSION_FROM_ROLE_FAILED",
          message: "Failed to remove permission from role",
        },
      };
    }
  }

  // Statistics
  async getPermissionStats(): Promise<ApiResponse> {
    try {
      const [
        totalRoles,
        totalPermissions,
        activeRoles,
        systemRoles,
        totalUserRoleAssignments,
        totalRolePermissionAssignments,
      ] = await Promise.all([
        this.prisma.role.count(),
        this.prisma.permission.count(),
        this.prisma.role.count({ where: { isActive: true } }),
        this.prisma.role.count({ where: { isSystemRole: true } }),
        this.prisma.userRole.count({ where: { isActive: true } }),
        this.prisma.rolePermission.count(),
      ]);

      return {
        success: true,
        data: {
          totalRoles,
          totalPermissions,
          activeRoles,
          systemRoles,
          totalUserRoleAssignments,
          totalRolePermissionAssignments,
        },
      };
    } catch (error: any) {
      console.error("Get permission stats error:", error);
      return {
        success: false,
        error: {
          code: "GET_PERMISSION_STATS_FAILED",
          message: "Failed to get permission statistics",
        },
      };
    }
  }

  // Role Hierarchy
  async getRoleHierarchy(roleId: string): Promise<ApiResponse> {
    try {
      const role = await this.prisma.role.findUnique({
        where: { id: roleId },
        include: {
          parentRole: {
            include: {
              parentRole: true,
              permissions: {
                include: { permission: true },
              },
            },
          },
          childRoles: {
            include: {
              childRoles: true,
              permissions: {
                include: { permission: true },
              },
            },
          },
          permissions: {
            include: { permission: true },
          },
        },
      } as any);

      if (!role) {
        return {
          success: false,
          error: {
            code: "ROLE_NOT_FOUND",
            message: "Role not found",
          },
        };
      }

      return {
        success: true,
        data: role,
      };
    } catch (error: any) {
      console.error("Get role hierarchy error:", error);
      return {
        success: false,
        error: {
          code: "GET_ROLE_HIERARCHY_FAILED",
          message: "Failed to get role hierarchy",
        },
      };
    }
  }

  // Context-based permissions
  async checkContextPermission(
    userId: string,
    permissionName: string,
    contextType: string,
    contextId: string,
    ipAddress?: string,
    userAgent?: string
  ): Promise<ApiResponse> {
    try {
      const userRoles = await this.prisma.userRole.findMany({
        where: {
          userId,
          isActive: true,
          OR: [
            { contextType: null, contextId: null }, // Global roles
            { contextType, contextId }, // Context-specific roles
            { expiresAt: null },
            { expiresAt: { gt: new Date() } },
          ],
        },
        include: {
          role: {
            include: {
              permissions: {
                include: {
                  permission: true,
                },
              },
            },
          },
        },
      } as any);

      const permissions = userRoles.flatMap((ur: any) =>
        ur.role.permissions.map((rp: any) => rp.permission)
      );

      const hasPermission = permissions.some(
        (permission: any) => permission.name === permissionName
      );

      // Create permission audit log
      await Database.createPermissionAuditLog(
        userId,
        permissionName,
        contextType,
        contextId as any,
        "CONTEXT_CHECK",
        hasPermission as any,
        ipAddress,
        userAgent
      );

      return {
        success: true,
        data: {
          hasPermission,
          contextType,
          contextId,
          permission: permissions.find((p: any) => p.name === permissionName),
        },
      };
    } catch (error: any) {
      console.error("Check context permission error:", error);
      return {
        success: false,
        error: {
          code: "CHECK_CONTEXT_PERMISSION_FAILED",
          message: "Failed to check context permission",
        },
      };
    }
  }
}

export default PermissionService;
