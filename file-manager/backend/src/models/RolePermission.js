const { DataTypes } = require("sequelize");
const { sequelize } = require("../config/db");

const RolePermission = sequelize.define(
    "RolePermission",
    {
        id: {
            type: DataTypes.INTEGER,
            autoIncrement: true,
            primaryKey: true,
        },

        role_id: {
            type: DataTypes.INTEGER,
            allowNull: false,
        },

        permission_id: {
            type: DataTypes.INTEGER,
            allowNull: false,
        },
    },
    {
        tableName: "role_permissions",
        timestamps: false,
    }
);

module.exports = RolePermission;