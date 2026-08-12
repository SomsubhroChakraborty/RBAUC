const { DataTypes } = require("sequelize");
const { sequelize } = require("../config/db");

const File = sequelize.define(
    "File",
    {
        id: {
            type: DataTypes.INTEGER,
            autoIncrement: true,
            primaryKey: true,
        },

        original_name: {
            type: DataTypes.STRING(255),
            allowNull: false,
        },

        stored_name: {
            type: DataTypes.STRING(255),
            allowNull: false,
            unique: true,
        },

        file_path: {
            type: DataTypes.STRING(500),
            allowNull: false,
        },

        mime_type: {
            type: DataTypes.STRING(100),
            allowNull: true,
        },

        size: {
            type: DataTypes.BIGINT,
            allowNull: false,
        },

        folder_id: {
            type: DataTypes.INTEGER,
            allowNull: true,
        },

        uploaded_by: {
            type: DataTypes.INTEGER,
            allowNull: false,
        },
    },
    {
        tableName: "files",
        timestamps: true,
    }
);

module.exports = File;