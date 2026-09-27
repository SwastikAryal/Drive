import { useEffect, useState } from "react";
import Login from "./Login";
import "./App.css";

const API_URL = import.meta.env.VITE_API_URL;

const formatFileSize = (bytes) => {
  if (bytes === 0) return "0 Bytes";

  const units = ["Bytes", "KB", "MB", "GB"];
  const index = Math.floor(Math.log(bytes) / Math.log(1024));

  return `${(bytes / Math.pow(1024, index)).toFixed(2)} ${units[index]}`;
};

function App() {
  const [files, setFiles] = useState([]);
  const [selectedFile, setSelectedFile] = useState(null);
  const [message, setMessage] = useState("");

  const [username, setUsername] = useState(localStorage.getItem("username"));

  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);

  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("General");
  const [search, setSearch] = useState("");
  const [visibility, setVisibility] = useState("private");
  const [tier, setTier] = useState("Hot");

  // Handle user login
  const handleLogin = (loggedInUsername) => {
    setUsername(loggedInUsername);
  };

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("username");

    setUsername(null);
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

  return (
    <div className="min-h-screen bg-gray-100 px-4 py-8 sm:px-6">
      <div className="mx-auto max-w-5xl">

        {/* Header */}
        <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-gray-900">
              Cloud File Manager
            </h1>

            <p className="mt-2 text-gray-600">
              Securely upload, manage, download and share your files.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <span className="text-sm text-gray-600">
              Logged in as <strong>{username}</strong>
            </span>

            <button
              onClick={handleLogout}
              className="rounded-lg border border-gray-300 px-3 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-50"
            >
              Logout
            </button>
          </div>
        </div>

        {/* Upload Card */}
        <div className="mb-6 rounded-xl bg-white p-6 shadow-sm ring-1 ring-gray-200">
          <h2 className="mb-1 text-xl font-semibold text-gray-900">
            Upload File
          </h2>

          <p className="mb-4 text-sm text-gray-500">
            Select a file to upload it to Azure Blob Storage.
          </p>

          <div className="space-y-4">
            {/* File Selection */}
            <div>
              <label
                htmlFor="fileInput"
                className="mb-2 block text-sm font-medium text-gray-700"
              >
                Select File
              </label>

              <input
                id="fileInput"
                type="file"
                onChange={(event) =>
                  setSelectedFile(event.target.files[0])
                }
                className="block w-full rounded-lg border border-gray-300 bg-white p-2 text-sm"
              />
            </div>

            {/* Description */}
            <div>
              <label
                htmlFor="description"
                className="mb-2 block text-sm font-medium text-gray-700"
              >
                Description
              </label>

              <input
                id="description"
                type="text"
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                placeholder="Enter a description for this file"
                className="w-full rounded-lg border border-gray-300 p-2.5 text-sm outline-none focus:border-blue-500"
              />
            </div>

            {/* Category */}
            <div>
              <label
                htmlFor="category"
                className="mb-2 block text-sm font-medium text-gray-700"
              >
                Category
              </label>

              <select
                id="category"
                value={category}
                onChange={(event) => setCategory(event.target.value)}
                className="w-full rounded-lg border border-gray-300 bg-white p-2.5 text-sm outline-none focus:border-blue-500"
              >
                <option value="General">General</option>
                <option value="Academic">Academic</option>
                <option value="Work">Work</option>
                <option value="Personal">Personal</option>
                <option value="Images">Images</option>
                <option value="Documents">Documents</option>
                <option value="Other">Other</option>
              </select>
            </div>

            {/* Visibility */}
            <div>
              <label
                htmlFor="visibility"
                className="mb-2 block text-sm font-medium text-gray-700"
              >
                Visibility
              </label>

              <select
                id="visibility"
                value={visibility}
                onChange={(event) => setVisibility(event.target.value)}
                className="w-full rounded-lg border border-gray-300 bg-white p-2.5 text-sm outline-none focus:border-blue-500"
              >
                <option value="private">
                  Private — Only you and administrators
                </option>

                <option value="public">
                  Public — Other authenticated users can view
                </option>
              </select>
            </div>

            {/* Tier */}
            <div>
              <label
                htmlFor="tier"
                className="mb-2 block text-sm font-medium text-gray-700"
              >
                Storage Tier
              </label>

              <select
                id="tier"
                value={tier}
                onChange={(event) => setTier(event.target.value)}
                className="w-full rounded-lg border border-gray-300 p-3 text-sm outline-none focus:border-blue-500"
              >
                <option value="Hot">
                  Hot — Frequently accessed
                </option>

                <option value="Cool">
                  Cool — Infrequently accessed
                </option>

                <option value="Cold">
                  Cold — Rarely accessed
                </option>

                <option value="Archive">
                  Archive — Long-term storage
                </option>
              </select>
            </div>

            {/* Upload Button */}
            <button
              onClick={handleUpload}
              disabled={uploading}
              className="rounded-lg bg-blue-600 px-6 py-2 font-medium text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {uploading ? "Uploading..." : "Upload"}
            </button>

            {/* Upload Progress */}
            {uploading && (
              <div className="mt-4">
                <div className="mb-2 flex justify-between text-sm text-gray-600">
                  <span>Uploading...</span>
                  <span>{uploadProgress}%</span>
                </div>

                <div className="h-2 w-full overflow-hidden rounded-full bg-gray-200">
                  <div
                    className="h-full rounded-full bg-blue-600 transition-all duration-200"
                    style={{ width: `${uploadProgress}%` }}
                  />
                </div>
              </div>
            )}
          </div>
        </div>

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

          <div className="mb-5">
            <input
              type="text"
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
              }}
              placeholder="Search by file name, category or description..."
              className="w-full rounded-lg border border-gray-300 p-3 text-sm outline-none focus:border-blue-500"
            />
          </div>

          {files.length === 0 ? (
            <div className="rounded-lg border border-dashed border-gray-300 p-8 text-center">
              <p className="font-medium text-gray-600">
                No files uploaded yet.
              </p>

              <p className="mt-1 text-sm text-gray-400">
                Choose a file above to get started.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {files.map((file) => (
                <div
                  key={file.name}
                  className="flex flex-col gap-4 rounded-lg border border-gray-200 p-4 transition hover:shadow-sm sm:flex-row sm:items-center sm:justify-between"
                >
                  {/* File Information */}
                  <div className="min-w-0">
                    <p className="truncate font-medium text-gray-900">
                      {file.name}
                    </p>

                    <p className="mt-1 text-sm text-gray-500">
                      {formatFileSize(file.size)}
                    </p>

                    <div className="mt-2 flex flex-wrap gap-2">
                      <span className="rounded-full bg-blue-50 px-2.5 py-1 text-xs font-medium text-blue-700">
                        {file.metadata?.category || "General"}
                      </span>

                      <span
                        className={`rounded-full px-2 py-1 text-xs font-medium ${file.visibility === "public"
                          ? "bg-green-100 text-green-700"
                          : "bg-gray-100 text-gray-700"
                          }`}
                      >
                        {file.visibility === "public"
                          ? "Public"
                          : "Private"}
                      </span>

                      <span className="rounded-full bg-blue-50 px-2 py-1 text-xs font-medium text-blue-700">
                        {file.tier || "Hot"}
                      </span>

                      {file.metadata?.description && (
                        <span className="text-xs text-gray-500">
                          {file.metadata.description}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="mt-4 flex flex-wrap gap-2">
                    <button
                      onClick={() => handleDownload(file.id, file.name)}
                      className="rounded-md border border-gray-300 px-3 py-1.5 text-sm font-medium text-gray-700 transition hover:bg-gray-50"
                    >
                      Download
                    </button>

                    <button
                      onClick={() => handleShare(file.id)}
                      className="rounded-md border border-gray-300 px-3 py-1.5 text-sm font-medium text-gray-700 transition hover:bg-gray-50"
                    >
                      Share
                    </button>

                    <select
                      value={file.tier || "Hot"}
                      onChange={(event) =>
                        handleTierChange(
                          file.id,
                          event.target.value
                        )
                      }
                      className="rounded-lg border border-gray-300 px-3 py-2 text-sm"
                    >
                      <option value="Hot">Hot</option>
                      <option value="Cool">Cool</option>
                      <option value="Cold">Cold</option>
                      <option value="Archive">Archive</option>
                    </select>

                    <button
                      onClick={() => handleDelete(file.id)}
                      className="rounded-md bg-red-600 px-3 py-1.5 text-sm font-medium text-white transition hover:bg-red-700"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        <p className="mt-6 text-center text-sm text-gray-400">
          Powered by React, Node.js and Azure Blob Storage
        </p>

      </div>
    </div>
  );
}

export default App;