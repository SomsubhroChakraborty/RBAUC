import { useCallback, useEffect, useRef, useState } from "react";
import {
  Folder,
  File as FileIcon,
  FileText,
  Image as ImageIcon,
  Video,
  Music,
  Archive,
  Home,
  Upload,
  FolderPlus,
  RefreshCw,
  LogOut,
  ChevronRight,
  Search,
  MoreVertical,
  Pencil,
  Trash2,
  X,
  Download,
  Loader2,
  Terminal,
} from "lucide-react";

const API_URL = import.meta.env?.VITE_API_URL || "http://localhost:5000";

// ============================================================
// THEME — Professional dark + restrained phosphor accent
// ============================================================
const ACCENT = "#34d399"; // softer, more professional green
const ACCENT_DIM = "rgba(52, 211, 153, 0.12)";
const ACCENT_BORDER = "rgba(52, 211, 153, 0.25)";

const getToken = () => localStorage.getItem("token");

const getUser = () => {
  try {
    return JSON.parse(localStorage.getItem("user") || "{}");
  } catch {
    return {};
  }
};

const formatBytes = (bytes = 0) => {
  if (!bytes) return "0 KB";
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

const iconFor = (mimeType = "") => {
  if (mimeType.startsWith("image/")) return ImageIcon;
  if (mimeType === "application/pdf") return FileText;
  if (mimeType.includes("zip") || mimeType.includes("compressed")) return Archive;
  if (mimeType.startsWith("video/")) return Video;
  if (mimeType.startsWith("audio/")) return Music;
  return FileIcon;
};

async function apiFetch(path, options = {}) {
  const token = getToken();
  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      ...(options.body instanceof FormData
        ? {}
        : { "Content-Type": "application/json" }),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });

  let data = {};
  try {
    data = await response.json();
  } catch {
    // some endpoints may return no body
  }

  if (!response.ok) {
    if (response.status === 401) {
      localStorage.removeItem("token");
      localStorage.removeItem("user");
      window.location.href = "/login";
      throw new Error("Session expired. Redirecting to login...");
    }
    if (response.status === 403) {
      throw new Error(data.message || "You do not have permission to perform this action.");
    }
    if (response.status === 404) {
      throw new Error(data.message || "The item you're looking for could not be found.");
    }
    if (response.status === 409) {
      throw new Error(data.message || "This action conflicts with the current state.");
    }
    if (response.status === 422) {
      throw new Error(data.message || "Please check your input and try again.");
    }
    if (response.status >= 500) {
      throw new Error(data.message || "Something went wrong on the server. Please try again.");
    }
    throw new Error(data.message || `Request failed (${response.status})`);
  }

  return data;
}

function uploadWithProgress({ url, token, formData, onProgress }) {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", url);
    xhr.setRequestHeader("Authorization", `Bearer ${token}`);

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) {
        onProgress(Math.round((event.loaded / event.total) * 100));
      }
    };

    xhr.onload = () => {
      let data = {};
      try {
        data = JSON.parse(xhr.responseText);
      } catch {
        // ignore
      }
      if (xhr.status >= 200 && xhr.status < 300) {
        resolve(data);
      } else {
        reject(new Error(data.message || `Upload failed (${xhr.status})`));
      }
    };

    xhr.onerror = () => reject(new Error("Network error during upload"));
    xhr.send(formData);
  });
}

// ============================================================
// COMPONENT
// ============================================================

const FileManager = () => {
  const [folders, setFolders] = useState([]);
  const [files, setFiles] = useState([]);
  const [currentFolder, setCurrentFolder] = useState(null);
  const [breadcrumbs, setBreadcrumbs] = useState([{ id: null, name: "My Files" }]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");

  const [search, setSearch] = useState("");

  const [showCreateFolder, setShowCreateFolder] = useState(false);
  const [folderName, setFolderName] = useState("");
  const [creatingFolder, setCreatingFolder] = useState(false);

  const [renameTarget, setRenameTarget] = useState(null);
  const [renameValue, setRenameValue] = useState("");
  const [renaming, setRenaming] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const [uploads, setUploads] = useState([]);
  const [isDraggingOver, setIsDraggingOver] = useState(false);
  const dragCounter = useRef(0);

  const [previewFile, setPreviewFile] = useState(null);
  const [openMenuId, setOpenMenuId] = useState(null);

  const user = getUser();

  const getFileUrl = (file) => `${API_URL}/uploads/${file.stored_name}`;

  const showToast = (message) => {
    setToast(message);
    window.clearTimeout(showToast._t);
    showToast._t = window.setTimeout(() => setToast(""), 3000);
  };

  // ========================================================
  // FETCH CONTENTS
  // ========================================================

  const fetchContents = useCallback(async (folderId) => {
    setLoading(true);
    setError("");

    try {
      const path = folderId
        ? `/api/folders/${folderId}/contents`
        : `/api/folders/root`;

      const data = await apiFetch(path);

      setFolders(data.folders || []);
      setFiles(data.files || []);

      return data;
    } catch (err) {
      console.error(err);
      setError(err.message || "Failed to load files");
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  const goToRoot = useCallback(async () => {
    const data = await fetchContents(null);
    if (!data) return;

    setCurrentFolder(null);
    setBreadcrumbs([{ id: null, name: "My Files" }]);
  }, [fetchContents]);

  const openFolder = useCallback(
    async (folder) => {
      const data = await fetchContents(folder.id);
      if (!data) return;

      setCurrentFolder(folder);
      setBreadcrumbs((previous) => {
        const existingIndex = previous.findIndex((item) => item.id === folder.id);
        if (existingIndex !== -1) return previous.slice(0, existingIndex + 1);
        return [...previous, { id: folder.id, name: folder.name }];
      });
    },
    [fetchContents]
  );

  const navigateBreadcrumb = async (breadcrumb, index) => {
    if (breadcrumb.id === null) {
      await goToRoot();
      return;
    }

    const data = await fetchContents(breadcrumb.id);
    if (!data) return;

    setCurrentFolder({ id: breadcrumb.id, name: breadcrumb.name });
    setBreadcrumbs(breadcrumbs.slice(0, index + 1));
  };

  const refresh = () => fetchContents(currentFolder?.id ?? null);

  useEffect(() => {
    goToRoot();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const closeMenu = () => setOpenMenuId(null);
    window.addEventListener("click", closeMenu);
    return () => window.removeEventListener("click", closeMenu);
  }, []);

  // ========================================================
  // CREATE FOLDER
  // ========================================================

  const createFolder = async (e) => {
    e.preventDefault();
    if (!folderName.trim()) return;

    setCreatingFolder(true);
    setError("");

    try {
      await apiFetch(`/api/folders`, {
        method: "POST",
        body: JSON.stringify({
          name: folderName.trim(),
          parent_id: currentFolder?.id || null,
        }),
      });

      setFolderName("");
      setShowCreateFolder(false);
      showToast("Folder created");
      await refresh();
    } catch (err) {
      console.error(err);
      setError(err.message || "Failed to create folder");
    } finally {
      setCreatingFolder(false);
    }
  };

  // ========================================================
  // UPLOAD
  // ========================================================

  const uploadFiles = async (fileList) => {
    const selected = Array.from(fileList || []);
    if (selected.length === 0) return;

    const token = getToken();

    const jobs = selected.map((file) => ({
      id: `${file.name}-${file.size}-${Date.now()}-${Math.random()}`,
      name: file.name,
      progress: 0,
      status: "uploading",
      file,
    }));

    setUploads((prev) => [...prev, ...jobs]);

    for (const job of jobs) {
      const formData = new FormData();
      formData.append("file", job.file);
      if (currentFolder?.id) formData.append("folder_id", currentFolder.id);

      try {
        await uploadWithProgress({
          url: `${API_URL}/api/files/upload`,
          token,
          formData,
          onProgress: (progress) => {
            setUploads((prev) =>
              prev.map((u) => (u.id === job.id ? { ...u, progress } : u))
            );
          },
        });

        setUploads((prev) =>
          prev.map((u) =>
            u.id === job.id ? { ...u, status: "done", progress: 100 } : u
          )
        );
      } catch (err) {
        console.error(err);
        setUploads((prev) =>
          prev.map((u) => (u.id === job.id ? { ...u, status: "error" } : u))
        );
        setError(err.message || `Failed to upload ${job.name}`);
      }
    }

    await refresh();

    window.setTimeout(() => {
      setUploads((prev) => prev.filter((u) => u.status === "uploading"));
    }, 2500);
  };

  const handleUploadInput = (e) => {
    uploadFiles(e.target.files);
    e.target.value = "";
  };

  const handleDrop = (e) => {
    e.preventDefault();
    dragCounter.current = 0;
    setIsDraggingOver(false);
    if (e.dataTransfer.files?.length) uploadFiles(e.dataTransfer.files);
  };

  const handleDragEnter = (e) => {
    e.preventDefault();
    dragCounter.current += 1;
    setIsDraggingOver(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    dragCounter.current -= 1;
    if (dragCounter.current <= 0) setIsDraggingOver(false);
  };

  // ========================================================
  // RENAME
  // ========================================================

  const openRename = (type, item) => {
    setOpenMenuId(null);
    setRenameTarget({
      type,
      id: item.id,
      name: type === "file" ? item.original_name : item.name,
    });
    setRenameValue(type === "file" ? item.original_name : item.name);
  };

  const submitRename = async (e) => {
    e.preventDefault();
    if (!renameTarget || !renameValue.trim()) return;

    setRenaming(true);
    setError("");

    try {
      const endpoint =
        renameTarget.type === "file"
          ? `/api/files/${renameTarget.id}`
          : `/api/folders/${renameTarget.id}`;

      const key = renameTarget.type === "file" ? "original_name" : "name";

      await apiFetch(endpoint, {
        method: "PUT",
        body: JSON.stringify({ [key]: renameValue.trim() }),
      });

      showToast("Renamed");
      setRenameTarget(null);
      await refresh();
    } catch (err) {
      console.error(err);
      setError(err.message || "Failed to rename");
    } finally {
      setRenaming(false);
    }
  };

  // ========================================================
  // DELETE
  // ========================================================

  const confirmDelete = (type, item) => {
    setOpenMenuId(null);
    setDeleteTarget({
      type,
      id: item.id,
      name: type === "file" ? item.original_name : item.name,
    });
  };

  const submitDelete = async () => {
    if (!deleteTarget) return;

    setDeleting(true);
    setError("");

    try {
      const endpoint =
        deleteTarget.type === "file"
          ? `/api/files/${deleteTarget.id}`
          : `/api/folders/${deleteTarget.id}`;

      await apiFetch(endpoint, { method: "DELETE" });

      showToast(`Deleted "${deleteTarget.name}"`);
      setDeleteTarget(null);
      await refresh();
    } catch (err) {
      console.error(err);
      setError(err.message || "Failed to delete");
    } finally {
      setDeleting(false);
    }
  };

  // ========================================================
  // OPEN FILE / DOWNLOAD / LOGOUT
  // ========================================================

  const downloadFile = async (file) => {
    try {
      const token = getToken();
      const response = await fetch(`${API_URL}/api/files/${file.id}/download`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!response.ok) {
        if (response.status === 401) {
          localStorage.removeItem("token");
          localStorage.removeItem("user");
          window.location.href = "/login";
          return;
        }
        let message = `Download failed (${response.status})`;
        try {
          const data = await response.json();
          message = data.message || message;
        } catch {
          // not JSON
        }
        throw new Error(message);
      }

      const blob = await response.blob();
      const objectUrl = URL.createObjectURL(blob);

      const link = document.createElement("a");
      link.href = objectUrl;
      link.download = file.original_name;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(objectUrl);
    } catch (err) {
      console.error(err);
      setError(err.message || "Failed to download file");
    }
  };

  const openFile = (file) => {
    const fileUrl = getFileUrl(file);
    if (file.mime_type?.startsWith("image/")) {
      setPreviewFile({ ...file, url: fileUrl });
      return;
    }
    window.open(fileUrl, "_blank", "noopener,noreferrer");
  };

  const logout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    window.location.href = "/login";
  };

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key !== "Escape") return;
      if (previewFile) setPreviewFile(null);
      else if (deleteTarget) setDeleteTarget(null);
      else if (renameTarget) setRenameTarget(null);
      else if (showCreateFolder) setShowCreateFolder(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [previewFile, deleteTarget, renameTarget, showCreateFolder]);

  // ========================================================
  // SEARCH
  // ========================================================

  const q = search.trim().toLowerCase();
  const filteredFolders = folders.filter((f) => f.name?.toLowerCase().includes(q));
  const filteredFiles = files.filter((f) => f.original_name?.toLowerCase().includes(q));

  return (
    <div
      className="min-h-screen bg-[#0c0f12] text-[#e2e8f0]"
      onDragEnter={handleDragEnter}
      onDragOver={(e) => e.preventDefault()}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      {/* MOBILE HEADER */}
      <div className="flex items-center justify-between border-b border-[#1e2530] bg-[#11151b] px-5 py-4 lg:hidden">
        <div className="flex items-center gap-2.5">
          <div
            className="flex h-8 w-8 items-center justify-center rounded-lg"
            style={{ backgroundColor: ACCENT_DIM }}
          >
            <Terminal size={16} style={{ color: ACCENT }} />
          </div>
          <h1 className="text-lg font-semibold tracking-tight text-white">
            File Manager
          </h1>
        </div>
      </div>

      <div className="flex min-h-screen">
        {/* SIDEBAR */}
        <aside className="hidden w-64 shrink-0 border-r border-[#1e2530] bg-[#11151b] lg:block">
          <div className="flex h-full flex-col">
            <div className="border-b border-[#1e2530] px-5 py-5">
              <div className="flex items-center gap-2.5">
                <div
                  className="flex h-9 w-9 items-center justify-center rounded-lg"
                  style={{ backgroundColor: ACCENT_DIM }}
                >
                  <Terminal size={18} style={{ color: ACCENT }} />
                </div>
                <div>
                  <h1 className="text-base font-semibold tracking-tight text-white">
                    File Manager
                  </h1>
                  <p className="text-[11px] font-medium tracking-wide text-[#64748b]">
                    STORAGE
                  </p>
                </div>
              </div>
            </div>

            <nav className="flex-1 p-3">
              <button
                onClick={goToRoot}
                className="mb-1 flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm font-medium transition"
                style={{
                  backgroundColor: ACCENT_DIM,
                  color: ACCENT,
                  border: `1px solid ${ACCENT_BORDER}`,
                }}
              >
                <Home size={17} />
                <span>My Files</span>
              </button>
            </nav>

            <div className="border-t border-[#1e2530] p-4">
              <div className="flex items-center gap-3">
                <div
                  className="flex h-9 w-9 items-center justify-center rounded-full text-sm font-semibold text-[#0c0f12]"
                  style={{ backgroundColor: ACCENT }}
                >
                  {(user.name || "U").charAt(0).toUpperCase()}
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-white">
                    {user.name || "User"}
                  </p>
                  <p className="truncate text-xs text-[#64748b]">
                    {user.email || ""}
                  </p>
                </div>
              </div>

              <button
                onClick={logout}
                className="mt-4 flex w-full items-center justify-center gap-2 rounded-lg border border-[#1e2530] bg-[#161b22] px-3 py-2 text-sm text-[#94a3b8] transition hover:border-[#2a3441] hover:text-[#e2e8f0]"
              >
                <LogOut size={15} />
                Logout
              </button>
            </div>
          </div>
        </aside>

        {/* MAIN */}
        <main className="flex-1 min-w-0">
          {/* Desktop header */}
          <header className="hidden items-center justify-between border-b border-[#1e2530] bg-[#11151b] px-8 py-4 lg:flex">
            <div>
              <h2 className="text-xl font-semibold tracking-tight text-white">
                {currentFolder ? currentFolder.name : "My Files"}
              </h2>
              <p className="mt-0.5 text-sm text-[#64748b]">
                Manage your files and folders
              </p>
            </div>

            <div className="flex items-center gap-2.5">
              <button
                onClick={() => setShowCreateFolder(true)}
                className="flex items-center gap-2 rounded-lg border border-[#1e2530] bg-[#161b22] px-3.5 py-2 text-sm font-medium text-[#e2e8f0] transition hover:border-[#2a3441] hover:bg-[#1a2029]"
              >
                <FolderPlus size={16} />
                New Folder
              </button>

              <label
                className="flex cursor-pointer items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium text-[#0c0f12] transition hover:brightness-110"
                style={{ backgroundColor: ACCENT }}
              >
                <Upload size={16} />
                Upload
                <input type="file" hidden multiple onChange={handleUploadInput} />
              </label>

              <button
                onClick={refresh}
                aria-label="Refresh"
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#1e2530] bg-[#161b22] text-[#94a3b8] transition hover:border-[#2a3441] hover:text-[#e2e8f0]"
              >
                <RefreshCw size={16} />
              </button>
            </div>
          </header>

          {/* Mobile actions */}
          <div className="flex items-center justify-between border-b border-[#1e2530] bg-[#11151b] px-5 py-3.5 lg:hidden">
            <div>
              <h2 className="text-lg font-semibold text-white">
                {currentFolder ? currentFolder.name : "My Files"}
              </h2>
              <p className="text-xs text-[#64748b]">Manage your files</p>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => setShowCreateFolder(true)}
                aria-label="New folder"
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#1e2530] text-[#94a3b8]"
              >
                <FolderPlus size={16} />
              </button>

              <label
                className="flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-[#0c0f12]"
                style={{ backgroundColor: ACCENT }}
              >
                <Upload size={15} />
                Upload
                <input type="file" hidden multiple onChange={handleUploadInput} />
              </label>
            </div>
          </div>

          <div className="p-5 sm:p-7">
            {error && (
              <div className="mb-5 flex items-start justify-between gap-3 rounded-xl border border-[#7f1d1d]/40 bg-[#1c1214] px-4 py-3 text-sm text-[#fca5a5]">
                <span>{error}</span>
                <button
                  onClick={() => setError("")}
                  aria-label="Dismiss error"
                  className="shrink-0 text-[#fca5a5]/70 hover:text-[#fca5a5]"
                >
                  <X size={16} />
                </button>
              </div>
            )}

            {/* Search */}
            <div className="mb-5">
              <div className="relative max-w-md">
                <Search
                  size={17}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#64748b]"
                />
                <input
                  type="text"
                  placeholder="Search files and folders..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full rounded-xl border border-[#1e2530] bg-[#161b22] py-2.5 pl-10 pr-4 text-sm text-[#e2e8f0] outline-none placeholder:text-[#64748b] transition focus:border-[#34d399]/40 focus:ring-2 focus:ring-[#34d399]/15"
                />
              </div>
            </div>

            {/* Breadcrumb */}
            <div className="mb-6 flex items-center gap-1.5 overflow-x-auto rounded-xl border border-[#1e2530] bg-[#161b22] px-3.5 py-2 font-mono text-[13px]">
              <span style={{ color: ACCENT }} className="font-medium">
                $
              </span>
              {breadcrumbs.map((breadcrumb, index) => (
                <div
                  key={breadcrumb.id ?? "root"}
                  className="flex shrink-0 items-center"
                >
                  {index > 0 && (
                    <ChevronRight size={13} className="mx-0.5 text-[#3f4b5a]" />
                  )}
                  <button
                    onClick={() => navigateBreadcrumb(breadcrumb, index)}
                    className={`rounded px-1.5 py-0.5 transition ${
                      index === breadcrumbs.length - 1
                        ? "font-semibold"
                        : "text-[#94a3b8] hover:text-[#e2e8f0]"
                    }`}
                    style={
                      index === breadcrumbs.length - 1
                        ? { color: ACCENT }
                        : undefined
                    }
                  >
                    {index === 0 ? "~" : breadcrumb.name}
                  </button>
                </div>
              ))}
              <span
                className="ml-1 inline-block h-3.5 w-1.5 animate-pulse rounded-sm"
                style={{ backgroundColor: `${ACCENT}66` }}
              />
            </div>

            {/* Upload tray */}
            {uploads.length > 0 && (
              <div className="mb-6 space-y-2.5 rounded-xl border border-[#1e2530] bg-[#161b22] p-4">
                {uploads.map((u) => (
                  <div key={u.id} className="flex items-center gap-3 text-sm">
                    {u.status === "uploading" && (
                      <Loader2
                        size={15}
                        className="shrink-0 animate-spin"
                        style={{ color: ACCENT }}
                      />
                    )}
                    {u.status === "done" && (
                      <span className="shrink-0 text-sm" style={{ color: ACCENT }}>
                        ✓
                      </span>
                    )}
                    {u.status === "error" && (
                      <span className="shrink-0 text-[#f87171]">✕</span>
                    )}

                    <span className="min-w-0 flex-1 truncate text-[#e2e8f0]">
                      {u.name}
                    </span>

                    <div className="h-1.5 w-24 overflow-hidden rounded-full bg-[#1e2530]">
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{
                          width: `${u.progress}%`,
                          backgroundColor:
                            u.status === "error" ? "#f87171" : ACCENT,
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}

            {loading ? (
              <div className="flex min-h-[280px] flex-col items-center justify-center">
                <RefreshCw
                  size={28}
                  className="animate-spin"
                  style={{ color: ACCENT }}
                />
                <p className="mt-3 text-sm text-[#64748b]">Loading files...</p>
              </div>
            ) : (
              <>
                {/* FOLDERS */}
                <section className="mb-8">
                  <h3 className="mb-3.5 text-sm font-semibold uppercase tracking-wider text-[#94a3b8]">
                    Folders
                  </h3>

                  {filteredFolders.length > 0 ? (
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                      {filteredFolders.map((folder) => (
                        <div
                          key={folder.id}
                          role="button"
                          tabIndex={0}
                          onDoubleClick={() => openFolder(folder)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter" || e.key === " ")
                              openFolder(folder);
                          }}
                          className="group relative cursor-pointer rounded-xl border border-[#1e2530] bg-[#161b22] p-4 transition hover:border-[#2a3441] hover:bg-[#1a2029] focus:outline-none focus:ring-2 focus:ring-[#34d399]/30"
                        >
                          <button
                            type="button"
                            aria-label={`More options for ${folder.name}`}
                            onClick={(e) => {
                              e.stopPropagation();
                              setOpenMenuId(
                                openMenuId === `f-${folder.id}`
                                  ? null
                                  : `f-${folder.id}`
                              );
                            }}
                            className="absolute right-2.5 top-2.5 rounded-md p-1.5 text-[#64748b] opacity-0 transition hover:bg-[#1e2530] hover:text-[#e2e8f0] group-hover:opacity-100"
                          >
                            <MoreVertical size={15} />
                          </button>

                          {openMenuId === `f-${folder.id}` && (
                            <div
                              onClick={(e) => e.stopPropagation()}
                              className="absolute right-2.5 top-10 z-10 w-36 overflow-hidden rounded-lg border border-[#1e2530] bg-[#1a2029] shadow-xl shadow-black/40"
                            >
                              <button
                                onClick={() => openRename("folder", folder)}
                                className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-[#e2e8f0] hover:bg-[#232a35]"
                              >
                                <Pencil size={13} /> Rename
                              </button>
                              <button
                                onClick={() => confirmDelete("folder", folder)}
                                className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-[#f87171] hover:bg-[#1c1214]"
                              >
                                <Trash2 size={13} /> Delete
                              </button>
                            </div>
                          )}

                          <Folder
                            size={28}
                            className="mb-3"
                            style={{ color: ACCENT }}
                            strokeWidth={1.5}
                          />
                          <h4 className="truncate pr-6 text-sm font-medium text-white">
                            {folder.name}
                          </h4>
                          <p className="mt-0.5 text-xs text-[#64748b]">Folder</p>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="rounded-xl border border-dashed border-[#1e2530] bg-[#11151b] py-12 text-center">
                      <Folder size={36} className="mx-auto text-[#2a3441]" />
                      <p className="mt-3 text-sm font-medium text-[#64748b]">
                        {q ? "No folders match your search" : "No folders yet"}
                      </p>
                      {!q && (
                        <button
                          onClick={() => setShowCreateFolder(true)}
                          className="mt-2.5 text-sm font-medium hover:underline"
                          style={{ color: ACCENT }}
                        >
                          Create your first folder
                        </button>
                      )}
                    </div>
                  )}
                </section>

                {/* FILES */}
                <section>
                  <div className="mb-3.5 flex items-center justify-between">
                    <h3 className="text-sm font-semibold uppercase tracking-wider text-[#94a3b8]">
                      Files
                    </h3>
                    <span className="text-xs tabular-nums text-[#64748b]">
                      {filteredFiles.length} file
                      {filteredFiles.length !== 1 ? "s" : ""}
                    </span>
                  </div>

                  {filteredFiles.length > 0 ? (
                    <div className="overflow-hidden rounded-xl border border-[#1e2530] bg-[#161b22]">
                      {filteredFiles.map((file, index) => {
                        const Icon = iconFor(file.mime_type);
                        return (
                          <div
                            key={file.id}
                            role="button"
                            tabIndex={0}
                            onDoubleClick={() => openFile(file)}
                            onKeyDown={(e) => {
                              if (e.key === "Enter" || e.key === " ")
                                openFile(file);
                            }}
                            className={`group relative flex cursor-pointer items-center justify-between gap-4 px-4 py-3.5 transition hover:bg-[#1a2029] focus:outline-none focus:ring-2 focus:ring-inset focus:ring-[#34d399]/30 ${
                              index !== filteredFiles.length - 1
                                ? "border-b border-[#1e2530]"
                                : ""
                            }`}
                          >
                            <div className="flex min-w-0 items-center gap-3.5">
                              <div
                                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg"
                                style={{ backgroundColor: ACCENT_DIM }}
                              >
                                <Icon
                                  size={18}
                                  style={{ color: ACCENT }}
                                  strokeWidth={1.75}
                                />
                              </div>
                              <div className="min-w-0">
                                <h4 className="truncate text-sm font-medium text-white">
                                  {file.original_name}
                                </h4>
                                <p className="mt-0.5 font-mono text-[11px] text-[#64748b]">
                                  {file.mime_type} · {formatBytes(file.size)}
                                </p>
                              </div>
                            </div>

                            <div className="flex shrink-0 items-center gap-0.5">
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  downloadFile(file);
                                }}
                                aria-label={`Download ${file.original_name}`}
                                className="rounded-md p-1.5 text-[#64748b] opacity-100 transition hover:bg-[#1e2530] hover:text-[#e2e8f0] sm:opacity-0 sm:group-hover:opacity-100"
                              >
                                <Download size={16} />
                              </button>

                              <button
                                type="button"
                                aria-label={`More options for ${file.original_name}`}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setOpenMenuId(
                                    openMenuId === `file-${file.id}`
                                      ? null
                                      : `file-${file.id}`
                                  );
                                }}
                                className="rounded-md p-1.5 text-[#64748b] transition hover:bg-[#1e2530] hover:text-[#e2e8f0]"
                              >
                                <MoreVertical size={16} />
                              </button>

                              {openMenuId === `file-${file.id}` && (
                                <div
                                  onClick={(e) => e.stopPropagation()}
                                  className="absolute right-3 top-12 z-10 w-36 overflow-hidden rounded-lg border border-[#1e2530] bg-[#1a2029] shadow-xl shadow-black/40"
                                >
                                  <button
                                    onClick={() => openRename("file", file)}
                                    className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-[#e2e8f0] hover:bg-[#232a35]"
                                  >
                                    <Pencil size={13} /> Rename
                                  </button>
                                  <button
                                    onClick={() => confirmDelete("file", file)}
                                    className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-[#f87171] hover:bg-[#1c1214]"
                                  >
                                    <Trash2 size={13} /> Delete
                                  </button>
                                </div>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="rounded-xl border border-dashed border-[#1e2530] bg-[#11151b] py-12 text-center">
                      <FileIcon size={36} className="mx-auto text-[#2a3441]" />
                      <p className="mt-3 text-sm font-medium text-[#64748b]">
                        {q ? "No files match your search" : "No files"}
                      </p>
                      <p className="mt-1 text-xs text-[#3f4b5a]">
                        {q
                          ? ""
                          : "Drag files anywhere on this page, or click Upload"}
                      </p>
                    </div>
                  )}
                </section>
              </>
            )}
          </div>
        </main>
      </div>

      {/* DRAG & DROP OVERLAY */}
      {isDraggingOver && (
        <div className="pointer-events-none fixed inset-0 z-40 flex items-center justify-center bg-black/70 backdrop-blur-[3px]">
          <div
            className="rounded-2xl border-2 border-dashed bg-[#161b22] px-12 py-9 text-center shadow-2xl"
            style={{ borderColor: ACCENT }}
          >
            <Upload size={30} className="mx-auto mb-2.5" style={{ color: ACCENT }} />
            <p className="font-semibold" style={{ color: ACCENT }}>
              Drop files to upload
            </p>
          </div>
        </div>
      )}

      {/* TOAST */}
      {toast && (
        <div
          className="fixed bottom-6 left-1/2 z-[70] -translate-x-1/2 rounded-lg border px-4 py-2.5 text-sm font-medium shadow-2xl"
          style={{
            backgroundColor: "#161b22",
            borderColor: ACCENT_BORDER,
            color: "#e2e8f0",
          }}
        >
          {toast}
        </div>
      )}

      {/* CREATE FOLDER MODAL */}
      {showCreateFolder && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          onClick={() => setShowCreateFolder(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-[#1e2530] bg-[#161b22] p-6 shadow-2xl shadow-black/50"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="text-lg font-semibold text-white">
              Create New Folder
            </h2>
            <p className="mt-1 text-sm text-[#64748b]">
              Enter a name for your new folder.
            </p>

            <form onSubmit={createFolder}>
              <input
                type="text"
                value={folderName}
                onChange={(e) => setFolderName(e.target.value)}
                placeholder="Folder name"
                autoFocus
                className="mt-5 w-full rounded-xl border border-[#1e2530] bg-[#0c0f12] px-4 py-2.5 text-sm text-[#e2e8f0] outline-none placeholder:text-[#64748b] transition focus:border-[#34d399]/40 focus:ring-2 focus:ring-[#34d399]/15"
              />

              <div className="mt-5 flex justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setShowCreateFolder(false);
                    setFolderName("");
                  }}
                  className="rounded-lg border border-[#1e2530] px-4 py-2 text-sm font-medium text-[#94a3b8] transition hover:border-[#2a3441] hover:text-[#e2e8f0]"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={creatingFolder || !folderName.trim()}
                  className="rounded-lg px-4 py-2 text-sm font-medium text-[#0c0f12] transition hover:brightness-110 disabled:opacity-40"
                  style={{ backgroundColor: ACCENT }}
                >
                  {creatingFolder ? "Creating..." : "Create Folder"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* RENAME MODAL */}
      {renameTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          onClick={() => setRenameTarget(null)}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-[#1e2530] bg-[#161b22] p-6 shadow-2xl shadow-black/50"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="text-lg font-semibold text-white">
              Rename {renameTarget.type === "file" ? "File" : "Folder"}
            </h2>

            <form onSubmit={submitRename}>
              <input
                type="text"
                value={renameValue}
                onChange={(e) => setRenameValue(e.target.value)}
                autoFocus
                className="mt-5 w-full rounded-xl border border-[#1e2530] bg-[#0c0f12] px-4 py-2.5 text-sm text-[#e2e8f0] outline-none transition focus:border-[#34d399]/40 focus:ring-2 focus:ring-[#34d399]/15"
              />

              <div className="mt-5 flex justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setRenameTarget(null)}
                  className="rounded-lg border border-[#1e2530] px-4 py-2 text-sm font-medium text-[#94a3b8] transition hover:border-[#2a3441] hover:text-[#e2e8f0]"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={renaming || !renameValue.trim()}
                  className="rounded-lg px-4 py-2 text-sm font-medium text-[#0c0f12] transition hover:brightness-110 disabled:opacity-40"
                  style={{ backgroundColor: ACCENT }}
                >
                  {renaming ? "Saving..." : "Save"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DELETE CONFIRM MODAL */}
      {deleteTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          onClick={() => setDeleteTarget(null)}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-[#1e2530] bg-[#161b22] p-6 shadow-2xl shadow-black/50"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="text-lg font-semibold text-white">
              Delete {deleteTarget.type === "file" ? "file" : "folder"}?
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[#94a3b8]">
              {deleteTarget.type === "folder"
                ? `"${deleteTarget.name}" and everything inside it will be permanently deleted. This can't be undone.`
                : `"${deleteTarget.name}" will be permanently deleted. This can't be undone.`}
            </p>

            <div className="mt-5 flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="rounded-lg border border-[#1e2530] px-4 py-2 text-sm font-medium text-[#94a3b8] transition hover:border-[#2a3441] hover:text-[#e2e8f0]"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={submitDelete}
                disabled={deleting}
                className="rounded-lg bg-[#dc2626] px-4 py-2 text-sm font-medium text-white transition hover:bg-[#b91c1c] disabled:opacity-40"
              >
                {deleting ? "Deleting..." : "Delete"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* IMAGE PREVIEW */}
      {previewFile && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm"
          onClick={() => setPreviewFile(null)}
        >
          <div
            className="relative max-h-[90vh] max-w-5xl overflow-hidden rounded-2xl border border-[#1e2530] bg-[#161b22] shadow-2xl shadow-black/60"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#1e2530] px-5 py-3.5">
              <div className="min-w-0">
                <h2 className="truncate text-sm font-semibold text-white">
                  {previewFile.original_name}
                </h2>
                <p className="font-mono text-[11px] text-[#64748b]">
                  {previewFile.mime_type}
                </p>
              </div>

              <button
                onClick={() => setPreviewFile(null)}
                aria-label="Close preview"
                className="ml-4 flex h-8 w-8 items-center justify-center rounded-lg text-[#94a3b8] transition hover:bg-[#1e2530] hover:text-[#e2e8f0]"
              >
                <X size={18} />
              </button>
            </div>

            <div className="flex max-h-[75vh] items-center justify-center bg-[#0c0f12] p-5">
              <img
                src={previewFile.url}
                alt={previewFile.original_name}
                className="max-h-[70vh] max-w-full object-contain"
              />
            </div>

            <div className="flex justify-end gap-2.5 border-t border-[#1e2530] px-5 py-3.5">
              <button
                type="button"
                onClick={() => downloadFile(previewFile)}
                className="rounded-lg border border-[#1e2530] px-4 py-2 text-sm font-medium text-[#e2e8f0] transition hover:border-[#2a3441]"
              >
                Download
              </button>
              <button
                onClick={() => setPreviewFile(null)}
                className="rounded-lg px-4 py-2 text-sm font-medium text-[#0c0f12] transition hover:brightness-110"
                style={{ backgroundColor: ACCENT }}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default FileManager;