const express = require("express");

const {
    uploadFile,
} = require("../controllers/fileController");

const authenticate = require("../middleware/authMiddleware");

const requirePermission = require("../middleware/permissionMiddleware");

const upload = require("../config/upload");

const router = express.Router();

router.post(
    "/upload",
    authenticate,
    requirePermission("file.create"),
    upload.single("file"),
    uploadFile
);

module.exports = router;