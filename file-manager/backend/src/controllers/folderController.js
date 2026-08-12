const { Folder, File } = require("../models");

const createFolder = async (req, res) => {
    try {
        const { name, parent_id } = req.body;

        if (!name || !name.trim()) {
            return res.status(400).json({
                message: "Folder name is required",
            });
        }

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

        res.status(201).json({
            message: "Folder created successfully",
            folder: {
                id: folder.id,
                name: folder.name,
                parent_id: folder.parent_id,
                created_by: folder.created_by,
            },
        });
    } catch (error) {
        console.error("Create folder error:", error);

        res.status(500).json({
            message: "Failed to create folder",
        });
    }
};


const getFolders = async (req, res) => {
    try {
        const folders = await Folder.findAll({
            order: [["name", "ASC"]],
        });

        res.status(200).json({
            folders,
        });
    } catch (error) {
        console.error("Get folders error:", error);

        res.status(500).json({
            message: "Failed to fetch folders",
        });
    }
};
const getFolderContents = async (req, res) => {
    try {
        const { id } = req.params;

        const folder = await Folder.findByPk(id);

        if (!folder) {
            return res.status(404).json({
                message: "Folder not found",
            });
        }

        const folders = await Folder.findAll({
            where: {
                parent_id: id,
            },
            order: [["name", "ASC"]],
        });

        const files = await File.findAll({
            where: {
                folder_id: id,
            },
            attributes: [
                "id",
                "original_name",
                "mime_type",
                "size",
                "folder_id",
                "uploaded_by",
                "createdAt",
            ],
            order: [["original_name", "ASC"]],
        });

        res.status(200).json({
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

        res.status(500).json({
            message: "Failed to fetch folder contents",
        });
    }
};


module.exports = {
    createFolder,
    getFolders,
    getFolderContents,
};