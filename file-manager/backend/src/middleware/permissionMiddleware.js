const { RolePermission, Permission } = require("../models");

const requirePermission = (permissionName) => {
    return async (req, res, next) => {
        try {
            // Authentication middleware must run first
            if (!req.user) {
                return res.status(401).json({
                    message: "Authentication required",
                });
            }

            const roleId = req.user.roleId;

            // Find the permission
            const permission = await Permission.findOne({
                where: {
                    name: permissionName,
                },
            });

            if (!permission) {
                return res.status(403).json({
                    message: "Permission does not exist",
                });
            }

            // Check whether role has this permission
            const rolePermission = await RolePermission.findOne({
                where: {
                    role_id: roleId,
                    permission_id: permission.id,
                },
            });

            if (!rolePermission) {
                return res.status(403).json({
                    message: "You do not have permission to perform this action",
                });
            }

            // Permission exists
            next();
        } catch (error) {
            console.error("Permission check error:", error);

            return res.status(500).json({
                message: "Internal server error",
            });
        }
    };
};

module.exports = requirePermission;