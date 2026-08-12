const fs = require("fs");
const path = require("path");

const { File, Folder } = require("../models");

const uploadFile = async (req, res) => {
    try {
        // Check if file exists
        if (!req.file) {
            return res.status(400).json({
                message: "Please select a file",
            });
        }

        const {
            folder_id,
        } = req.body;

        // If folder_id is provided, check folder
        if (folder_id) {
            const folder = await Folder.findByPk(folder_id);

            if (!folder) {
                // Remove uploaded file if folder doesn't exist
                fs.unlinkSync(req.file.path);

                return res.status(404).json({
                    message: "Folder not found",
                });
            }
        }

        const file = await File.create({
            original_name: req.file.originalname,
            stored_name: req.file.filename,
            file_path: req.file.path,
            mime_type: req.file.mimetype,
            size: req.file.size,
            folder_id: folder_id || null,
            uploaded_by: req.user.userId,
        });

        return res.status(201).json({
            message: "File uploaded successfully",

            file: {
                id: file.id,
                original_name: file.original_name,
                stored_name: file.stored_name,
                mime_type: file.mime_type,
                size: file.size,
                folder_id: file.folder_id,
                uploaded_by: file.uploaded_by,
            },
        });
    } catch (error) {
        console.error("File upload error:", error);

        // Delete uploaded file if database operation fails
        if (req.file && req.file.path) {
            try {
                fs.unlinkSync(req.file.path);
            } catch (deleteError) {
                console.error(
                    "Failed to delete uploaded file:",
                    deleteError
                );
            }
        }

        return res.status(500).json({
            message: "File upload failed",
        });
    }
};

module.exports = {
    uploadFile,
};