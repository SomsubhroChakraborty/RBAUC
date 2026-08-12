const express = require("express");

const {
    register,
    login,
} = require("../controllers/authController");

const authenticate = require("../middleware/authMiddleware");
const requirePermission = require("../middleware/permissionMiddleware");
const router = express.Router();

router.post("/register", register);

router.post("/login", login);

router.get("/me", authenticate, (req, res) => {
    res.json({
        message: "You are authenticated",
        user: req.user,
    });
});

router.get(
    "/test-file-read",
    authenticate,
    requirePermission("file.read"),
    (req, res) => {
        res.json({
            message: "You have file.read permission",
        });
    }
);

router.delete(
    "/test-file-delete",
    authenticate,
    requirePermission("file.delete"),
    (req, res) => {
        res.json({
            message: "You have file.delete permission",
        });
    }
);

module.exports = router;