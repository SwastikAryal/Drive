import { useEffect, useState } from "react";
import Login from "./Login";
import Header from "./components/Header";
import AdminDashboard from "./components/AdminDashboard";
import UploadSection from "./components/UploadSection";
import SearchBar from "./components/SearchBar";
import EditFileModal from "./components/EditFileModal";
import FileList from "./components/FileList";
import "./App.css";

const API_URL = import.meta.env.VITE_API_URL;

function App() {
  const [files, setFiles] = useState([]);
  const [selectedFile, setSelectedFile] = useState(null);
  const [message, setMessage] = useState("");

  const [username, setUsername] = useState(localStorage.getItem("username"));
  const [role, setRole] = useState(localStorage.getItem("role"));

  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);

  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("General");

  const [editingFile, setEditingFile] = useState(null);
  const [editFileName, setEditFileName] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [editCategory, setEditCategory] = useState("General");
  const [editTier, setEditTier] = useState("Hot");
  const [savingFileDetails, setSavingFileDetails] = useState(false);
  const [editVisibility, setEditVisibility] = useState("private");

  const [search, setSearch] = useState("");
  const [visibility, setVisibility] = useState("private");
  const [tier, setTier] = useState("Hot");

  const [showAdmin, setShowAdmin] = useState(false);
  const [adminOverview, setAdminOverview] = useState(null);
  const [adminUsers, setAdminUsers] = useState([]);
  const [adminFiles, setAdminFiles] = useState([]);
  const [adminLoading, setAdminLoading] = useState(false);

  // Handle user login
  const handleLogin = (loggedInUsername, loggedInRole) => {
    setUsername(loggedInUsername);
    setRole(loggedInRole);
  };

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("username");
    localStorage.removeItem("role");

    setUsername(null);
    setRole(null);
  };

  // Get files from backend
  const fetchFiles = async (searchTerm = "") => {
    try {
      const token = localStorage.getItem("token");

      const url = `${API_URL}/api/files?search=${encodeURIComponent(
        searchTerm
      )}`;

      const response = await fetch(url, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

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

  // Load files when page opens
  useEffect(() => {
    fetchFiles();
  }, []);

  // Search files after user stops typing
  useEffect(() => {
    const timer = setTimeout(() => {
      fetchFiles(search);
    }, 300);

    return () => clearTimeout(timer);
  }, [search]);

  // Admin Data Loader
  const fetchAdminData = async () => {
    try {
      setAdminLoading(true);

      const token = localStorage.getItem("token");

      const headers = {
        Authorization: `Bearer ${token}`,
      };

      const [
        overviewResponse,
        usersResponse,
        filesResponse,
      ] = await Promise.all([
        fetch(`${API_URL}/api/admin/overview`, {
          headers,
        }),

        fetch(`${API_URL}/api/admin/users`, {
          headers,
        }),

        fetch(`${API_URL}/api/admin/files`, {
          headers,
        }),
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

    xhr.addEventListener("load", () => {
      try {
        const data = JSON.parse(xhr.responseText);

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

        fetchFiles();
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
  const handleDownload = async (fileId, fileName) => {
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

      const data = await response.json().catch(() => null);

      if (!response.ok) {
        setMessage(
          data?.message || "Download failed."
        );
        return;
      }

      const blob = await response.blob();

      const url = window.URL.createObjectURL(blob);

      const link = document.createElement("a");

      link.href = url;
      link.download = fileName;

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
  const handleDelete = async (fileId) => {
    if (!window.confirm("Are you sure you want to delete this file?")) {
      return;
    }

    try {
      const token = localStorage.getItem("token");

      const response = await fetch(
        `${API_URL}/api/files/${fileId}`,
        {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await response.json();

      if (!response.ok) {
        setMessage(
          data.message || "Delete failed."
        );
        return;
      }

      setMessage(data.message);

      fetchFiles(search);
      if (role === "admin" && showAdmin) {
        fetchAdminData();
      }
    } catch (error) {
      console.error("Delete error:", error);

      setMessage("Delete failed.");
    }
  };

  //Change Storage Teir
  const handleTierChange = async (fileId, newTier) => {
    try {
      const token = localStorage.getItem("token");

      const response = await fetch(
        `${API_URL}/api/files/${fileId}/tier`,
        {
          method: "PATCH",

          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },

          body: JSON.stringify({
            tier: newTier,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        setMessage(
          data.message || "Could not change storage tier."
        );
        return;
      }

      setMessage(data.message);

      fetchFiles(search);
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

      const token = localStorage.getItem("token");

      const headers = {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      };

      // Rename
      if (editFileName.trim() !== editingFile.name) {
        const response = await fetch(
          `${API_URL}/api/files/${editingFile.id}/rename`,
          {
            method: "PATCH",
            headers,
            body: JSON.stringify({
              name: editFileName.trim(),
            }),
          }
        );

        const data = await response.json();

        if (!response.ok) {
          setMessage(data.message || "Could not rename file.");
          return;
        }
      }

      // Description + Category
      const metadataResponse = await fetch(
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
        const visibilityResponse = await fetch(
          `${API_URL}/api/files/${editingFile.id}/visibility`,
          {
            method: "PATCH",
            headers,
            body: JSON.stringify({
              visibility: editVisibility,
            }),
          }
        );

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
        const tierResponse = await fetch(
          `${API_URL}/api/files/${editingFile.id}/tier`,
          {
            method: "PATCH",
            headers,
            body: JSON.stringify({
              tier: editTier,
            }),
          }
        );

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

      fetchFiles(search);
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
      const token = localStorage.getItem("token");

      const response = await fetch(
        `${API_URL}/api/admin/files/${fileId}/visibility`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            visibility,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        setMessage(
          data.message ||
          "Could not change visibility."
        );
        return;
      }

      setMessage(data.message);

      fetchAdminData();
      fetchFiles(search);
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
      const token = localStorage.getItem("token");

      const response = await fetch(
        `${API_URL}/api/admin/users/${userId}/role`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ role }),
        }
      );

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
  const handleAdminUserDelete = async (userId, username) => {
    if (
      !window.confirm(
        `Are you sure you want to delete user "${username}"? Their files will also be deleted.`
      )
    ) {
      return;
    }

    try {
      const token = localStorage.getItem("token");

      const response = await fetch(
        `${API_URL}/api/admin/users/${userId}`,
        {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await response.json();

      if (!response.ok) {
        setMessage(data.message || "Could not delete user.");
        return;
      }

      setMessage(data.message);
      fetchAdminData();
    } catch (error) {
      console.error("Admin user deletion error:", error);
      setMessage("Could not delete user.");
    }
  };

  // Generate temporary sharing link
  const handleShare = async (fileId) => {
    try {
      const token = localStorage.getItem("token");

      const response = await fetch(
        `${API_URL}/api/files/${fileId}/share`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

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

  if (!username) {
    return <Login onLogin={handleLogin} />;
  }

  // Admin Dashboard View
  if (showAdmin) {
    return (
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
          saving={savingFileDetails}
        />

      </div>
    </div>
  );
}

export default App;