const User = require("./User");
const Role = require("./Role");
const Permission = require("./Permission");
const RolePermission = require("./RolePermission");
const Folder = require("./Folder");
const File = require("./File");

User.belongsTo(Role, {
    foreignKey: "role_id",
    as: "role",
});

Role.hasMany(User, {
    foreignKey: "role_id",
    as: "users",
});


Role.belongsToMany(Permission, {
    through: RolePermission,
    foreignKey: "role_id",
    otherKey: "permission_id",
    as: "permissions",
});

Permission.belongsToMany(Role, {
    through: RolePermission,
    foreignKey: "permission_id",
    otherKey: "role_id",
    as: "roles",
});



User.hasMany(Folder, {
    foreignKey: "created_by",
    as: "folders",
});

Folder.belongsTo(User, {
    foreignKey: "created_by",
    as: "creator",
});



User.hasMany(File, {
    foreignKey: "uploaded_by",
    as: "uploadedFiles",
});

File.belongsTo(User, {
    foreignKey: "uploaded_by",
    as: "uploader",
});


Folder.hasMany(File, {
    foreignKey: "folder_id",
    as: "files",
});

File.belongsTo(Folder, {
    foreignKey: "folder_id",
    as: "folder",
});

Folder.hasMany(Folder, {
    foreignKey: "parent_id",
    as: "subfolders",
});

Folder.belongsTo(Folder, {
    foreignKey: "parent_id",
    as: "parent",
});

module.exports = {
    User,
    Role,
    Permission,
    RolePermission,
    Folder,
    File,
};