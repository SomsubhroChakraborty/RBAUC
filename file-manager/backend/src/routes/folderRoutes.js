const express = require("express");

const {
    createFolder,
    getFolders,
    getFolderById,
    getRootContents,
    getFolderContents,
    renameFolder,
    moveFolder,
    deleteFolder,
} = require("../controllers/folderController");

const authenticate = require("../middleware/authMiddleware");
const requirePermission = require("../middleware/permissionMiddleware");

const router = express.Router();


/*
|--------------------------------------------------------------------------
| Create Folder
|--------------------------------------------------------------------------
| POST /api/folders
|--------------------------------------------------------------------------
*/
router.post(
    "/",
    authenticate,
    requirePermission("folder.create"),
    createFolder
);


/*
|--------------------------------------------------------------------------
| Get All Folders
|--------------------------------------------------------------------------
| GET /api/folders
|--------------------------------------------------------------------------
*/
router.get(
    "/",
    authenticate,
    requirePermission("folder.read"),
    getFolders
);


/*
|--------------------------------------------------------------------------
| Get Root Contents
|--------------------------------------------------------------------------
| GET /api/folders/root
|--------------------------------------------------------------------------
*/
router.get(
    "/root",
    authenticate,
    requirePermission("folder.read"),
    getRootContents
);


/*
|--------------------------------------------------------------------------
| Get Folder Contents
|--------------------------------------------------------------------------
| GET /api/folders/:id/contents
|--------------------------------------------------------------------------
*/
router.get(
    "/:id/contents",
    authenticate,
    requirePermission("folder.read"),
    getFolderContents
);


/*
|--------------------------------------------------------------------------
| Get Single Folder
|--------------------------------------------------------------------------
| GET /api/folders/:id
|--------------------------------------------------------------------------
*/
router.get(
    "/:id",
    authenticate,
    requirePermission("folder.read"),
    getFolderById
);


/*
|--------------------------------------------------------------------------
| Rename Folder
|--------------------------------------------------------------------------
| PUT /api/folders/:id
|--------------------------------------------------------------------------
*/
router.put(
    "/:id",
    authenticate,
    requirePermission("folder.update"),
    renameFolder
);


/*
|--------------------------------------------------------------------------
| Move Folder
|--------------------------------------------------------------------------
| PUT /api/folders/:id/move
|--------------------------------------------------------------------------
*/
router.put(
    "/:id/move",
    authenticate,
    requirePermission("folder.update"),
    moveFolder
);


/*
|--------------------------------------------------------------------------
| Delete Folder
|--------------------------------------------------------------------------
| DELETE /api/folders/:id
|--------------------------------------------------------------------------
*/
router.delete(
    "/:id",
    authenticate,
    requirePermission("folder.delete"),
    deleteFolder
);


module.exports = router;