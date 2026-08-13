const express = require("express");
const cors = require("cors");
const path = require("path");

require("dotenv").config();

const { connectDB, sequelize } = require("./config/db");

require("./models");

const authRoutes = require("./routes/authRoutes");
const fileRoutes = require("./routes/fileRoutes");
const folderRoutes = require("./routes/folderRoutes");

const app = express();

app.use(cors());
app.use(express.json());


// Serve uploaded files
app.use(
    "/uploads",
    express.static(
        path.join(__dirname, "../uploads")
    )
);


// Routes
app.use("/api/auth", authRoutes);
app.use("/api/files", fileRoutes);
app.use("/api/folders", folderRoutes);
app.get("/", (req, res) => {
    res.json({
        message: "File Manager API is running",
    });
});

const PORT = process.env.PORT || 5000;

const startServer = async () => {
    try {

        await connectDB();

        await sequelize.sync();

        console.log(
            "Database tables synchronized successfully"
        );

        app.listen(PORT, () => {
            console.log(
                `Server running on port ${PORT}`
            );
        });

    } catch (error) {

        console.error(
            "Server startup failed:",
            error.message
        );

    }
};

startServer();