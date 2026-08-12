const { Sequelize } = require("sequelize");
require("dotenv").config();

console.log("DB_HOST:", process.env.DB_HOST);
console.log("DB_PORT:", process.env.DB_PORT);
console.log("DB_NAME:", process.env.DB_NAME);
console.log("DB_USER:", process.env.DB_USER);

const sequelize = new Sequelize(
    process.env.DB_NAME,
    process.env.DB_USER,
    process.env.DB_PASSWORD,
    {
        host: process.env.DB_HOST,
        port: process.env.DB_PORT,
        dialect: "mysql",
        logging: console.log,
    }
);

const connectDB = async () => {
    try {
        await sequelize.authenticate();

        console.log("✅ MySQL database connected successfully");
    } catch (error) {
        console.error("❌ Database connection failed:");
        console.error(error);
    }
};

module.exports = {
    sequelize,
    connectDB,
};