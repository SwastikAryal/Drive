import { useEffect, useState } from "react";
import Login from "./Login";
import Header from "./components/Header";
import AdminDashboard from "./components/AdminDashboard";
import UploadSection from "./components/UploadSection";
import SearchBar from "./components/SearchBar";
import StorageUsage from "./components/StorageUsage";
import EditFileModal from "./components/EditFileModal";
import ConfirmModal from "./components/ConfirmModal";
import PreviewModal from "./components/PreviewModal";
import FileList from "./components/FileList";
import "./App.css";

const API_URL = import.meta.env.VITE_API_URL;

function App() {
  const [files, setFiles] = useState([]);
  const [selectedFile, setSelectedFile] = useState(null);
  const [message, setMessage] = useState("");

  const [username, setUsername] = useState(localStorage.getItem("username"));
  const [role, setRole] = useState(localStorage.getItem("role"));
  const [authChecking, setAuthChecking] = useState(true);
  const [authMessage, setAuthMessage] = useState("");

  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);

  const [storageUsage, setStorageUsage] = useState(null);

  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("General");

  const [editingFile, setEditingFile] = useState(null);
  const [editFileName, setEditFileName] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [editCategory, setEditCategory] = useState("General");
  const [editTier, setEditTier] = useState("Hot");
  const [savingFileDetails, setSavingFileDetails] = useState(false);
  const [editVisibility, setEditVisibility] = useState("private");

  const [previewFile, setPreviewFile] = useState(null);

  const [search, setSearch] = useState("");
  const [visibility, setVisibility] = useState("private");
  const [tier, setTier] = useState("Hot");

  const [showAdmin, setShowAdmin] = useState(false);
  const [adminOverview, setAdminOverview] = useState(null);
  const [adminUsers, setAdminUsers] = useState([]);
  const [adminFiles, setAdminFiles] = useState([]);
  const [adminLoading, setAdminLoading] = useState(false);

  const [pendingDelete, setPendingDelete] = useState(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  // Handle user login
  const handleLogin = (loggedInUsername, loggedInRole) => {
    setUsername(loggedInUsername);
    setRole(loggedInRole);
    setAuthMessage("");
  };

  // Normal manual logout
  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("username");
    localStorage.removeItem("role");

    setUsername(null);
    setRole(null);
    setShowAdmin(false);
    setAuthMessage("");
  };

  // Automatic logout when JWT expires
  const handleSessionExpired = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("username");
    localStorage.removeItem("role");

    setUsername(null);
    setRole(null);
    setShowAdmin(false);

    setAuthMessage(
      "Your session has expired. Please log in again."
    );
  };

  // Fetch helper for protected backend routes
  const authenticatedFetch = async (url, options = {}) => {
    const token = localStorage.getItem("token");

    const response = await fetch(url, {
      ...options,
      headers: {
        ...(options.headers || {}),
        Authorization: `Bearer ${token}`,
      },
    });

    if (response.status === 401) {
      handleSessionExpired();
    }

    return response;
  };

  // Get files from backend
  const fetchFiles = async (searchTerm = "") => {
    try {
      const url = `${API_URL}/api/files?search=${encodeURIComponent(
        searchTerm
      )}`;

      const response = await authenticatedFetch(url);

      if (response.status === 401) {
        return;
      }

      const data = await response.json();

      if (!response.ok) {
        setMessage(data.message || "Could not load files.");
        return;
      }

      setFiles(data);
    } catch (error) {
      console.error("Error fetching files:", error);
      setMessage("Could not load files.");
    }
  };

  // Get storage usage from backend
  const fetchStorageUsage = async () => {
    try {
      const token = localStorage.getItem("token");

      const response = await fetch(
        `${API_URL}/api/storage/usage`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await response.json();

      if (!response.ok) {
        setMessage(
          data.message || "Could not load storage usage."
        );
        return;
      }

      setStorageUsage(data);
    } catch (error) {
      console.error(
        "Storage usage error:",
        error
      );

      setMessage("Could not load storage usage.");
    }
  };

  // Session check on page load
  useEffect(() => {
    const checkSession = async () => {
      const token = localStorage.getItem("token");

      if (!token) {
        setAuthChecking(false);
        return;
      }

      try {
        const response = await fetch(`${API_URL}/api/auth/me`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        if (response.status === 401) {
          handleSessionExpired();
          return;
        }

        if (!response.ok) {
          throw new Error("Could not verify session");
        }

        const data = await response.json();

        setUsername(data.username);
        setRole(data.role);

        localStorage.setItem("username", data.username);
        localStorage.setItem("role", data.role);
      } catch (error) {
        console.error("Session check error:", error);
      } finally {
        setAuthChecking(false);
      }
    };

    checkSession();
  }, []);

  // Load files only after authentication has been checked
  useEffect(() => {
    if (!authChecking && username) {
      fetchFiles();
      fetchStorageUsage();
    }
  }, [authChecking, username]);

  // Search files after user stops typing
  useEffect(() => {
    if (authChecking || !username) {
      return;
    }

    const timer = setTimeout(() => {
      fetchFiles(search);
    }, 300);

    return () => clearTimeout(timer);
  }, [search, authChecking, username]);

  // Admin Data Loader
  const fetchAdminData = async () => {
    try {
      setAdminLoading(true);

      const headers = {};

      const [
        overviewResponse,
        usersResponse,
        filesResponse,
      ] = await Promise.all([
        authenticatedFetch(
          `${API_URL}/api/admin/overview`,
          {
            headers,
          }
        ),

        authenticatedFetch(
          `${API_URL}/api/admin/users`,
          {
            headers,
          }
        ),

        authenticatedFetch(
          `${API_URL}/api/admin/files`,
          {
            headers,
          }
        ),
      ]);

      const overviewData =
        await overviewResponse.json();

      const usersData =
        await usersResponse.json();

      const filesData =
        await filesResponse.json();

      if (
        !overviewResponse.ok ||
        !usersResponse.ok ||
        !filesResponse.ok
      ) {
        setMessage(
          overviewData.message ||
          usersData.message ||
          filesData.message ||
          "Could not load admin data."
        );

        return;
      }

      setAdminOverview(overviewData);
      setAdminUsers(usersData);
      setAdminFiles(filesData);
    } catch (error) {
      console.error(
        "Admin data error:",
        error
      );

      setMessage(
        "Could not load admin dashboard."
      );
    } finally {
      setAdminLoading(false);
    }
  };

  // Refresh data after certain actions
  const refreshData = async () => {
    await fetchFiles(search);
    await fetchStorageUsage();

    if (role === "admin") {
      await fetchAdminData();
    }
  };

  // Upload file
  const handleUpload = () => {
    if (!selectedFile) {
      setMessage("Please select a file first.");
      return;
    }

    const formData = new FormData();

    formData.append("file", selectedFile);
    formData.append("description", description);
    formData.append("category", category);
    formData.append("visibility", visibility);
    formData.append("tier", tier);

    const xhr = new XMLHttpRequest();

    setUploading(true);
    setUploadProgress(0);
    setMessage("");

    xhr.open("POST", `${API_URL}/api/upload`);

    const token = localStorage.getItem("token");

    xhr.setRequestHeader(
      "Authorization",
      `Bearer ${token}`
    );

    xhr.upload.addEventListener("progress", (event) => {
      if (event.lengthComputable) {
        const progress = Math.round(
          (event.loaded / event.total) * 100
        );

        setUploadProgress(progress);
      }
    });

    xhr.addEventListener("load", async () => {
      try {
        const data = JSON.parse(xhr.responseText);

        if (xhr.status === 401) {
          handleSessionExpired();
          return;
        }

        if (xhr.status < 200 || xhr.status >= 300) {
          setMessage(data.message || "Upload failed.");
          return;
        }

        setMessage("File uploaded successfully!");

        setSelectedFile(null);
        setDescription("");
        setCategory("General");
        setTier("Hot");
        setSearch("");
        setUploadProgress(100);

        document.getElementById("fileInput").value = "";

        await refreshData();
      } catch (error) {
        console.error("Upload response error:", error);
        setMessage("Upload failed.");
      } finally {
        setUploading(false);
      }
    });

    xhr.addEventListener("error", () => {
      setMessage("Upload failed.");
      setUploading(false);
      setUploadProgress(0);
    });

    xhr.send(formData);
  };

  // Download file
  const handleDownload = async (fileId, fileName = "download") => {
    try {
      const token = localStorage.getItem("token");

      const response = await fetch(
        `${API_URL}/api/files/${fileId}/download`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (!response.ok) {
        const data = await response.json().catch(() => null);

        setMessage(
          data?.message || "Download failed."
        );

        return;
      }

      const blob = await response.blob();

      const url = window.URL.createObjectURL(blob);

      const link = document.createElement("a");

      link.href = url;
      link.download = fileName || "download";

      document.body.appendChild(link);

      link.click();

      link.remove();

      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error("Download error:", error);

      setMessage("Download failed.");
    }
  };

  // Delete file
  const handleDelete = (fileId, fileName = "this file") => {
    setPendingDelete({
      type: "file",
      id: fileId,
      name: fileName,
    });
  };

  const executeFileDelete = async () => {
    if (!pendingDelete || pendingDelete.type !== "file") {
      return;
    }

    try {
      setDeleteLoading(true);

      const response = await authenticatedFetch(
        `${API_URL}/api/files/${pendingDelete.id}`,
        {
          method: "DELETE",
        }
      );

      if (response.status === 401) {
        return;
      }

      const data = await response.json();

      if (!response.ok) {
        setMessage(data.message || "Delete failed.");
        return;
      }

      setMessage(data.message);

      setPendingDelete(null);

      await refreshData();
    } catch (error) {
      console.error("Delete error:", error);
      setMessage("Delete failed.");
    } finally {
      setDeleteLoading(false);
    }
  };

  //Change Storage Teir
  const handleTierChange = async (fileId, newTier) => {
    try {
      const response = await authenticatedFetch(
        `${API_URL}/api/files/${fileId}/tier`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            tier: newTier,
          }),
        }
      );

      if (response.status === 401) {
        return;
      }

      const data = await response.json();

      if (!response.ok) {
        setMessage(
          data.message || "Could not change storage tier."
        );
        return;
      }

      setMessage(data.message);

      await refreshData();
    } catch (error) {
      console.error(
        "Tier change error:",
        error
      );

      setMessage(
        "Could not change storage tier."
      );
    }
  };

  // Metadata Update
  const handleEditFile = (file) => {
    setEditingFile(file);
    setEditFileName(file.name || "");
    setEditDescription(file.metadata?.description || "");
    setEditCategory(file.metadata?.category || "General");
    setEditVisibility(file.visibility || "private");
    setEditTier(file.tier || "Hot");
  };

  // File Preview
  const handlePreviewFile = (file) => {
    setPreviewFile(file);
  };

  const handleSaveFileDetails = async () => {
    if (!editingFile) {
      return;
    }

    if (!editFileName.trim()) {
      setMessage("File name is required.");
      return;
    }

    try {
      setSavingFileDetails(true);

      const headers = {
        "Content-Type": "application/json",
      };

      // Rename
      if (editFileName.trim() !== editingFile.name) {
        const response = await authenticatedFetch(
          `${API_URL}/api/files/${editingFile.id}/rename`,
          {
            method: "PATCH",
            headers,
            body: JSON.stringify({
              name: editFileName.trim(),
            }),
          }
        );

        if (response.status === 401) {
          return;
        }

        const data = await response.json();

        if (!response.ok) {
          setMessage(data.message || "Could not rename file.");
          return;
        }
      }

      // Description + Category
      const metadataResponse = await authenticatedFetch(
        `${API_URL}/api/files/${editingFile.id}/metadata`,
        {
          method: "PATCH",
          headers,
          body: JSON.stringify({
            description: editDescription,
            category: editCategory,
          }),
        }
      );

      if (metadataResponse.status === 401) {
        return;
      }

      const metadataData = await metadataResponse.json();

      if (!metadataResponse.ok) {
        setMessage(
          metadataData.message ||
          "Could not update file details."
        );
        return;
      }

      // Visibility
      if (editVisibility !== editingFile.visibility) {
        const visibilityResponse = await authenticatedFetch(
          `${API_URL}/api/files/${editingFile.id}/visibility`,
          {
            method: "PATCH",
            headers,
            body: JSON.stringify({
              visibility: editVisibility,
            }),
          }
        );

        if (visibilityResponse.status === 401) {
          return;
        }

        const visibilityData =
          await visibilityResponse.json();

        if (!visibilityResponse.ok) {
          setMessage(
            visibilityData.message ||
            "Could not change file visibility."
          );
          return;
        }
      }

      // Storage tier
      if (editTier !== (editingFile.tier || "Hot")) {
        const tierResponse = await authenticatedFetch(
          `${API_URL}/api/files/${editingFile.id}/tier`,
          {
            method: "PATCH",
            headers,
            body: JSON.stringify({
              tier: editTier,
            }),
          }
        );

        if (tierResponse.status === 401) {
          return;
        }

        const tierData = await tierResponse.json();

        if (!tierResponse.ok) {
          setMessage(
            tierData.message ||
            "Could not change storage tier."
          );
          return;
        }
      }

      setMessage("File updated successfully.");
      setEditingFile(null);

      await refreshData();
    } catch (error) {
      console.error("File update error:", error);
      setMessage("Could not update file.");
    } finally {
      setSavingFileDetails(false);
    }
  };

  // Admin Control
  const handleAdminVisibilityChange = async (fileId, visibility) => {
    try {
      const response = await authenticatedFetch(
        `${API_URL}/api/files/${fileId}/visibility`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            visibility,
          }),
        }
      );

      if (response.status === 401) {
        return;
      }

      const data = await response.json();

      if (!response.ok) {
        setMessage(
          data.message ||
          "Could not change visibility."
        );
        return;
      }

      setMessage(data.message);

      await refreshData();
    } catch (error) {
      console.error(
        "Admin visibility error:",
        error
      );

      setMessage(
        "Could not change file visibility."
      );
    }
  };

  // Admin Role Change
  const handleAdminRoleChange = async (userId, role) => {
    try {
      const response = await authenticatedFetch(
        `${API_URL}/api/admin/users/${userId}/role`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ role }),
        }
      );

      if (response.status === 401) {
        return;
      }

      const data = await response.json();

      if (!response.ok) {
        setMessage(
          data.message || "Could not change user role."
        );
        return;
      }

      setMessage(data.message);

      fetchAdminData();
    } catch (error) {
      console.error(
        "Admin role change error:",
        error
      );

      setMessage("Could not change user role.");
    }
  };

  // Admin User Deletion
  const handleAdminUserDelete = (userId, username) => {
    setPendingDelete({
      type: "user",
      id: userId,
      username,
    });
  };

  const executeAdminUserDelete = async () => {
    if (!pendingDelete || pendingDelete.type !== "user") {
      return;
    }

    try {
      setDeleteLoading(true);

      const response = await authenticatedFetch(
        `${API_URL}/api/admin/users/${pendingDelete.id}`,
        {
          method: "DELETE",
        }
      );

      if (response.status === 401) {
        return;
      }

      const data = await response.json();

      if (!response.ok) {
        setMessage(
          data.message || "Could not delete user."
        );
        return;
      }

      setMessage(data.message);

      setPendingDelete(null);

      await refreshData();
    } catch (error) {
      console.error(
        "Admin user deletion error:",
        error
      );

      setMessage("Could not delete user.");
    } finally {
      setDeleteLoading(false);
    }
  };

  // Generate temporary sharing link
  const handleShare = async (fileId) => {
    try {
      const response = await authenticatedFetch(
        `${API_URL}/api/files/${fileId}/share`,
        {
          method: "POST",
        }
      );

      if (response.status === 401) {
        return;
      }

      const data = await response.json();

      if (!response.ok) {
        setMessage(
          data.message || "Could not create share link."
        );
        return;
      }

      await navigator.clipboard.writeText(data.url);

      setMessage(
        "Temporary share link copied! It expires in 15 minutes."
      );
    } catch (error) {
      console.error("Share error:", error);

      setMessage("Could not create share link.");
    }
  };

  if (authChecking) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="mx-auto mb-3 h-8 w-8 animate-spin rounded-full border-4 border-gray-200 border-t-blue-600"></div>
          <p className="text-sm text-gray-500">
            Checking your session...
          </p>
        </div>
      </div>
    );
  }

  if (!username) {
    return (
      <>
        {authMessage && (
          <div className="fixed left-1/2 top-5 z-50 -translate-x-1/2 rounded-lg border border-amber-200 bg-amber-50 px-5 py-3 text-sm font-medium text-amber-800 shadow">
            {authMessage}
          </div>
        )}

        <Login onLogin={handleLogin} />
      </>
    );
  }

  // Admin Dashboard View
  if (showAdmin) {
    return (
      <>
        <AdminDashboard
          adminOverview={adminOverview}
          adminUsers={adminUsers}
          adminFiles={adminFiles}
          adminLoading={adminLoading}
          onBack={() => setShowAdmin(false)}
          onRoleChange={handleAdminRoleChange}
          onUserDelete={handleAdminUserDelete}
          onVisibilityChange={handleAdminVisibilityChange}
          onTierChange={handleTierChange}
          onDownload={handleDownload}
          onDelete={handleDelete}
        />

        <ConfirmModal
          open={pendingDelete !== null}
          title={
            pendingDelete?.type === "user"
              ? "Delete User"
              : "Delete File"
          }
          message={
            pendingDelete?.type === "user"
              ? `Are you sure you want to delete "${pendingDelete.username}"? All files owned by this user will also be permanently deleted.`
              : `Are you sure you want to delete "${pendingDelete?.name}"? This file will be permanently deleted from Azure Blob Storage.`
          }
          confirmLabel="Delete"
          onConfirm={
            pendingDelete?.type === "user"
              ? executeAdminUserDelete
              : executeFileDelete
          }
          onCancel={() => {
            if (!deleteLoading) {
              setPendingDelete(null);
            }
          }}
          loading={deleteLoading}
        />
      </>
    );
  }

  return (
    <div className="min-h-screen bg-gray-100 px-4 py-8 sm:px-6">
      <div className="mx-auto max-w-5xl">

        {/* Header */}
        <Header
          username={username}
          role={role}
          onLogout={handleLogout}
          onAdminClick={() => {
            if (!showAdmin) {
              fetchAdminData();
            }
            setShowAdmin(!showAdmin);
          }}
          showAdmin={showAdmin}
        />

        {/* Storage Usage Card */}
        <StorageUsage
          storageUsage={storageUsage}
        />

        {/* Upload Card */}
        <UploadSection
          selectedFile={selectedFile}
          setSelectedFile={setSelectedFile}
          description={description}
          setDescription={setDescription}
          category={category}
          setCategory={setCategory}
          visibility={visibility}
          setVisibility={setVisibility}
          tier={tier}
          setTier={setTier}
          handleUpload={handleUpload}
          uploading={uploading}
          uploadProgress={uploadProgress}
        />

        {/* Message */}
        {message && (
          <div className="mb-6 rounded-lg border border-blue-100 bg-blue-50 p-4 text-sm text-blue-700">
            {message}
          </div>
        )}

        {/* Files Card */}
        <div className="rounded-xl bg-white p-6 shadow-sm ring-1 ring-gray-200">
          <div className="mb-5 flex items-center justify-between">
            <div>
              <h2 className="text-xl font-semibold text-gray-900">
                Uploaded Files
              </h2>

              <p className="mt-1 text-sm text-gray-500">
                Files currently stored in your Azure Blob container.
              </p>
            </div>

            <span className="rounded-full bg-gray-100 px-3 py-1 text-sm font-medium text-gray-600">
              {files.length} {files.length === 1 ? "file" : "files"}
            </span>
          </div>

          <SearchBar
            search={search}
            setSearch={setSearch}
          />

          <FileList
            files={files}
            onDownload={handleDownload}
            onShare={handleShare}
            onEdit={handleEditFile}
            onDelete={handleDelete}
            onPreview={handlePreviewFile}
          />
        </div>

        {/* Footer */}
        <footer className="mt-8 text-center text-sm text-gray-500">
          Cloud File Manager • Azure Blob Storage
        </footer>

        <EditFileModal
          file={editingFile}
          fileName={editFileName}
          setFileName={setEditFileName}
          description={editDescription}
          setDescription={setEditDescription}
          category={editCategory}
          setCategory={setEditCategory}
          visibility={editVisibility}
          setVisibility={setEditVisibility}
          tier={editTier}
          setTier={setEditTier}
          onSave={handleSaveFileDetails}
          onClose={() => setEditingFile(null)}
          onPreview={handlePreviewFile}
          saving={savingFileDetails}
        />

        <ConfirmModal
          open={pendingDelete !== null}
          title={
            pendingDelete?.type === "user"
              ? "Delete User"
              : "Delete File"
          }
          message={
            pendingDelete?.type === "user"
              ? `Are you sure you want to delete "${pendingDelete.username}"? All files owned by this user will also be permanently deleted.`
              : `Are you sure you want to delete "${pendingDelete?.name}"? This file will be permanently deleted from Azure Blob Storage.`
          }
          confirmLabel="Delete"
          onConfirm={
            pendingDelete?.type === "user"
              ? executeAdminUserDelete
              : executeFileDelete
          }
          onCancel={() => {
            if (!deleteLoading) {
              setPendingDelete(null);
            }
          }}
          loading={deleteLoading}
        />

        {previewFile && (
          <PreviewModal
            file={previewFile}
            onClose={() => setPreviewFile(null)}
          />
        )}

      </div>
    </div>
  );
}

export default App;