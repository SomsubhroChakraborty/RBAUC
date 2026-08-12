require("dotenv").config();

const { sequelize } = require("./config/db");
const {
    Role,
    Permission,
    RolePermission,
} = require("./models");

const seedDatabase = async () => {
    try {
        await sequelize.authenticate();

        console.log("Database connected.");

        // -----------------------------
        // 1. Create Roles
        // -----------------------------

        const roles = await Role.bulkCreate(
            [
                {
                    name: "Admin",
                    description: "Full access to the system",
                },
                {
                    name: "Manager",
                    description: "Can manage files and folders",
                },
                {
                    name: "Employee",
                    description: "Can access permitted files and folders",
                },
            ],
            {
                ignoreDuplicates: true,
            }
        );

        console.log("Roles created.");

        // -----------------------------
        // 2. Create Permissions
        // -----------------------------

        const permissions = await Permission.bulkCreate(
            [
                // File permissions
                {
                    name: "file.create",
                    description: "Upload files",
                },
                {
                    name: "file.read",
                    description: "View files",
                },
                {
                    name: "file.update",
                    description: "Update files",
                },
                {
                    name: "file.delete",
                    description: "Delete files",
                },
                {
                    name: "file.download",
                    description: "Download files",
                },

                // Folder permissions
                {
                    name: "folder.create",
                    description: "Create folders",
                },
                {
                    name: "folder.read",
                    description: "View folders",
                },
                {
                    name: "folder.update",
                    description: "Update folders",
                },
                {
                    name: "folder.delete",
                    description: "Delete folders",
                },

                // User permissions
                {
                    name: "user.create",
                    description: "Create users",
                },
                {
                    name: "user.read",
                    description: "View users",
                },
                {
                    name: "user.update",
                    description: "Update users",
                },
                {
                    name: "user.delete",
                    description: "Delete users",
                },

                // Role permissions
                {
                    name: "role.create",
                    description: "Create roles",
                },
                {
                    name: "role.read",
                    description: "View roles",
                },
                {
                    name: "role.update",
                    description: "Update roles",
                },
                {
                    name: "role.delete",
                    description: "Delete roles",
                },
            ],
            {
                ignoreDuplicates: true,
            }
        );

        console.log("Permissions created.");

        // -----------------------------
        // 3. Get all roles
        // -----------------------------

        const admin = await Role.findOne({
            where: { name: "Admin" },
        });

        const manager = await Role.findOne({
            where: { name: "Manager" },
        });

        const employee = await Role.findOne({
            where: { name: "Employee" },
        });

        // -----------------------------
        // 4. Get all permissions
        // -----------------------------

        const allPermissions = await Permission.findAll();

        // -----------------------------
        // 5. Admin gets ALL permissions
        // -----------------------------

        await RolePermission.bulkCreate(
            allPermissions.map((permission) => ({
                role_id: admin.id,
                permission_id: permission.id,
            })),
            {
                ignoreDuplicates: true,
            }
        );

        // -----------------------------
        // 6. Manager permissions
        // -----------------------------

        const managerPermissionNames = [
            "file.create",
            "file.read",
            "file.update",
            "file.delete",
            "file.download",

            "folder.create",
            "folder.read",
            "folder.update",
            "folder.delete",
        ];

        const managerPermissions = allPermissions.filter((permission) =>
            managerPermissionNames.includes(permission.name)
        );

        await RolePermission.bulkCreate(
            managerPermissions.map((permission) => ({
                role_id: manager.id,
                permission_id: permission.id,
            })),
            {
                ignoreDuplicates: true,
            }
        );

        // -----------------------------
        // 7. Employee permissions
        // -----------------------------

        const employeePermissionNames = [
            "file.read",
            "file.download",
            "folder.read",
        ];

        const employeePermissions = allPermissions.filter((permission) =>
            employeePermissionNames.includes(permission.name)
        );

        await RolePermission.bulkCreate(
            employeePermissions.map((permission) => ({
                role_id: employee.id,
                permission_id: permission.id,
            })),
            {
                ignoreDuplicates: true,
            }
        );

        console.log("Role permissions assigned.");

        console.log("✅ Database seeding completed successfully.");

        await sequelize.close();

    } catch (error) {
        console.error("❌ Database seeding failed:");
        console.error(error);

        process.exit(1);
    }
};

seedDatabase();