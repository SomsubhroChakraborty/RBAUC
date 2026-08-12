const express = require("express");

const {
    createFolder,
    getFolders,
    getFolderContents,
} = require("../controllers/folderController");

const authenticate = require("../middleware/authMiddleware");
const requirePermission = require("../middleware/permissionMiddleware");

const router = express.Router();

router.post(
    "/",
    authenticate,
    requirePermission("folder.create"),
    createFolder
);

router.get(
    "/",
    authenticate,
    requirePermission("folder.read"),
    getFolders
);

router.get(
    "/:id/contents",
    authenticate,
    requirePermission("folder.read"),
    getFolderContents
);

module.exports = router;