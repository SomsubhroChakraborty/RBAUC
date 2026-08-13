const express = require("express");

const {
    uploadFile,
    getFiles,
    getFileById,
    renameFile,
    moveFile,
    deleteFile,
    downloadFile,
} = require("../controllers/fileController");

const authenticate = require("../middleware/authMiddleware");
const requirePermission = require("../middleware/permissionMiddleware");
const upload = require("../config/upload");

const router = express.Router();


// Upload
router.post(
    "/upload",
    authenticate,
    requirePermission("file.create"),
    upload.single("file"),
    uploadFile
);


// List files
router.get(
    "/",
    authenticate,
    requirePermission("file.read"),
    getFiles
);


// Download
router.get(
    "/:id/download",
    authenticate,
    requirePermission("file.download"),
    downloadFile
);


// Get single file
router.get(
    "/:id",
    authenticate,
    requirePermission("file.read"),
    getFileById
);


// Rename
router.put(
    "/:id",
    authenticate,
    requirePermission("file.update"),
    renameFile
);


// Move
router.put(
    "/:id/move",
    authenticate,
    requirePermission("file.update"),
    moveFile
);


// Delete
router.delete(
    "/:id",
    authenticate,
    requirePermission("file.delete"),
    deleteFile
);

module.exports = router;