const { DataTypes } = require("sequelize");
const { sequelize } = require("../config/db");

const Folder = sequelize.define("Folder", {
    id: {
        type: DataTypes.INTEGER,
        autoIncrement: true,
        primaryKey: true,
    },

    name: {
        type: DataTypes.STRING(255),
        allowNull: false,
    },

    parent_id: {
        type: DataTypes.INTEGER,
        allowNull: true,
    },

    created_by: {
        type: DataTypes.INTEGER,
        allowNull: false,
    },
});

module.exports = Folder;