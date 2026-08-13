const { Folder, File } = require("../models");

/*
|--------------------------------------------------------------------------
| Create Folder
|--------------------------------------------------------------------------
*/
const createFolder = async (req, res) => {
    try {
        const { name, parent_id } = req.body;

        if (!name || !name.trim()) {
            return res.status(400).json({
                message: "Folder name is required",
            });
        }

        // Check parent folder if provided
        if (parent_id) {
            const parentFolder = await Folder.findByPk(parent_id);

            if (!parentFolder) {
                return res.status(404).json({
                    message: "Parent folder not found",
                });
            }
        }

        const folder = await Folder.create({
            name: name.trim(),
            parent_id: parent_id || null,
            created_by: req.user.userId,
        });

        return res.status(201).json({
            message: "Folder created successfully",

            folder: {
                id: folder.id,
                name: folder.name,
                parent_id: folder.parent_id,
                created_by: folder.created_by,
                createdAt: folder.createdAt,
            },
        });
    } catch (error) {
        console.error("Create folder error:", error);

        return res.status(500).json({
            message: "Failed to create folder",
        });
    }
};


/*
|--------------------------------------------------------------------------
| Get All Folders
|--------------------------------------------------------------------------
*/
const getFolders = async (req, res) => {
    try {
        const folders = await Folder.findAll({
            order: [["name", "ASC"]],
        });

        return res.status(200).json({
            folders,
        });
    } catch (error) {
        console.error("Get folders error:", error);

        return res.status(500).json({
            message: "Failed to fetch folders",
        });
    }
};


/*
|--------------------------------------------------------------------------
| Get Single Folder
|--------------------------------------------------------------------------
*/
const getFolderById = async (req, res) => {
    try {
        const { id } = req.params;

        const folder = await Folder.findByPk(id);

        if (!folder) {
            return res.status(404).json({
                message: "Folder not found",
            });
        }

        return res.status(200).json({
            folder,
        });
    } catch (error) {
        console.error("Get folder error:", error);

        return res.status(500).json({
            message: "Failed to fetch folder",
        });
    }
};


/*
|--------------------------------------------------------------------------
| Get Root Contents
|--------------------------------------------------------------------------
*/
const getRootContents = async (req, res) => {
    try {
        // Folders without a parent
        const folders = await Folder.findAll({
            where: {
                parent_id: null,
            },
            order: [["name", "ASC"]],
        });

        // Files without a folder
        const files = await File.findAll({
            where: {
                folder_id: null,
            },
            order: [["original_name", "ASC"]],
        });

        return res.status(200).json({
            folder: {
                id: null,
                name: "Root",
                parent_id: null,
            },

            folders,

            files,
        });
    } catch (error) {
        console.error("Get root contents error:", error);

        return res.status(500).json({
            message: "Failed to fetch root contents",
        });
    }
};


/*
|--------------------------------------------------------------------------
| Get Folder Contents
|--------------------------------------------------------------------------
*/
const getFolderContents = async (req, res) => {
    try {
        const { id } = req.params;

        const folder = await Folder.findByPk(id);

        if (!folder) {
            return res.status(404).json({
                message: "Folder not found",
            });
        }

        // Child folders
        const folders = await Folder.findAll({
            where: {
                parent_id: id,
            },
            order: [["name", "ASC"]],
        });

        // Files inside folder
        const files = await File.findAll({
            where: {
                folder_id: id,
            },
            order: [["original_name", "ASC"]],
        });

        return res.status(200).json({
            folder: {
                id: folder.id,
                name: folder.name,
                parent_id: folder.parent_id,
            },

            folders,

            files,
        });
    } catch (error) {
        console.error("Get folder contents error:", error);

        return res.status(500).json({
            message: "Failed to fetch folder contents",
        });
    }
};


/*
|--------------------------------------------------------------------------
| Rename Folder
|--------------------------------------------------------------------------
*/
const renameFolder = async (req, res) => {
    try {
        const { id } = req.params;
        const { name } = req.body;

        if (!name || !name.trim()) {
            return res.status(400).json({
                message: "Folder name is required",
            });
        }

        const folder = await Folder.findByPk(id);

        if (!folder) {
            return res.status(404).json({
                message: "Folder not found",
            });
        }

        folder.name = name.trim();

        await folder.save();

        return res.status(200).json({
            message: "Folder renamed successfully",

            folder: {
                id: folder.id,
                name: folder.name,
                parent_id: folder.parent_id,
                created_by: folder.created_by,
            },
        });
    } catch (error) {
        console.error("Rename folder error:", error);

        return res.status(500).json({
            message: "Failed to rename folder",
        });
    }
};


/*
|--------------------------------------------------------------------------
| Move Folder
|--------------------------------------------------------------------------
*/
const moveFolder = async (req, res) => {
    try {
        const { id } = req.params;
        const { parent_id } = req.body;

        const folder = await Folder.findByPk(id);

        if (!folder) {
            return res.status(404).json({
                message: "Folder not found",
            });
        }

        // Move to root
        if (
            parent_id === null ||
            parent_id === undefined ||
            parent_id === ""
        ) {
            folder.parent_id = null;

            await folder.save();

            return res.status(200).json({
                message: "Folder moved to root successfully",

                folder: {
                    id: folder.id,
                    name: folder.name,
                    parent_id: folder.parent_id,
                },
            });
        }

        // Cannot move folder into itself
        if (Number(parent_id) === Number(id)) {
            return res.status(400).json({
                message: "A folder cannot be its own parent",
            });
        }

        // Check destination
        const parentFolder = await Folder.findByPk(parent_id);

        if (!parentFolder) {
            return res.status(404).json({
                message: "Destination folder not found",
            });
        }

        folder.parent_id = parent_id;

        await folder.save();

        return res.status(200).json({
            message: "Folder moved successfully",

            folder: {
                id: folder.id,
                name: folder.name,
                parent_id: folder.parent_id,
            },
        });
    } catch (error) {
        console.error("Move folder error:", error);

        return res.status(500).json({
            message: "Failed to move folder",
        });
    }
};


/*
|--------------------------------------------------------------------------
| Delete Folder
|--------------------------------------------------------------------------
*/
const deleteFolder = async (req, res) => {
    try {
        const { id } = req.params;

        const folder = await Folder.findByPk(id);

        if (!folder) {
            return res.status(404).json({
                message: "Folder not found",
            });
        }

        // Check child folders
        const childFolders = await Folder.count({
            where: {
                parent_id: id,
            },
        });

        if (childFolders > 0) {
            return res.status(400).json({
                message:
                    "Cannot delete folder because it contains subfolders",
            });
        }

        // Check files
        const fileCount = await File.count({
            where: {
                folder_id: id,
            },
        });

        if (fileCount > 0) {
            return res.status(400).json({
                message:
                    "Cannot delete folder because it contains files",
            });
        }

        await folder.destroy();

        return res.status(200).json({
            message: "Folder deleted successfully",
        });
    } catch (error) {
        console.error("Delete folder error:", error);

        return res.status(500).json({
            message: "Failed to delete folder",
        });
    }
};


/*
|--------------------------------------------------------------------------
| Export
|--------------------------------------------------------------------------
*/
module.exports = {
    createFolder,
    getFolders,
    getFolderById,
    getRootContents,
    getFolderContents,
    renameFolder,
    moveFolder,
    deleteFolder,
};