const fs = require("fs");
const path = require("path");

const { File, Folder } = require("../models");

/*
|--------------------------------------------------------------------------
| Upload File
|--------------------------------------------------------------------------
*/
const uploadFile = async (req, res) => {
    try {
        // Check if file exists
        if (!req.file) {
            return res.status(400).json({
                message: "Please select a file",
            });
        }

        const { folder_id } = req.body;

        // Check folder if provided
        if (folder_id) {
            const folder = await Folder.findByPk(folder_id);

            if (!folder) {
                // Delete uploaded file if folder doesn't exist
                try {
                    fs.unlinkSync(req.file.path);
                } catch (error) {
                    console.error("Failed to delete uploaded file:", error);
                }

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
                createdAt: file.createdAt,
            },
        });

    } catch (error) {
        console.error("File upload error:", error);

        // Delete physical file if database operation fails
        if (req.file && req.file.path) {
            try {
                if (fs.existsSync(req.file.path)) {
                    fs.unlinkSync(req.file.path);
                }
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


/*
|--------------------------------------------------------------------------
| Get All Files
|--------------------------------------------------------------------------
*/
const getFiles = async (req, res) => {
    try {
        const files = await File.findAll({
            order: [["createdAt", "DESC"]],
        });

        return res.status(200).json({
            files,
        });

    } catch (error) {
        console.error("Get files error:", error);

        return res.status(500).json({
            message: "Failed to fetch files",
        });
    }
};


/*
|--------------------------------------------------------------------------
| Get Single File
|--------------------------------------------------------------------------
*/
const getFileById = async (req, res) => {
    try {
        const { id } = req.params;

        const file = await File.findByPk(id);

        if (!file) {
            return res.status(404).json({
                message: "File not found",
            });
        }

        return res.status(200).json({
            file,
        });

    } catch (error) {
        console.error("Get file error:", error);

        return res.status(500).json({
            message: "Failed to fetch file",
        });
    }
};


/*
|--------------------------------------------------------------------------
| Rename File
|--------------------------------------------------------------------------
*/
const renameFile = async (req, res) => {
    try {
        const { id } = req.params;
        const { original_name } = req.body;

        // Validate name
        if (!original_name || !original_name.trim()) {
            return res.status(400).json({
                message: "File name is required",
            });
        }

        // Find file
        const file = await File.findByPk(id);

        if (!file) {
            return res.status(404).json({
                message: "File not found",
            });
        }

        // Update user-visible filename
        file.original_name = original_name.trim();

        await file.save();

        return res.status(200).json({
            message: "File renamed successfully",

            file: {
                id: file.id,
                original_name: file.original_name,
                stored_name: file.stored_name,
                mime_type: file.mime_type,
                size: file.size,
                folder_id: file.folder_id,
                uploaded_by: file.uploaded_by,
                updatedAt: file.updatedAt,
            },
        });

    } catch (error) {
        console.error("Rename file error:", error);

        return res.status(500).json({
            message: "Failed to rename file",
        });
    }
};


/*
|--------------------------------------------------------------------------
| Move File
|--------------------------------------------------------------------------
*/
const moveFile = async (req, res) => {
    try {
        const { id } = req.params;
        const { folder_id } = req.body;

        // Find file
        const file = await File.findByPk(id);

        if (!file) {
            return res.status(404).json({
                message: "File not found",
            });
        }

        /*
        |--------------------------------------------------------------------------
        | folder_id = null
        | Means move file to root directory
        |--------------------------------------------------------------------------
        */
        if (
            folder_id !== null &&
            folder_id !== undefined &&
            folder_id !== ""
        ) {
            const folder = await Folder.findByPk(folder_id);

            if (!folder) {
                return res.status(404).json({
                    message: "Destination folder not found",
                });
            }

            file.folder_id = folder_id;
        } else {
            // Move to root
            file.folder_id = null;
        }

        await file.save();

        return res.status(200).json({
            message: "File moved successfully",

            file: {
                id: file.id,
                original_name: file.original_name,
                folder_id: file.folder_id,
            },
        });

    } catch (error) {
        console.error("Move file error:", error);

        return res.status(500).json({
            message: "Failed to move file",
        });
    }
};


/*
|--------------------------------------------------------------------------
| Delete File
|--------------------------------------------------------------------------
*/
const deleteFile = async (req, res) => {
    try {
        const { id } = req.params;

        // Find file
        const file = await File.findByPk(id);

        if (!file) {
            return res.status(404).json({
                message: "File not found",
            });
        }

        /*
        |--------------------------------------------------------------------------
        | Delete physical file
        |--------------------------------------------------------------------------
        */
        if (file.file_path && fs.existsSync(file.file_path)) {
            try {
                fs.unlinkSync(file.file_path);
            } catch (error) {
                console.error(
                    "Failed to delete physical file:",
                    error
                );

                return res.status(500).json({
                    message: "Failed to delete physical file",
                });
            }
        }

        /*
        |--------------------------------------------------------------------------
        | Delete database record
        |--------------------------------------------------------------------------
        */
        await file.destroy();

        return res.status(200).json({
            message: "File deleted successfully",
        });

    } catch (error) {
        console.error("Delete file error:", error);

        return res.status(500).json({
            message: "Failed to delete file",
        });
    }
};


/*
|--------------------------------------------------------------------------
| Download File
|--------------------------------------------------------------------------
*/
const downloadFile = async (req, res) => {
    try {
        const { id } = req.params;

        const file = await File.findByPk(id);

        if (!file) {
            return res.status(404).json({
                message: "File not found",
            });
        }

        // Check physical file
        if (!file.file_path || !fs.existsSync(file.file_path)) {
            return res.status(404).json({
                message: "Physical file not found",
            });
        }

        const absolutePath = path.resolve(file.file_path);

        return res.download(
            absolutePath,
            file.original_name,
            (error) => {
                if (error) {
                    console.error(
                        "File download error:",
                        error
                    );
                }
            }
        );

    } catch (error) {
        console.error("Download file error:", error);

        return res.status(500).json({
            message: "Failed to download file",
        });
    }
};


/*
|--------------------------------------------------------------------------
| Export Controllers
|--------------------------------------------------------------------------
*/
module.exports = {
    uploadFile,
    getFiles,
    getFileById,
    renameFile,
    moveFile,
    deleteFile,
    downloadFile,
};