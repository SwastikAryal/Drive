import { useEffect, useState } from "react";
import Login from "./Login";
import Header from "./components/Header";
import Sidebar from "./components/Sidebar";
import AdminDashboard from "./components/AdminDashboard";
import UploadSection from "./components/UploadSection";
import SearchBar from "./components/SearchBar";
import StorageUsage from "./components/StorageUsage";
import EditFileModal from "./components/EditFileModal";
import ConfirmModal from "./components/ConfirmModal";
import PreviewModal from "./components/PreviewModal";
import Toast from "./components/Toast";
import FileList from "./components/FileList";
import FolderModal from "./components/FolderModal";

const API_URL = import.meta.env.VITE_API_URL;

const toggleTheme = (currentTheme) =>
  currentTheme === "dark" ? "light" : "dark";

function App() {
  const getInitialTheme = () => {
    const savedTheme = localStorage.getItem("theme");

    if (savedTheme === "light" || savedTheme === "dark") {
      return savedTheme;
    }

    return window.matchMedia("(prefers-color-scheme: dark)").matches
      ? "dark"
      : "light";
  };

  const [theme, setTheme] = useState(getInitialTheme);

  const [currentPage, setCurrentPage] = useState("home");

  const [files, setFiles] = useState([]);

  const [publicFiles, setPublicFiles] = useState([]);

  const [selectedFile, setSelectedFile] = useState(null);
  const [uploadMode, setUploadMode] = useState("file");
  const [selectedFolder, setSelectedFolder] = useState(null);
  const [activeFolder, setActiveFolder] = useState(null);

  const [message, setMessage] = useState("");

  const [messageType, setMessageType] = useState("success");

  const [username, setUsername] = useState(
    localStorage.getItem("username")
  );

  const [role, setRole] = useState(localStorage.getItem("role"));

  const [userId, setUserId] = useState(
    localStorage.getItem("userId") || ""
  );

  const [email, setEmail] = useState("");
  const [emailVerified, setEmailVerified] = useState(false);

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

  const [editVisibility, setEditVisibility] = useState("private");

  const [savingFileDetails, setSavingFileDetails] = useState(false);

  const [previewFile, setPreviewFile] = useState(null);

  const [search, setSearch] = useState("");

  const [visibility, setVisibility] = useState("private");

  const [tier, setTier] = useState("Hot");

  const [showAdmin, setShowAdmin] = useState(false);

  useEffect(() => {
    window.scrollTo({
      top: 0,
      left: 0,
      behavior: "auto",
    });
  }, [currentPage, showAdmin]);

  const [adminOverview, setAdminOverview] = useState(null);

  const [adminUsers, setAdminUsers] = useState([]);

  const [adminFiles, setAdminFiles] = useState([]);

  const [adminLoading, setAdminLoading] = useState(false);

  const [pendingDelete, setPendingDelete] = useState(null);

  const [deleteLoading, setDeleteLoading] = useState(false);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newAccountPassword, setNewAccountPassword] = useState("");
  const [confirmAccountPassword, setConfirmAccountPassword] = useState("");
  const [passwordUpdating, setPasswordUpdating] = useState(false);

  const [deleteAccountPassword, setDeleteAccountPassword] = useState("");
  const [deleteAccountConfirm, setDeleteAccountConfirm] = useState("");
  const [deletingAccount, setDeletingAccount] = useState(false);

  // ================================
  // THEME
  // ================================

  useEffect(() => {
    const root = document.documentElement;

    root.classList.toggle("dark", theme === "dark");

    localStorage.setItem("theme", theme);
  }, [theme]);

  // ================================
  // LOGIN
  // ================================

  const handleLogin = async (
    loggedInUsername,
    loggedInRole,
    loggedInUserId,
    loggedInEmail = "",
    loggedInEmailVerified = false
  ) => {
    try {
      const token = localStorage.getItem("token");

      if (!token) {
        throw new Error("Login token was not found.");
      }

      let resolvedUserId = loggedInUserId;

      // If Login did not provide the user ID, get it
      // directly from the authenticated session.
      if (!resolvedUserId) {
        const response = await fetch(
          `${API_URL}/api/auth/me`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        if (!response.ok) {
          throw new Error("Could not verify logged-in user.");
        }

        const data = await response.json();

        resolvedUserId = data.userId;
        loggedInUsername = data.username;
        loggedInRole = data.role;
        loggedInEmail = data.email || "";
        loggedInEmailVerified = data.emailVerified === true;
      }

      resolvedUserId = String(resolvedUserId);

      // Store the complete new session first.
      localStorage.setItem("username", loggedInUsername);
      localStorage.setItem("role", loggedInRole);
      localStorage.setItem("userId", resolvedUserId);

      // Update React state for the new user.
      setUsername(loggedInUsername);
      setRole(loggedInRole);
      setUserId(resolvedUserId);
      setEmail(loggedInEmail || "");
      setEmailVerified(loggedInEmailVerified === true);

      // Clear data belonging to the previous account.
      setFiles([]);
      setPublicFiles([]);
      setStorageUsage(null);

      setCurrentPage("home");
      setShowAdmin(false);
      setSearch("");
      setAuthMessage("");

    } catch (error) {
      console.error("Login session initialization error:", error);

      localStorage.removeItem("token");
      localStorage.removeItem("username");
      localStorage.removeItem("role");
      localStorage.removeItem("userId");

      setUsername(null);
      setRole(null);
      setUserId("");
      setEmail("");
      setEmailVerified(false);

      setAuthMessage(
        "Could not initialize your account. Please log in again."
      );
    }
  };

  // ================================
  // LOGOUT
  // ================================

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("username");
    localStorage.removeItem("role");
    localStorage.removeItem("userId");

    setUsername(null);
    setRole(null);
    setUserId("");
    setEmail("");
    setEmailVerified(false);

    setFiles([]);
    setPublicFiles([]);
    setStorageUsage(null);
    setSelectedFolder(null);
    setActiveFolder(null);

    setCurrentPage("home");
    setShowAdmin(false);
    setAuthMessage("");
  };

  const handleSessionExpired = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("username");
    localStorage.removeItem("role");
    localStorage.removeItem("userId");

    setUsername(null);
    setRole(null);
    setUserId("");
    setEmail("");
    setEmailVerified(false);

    setFiles([]);
    setPublicFiles([]);
    setStorageUsage(null);
    setSelectedFolder(null);
    setActiveFolder(null);

    setCurrentPage("home");
    setShowAdmin(false);

    setAuthMessage(
      "Your session has expired. Please log in again."
    );
  };

  // ================================
  // AUTHENTICATED FETCH
  // ================================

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

  // ================================
  // FETCH USER FILES
  // ================================

  const fetchFiles = async (searchTerm = "") => {
    try {
      const url =
        `${API_URL}/api/files?search=` + encodeURIComponent(searchTerm);

      const response = await authenticatedFetch(url);

      if (response.status === 401) {
        return;
      }

      const data = await response.json();

      if (!response.ok) {
        setMessageType("error");
        setMessage(data.message || "Could not load files.");
        return;
      }

      setFiles(data);
    } catch (error) {
      console.error("Error fetching files:", error);

      setMessageType("error");
      setMessage("Could not load files.");
    }
  };

  // ================================
  // FETCH PUBLIC FILES
  // ================================

  const fetchPublicFiles = async (searchTerm = "") => {
    try {
      const url =
        `${API_URL}/api/files/public?search=` +
        encodeURIComponent(searchTerm);

      const response = await authenticatedFetch(url);

      if (response.status === 401) {
        return;
      }

      const data = await response.json();

      if (!response.ok) {
        setMessageType("error");
        setMessage(
          data.message || "Could not load public files."
        );
        return;
      }

      setPublicFiles(data);
    } catch (error) {
      console.error("Error fetching public files:", error);

      setMessageType("error");
      setMessage("Could not load public files.");
    }
  };

  // ================================
  // STORAGE USAGE
  // ================================

  const fetchStorageUsage = async () => {
    try {
      const response = await authenticatedFetch(
        `${API_URL}/api/storage/usage`
      );

      if (response.status === 401) {
        return;
      }

      const data = await response.json();

      if (!response.ok) {
        setMessageType("error");
        setMessage(
          data.message || "Could not load storage usage."
        );
        return;
      }

      setStorageUsage(data);
    } catch (error) {
      console.error("Storage usage error:", error);

      setMessageType("error");
      setMessage("Could not load storage usage.");
    }
  };

  // ================================
  // SESSION CHECK
  // ================================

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

        setUserId(String(data.userId));
        setEmail(data.email || "");
        setEmailVerified(data.emailVerified === true);

        localStorage.setItem("username", data.username);

        localStorage.setItem("role", data.role);

        localStorage.setItem("userId", String(data.userId));
      } catch (error) {
        console.error("Session check error:", error);

        localStorage.removeItem("token");
        localStorage.removeItem("username");
        localStorage.removeItem("role");
        localStorage.removeItem("userId");

        setUsername(null);
        setRole(null);
        setUserId("");
        setEmail("");
        setEmailVerified(false);
      } finally {
        setAuthChecking(false);
      }
    };

    checkSession();
  }, []);

  // ================================
  // INITIAL DATA
  // ================================

  useEffect(() => {
    if (authChecking || !username || !userId) {
      return;
    }

    const timer = setTimeout(() => {
      fetchFiles();
      fetchPublicFiles();
      fetchStorageUsage();
    }, 0);

    return () => clearTimeout(timer);
    // Functions below intentionally read the latest auth token from localStorage.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authChecking, username, userId]);

  // ================================
  // SEARCH
  // ================================

  useEffect(() => {
    if (authChecking || !username || !userId) {
      return;
    }

    const timer = setTimeout(() => {
      if (currentPage === "public-files") {
        fetchPublicFiles(search);
      } else {
        fetchFiles(search);
      }
    }, 300);

    return () => clearTimeout(timer);
    // Fetch helpers intentionally stay outside the dependency list to avoid recreating this debounce on every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, authChecking, username, userId, currentPage]);

  // ================================
  // PAGE NAVIGATION
  // ================================

  const handlePageChange = (page) => {
    setCurrentPage(page);
    setSearch("");

    if (page === "admin") {
      if (role === "admin") {
        setShowAdmin(true);
        fetchAdminData();
      }

      return;
    }

    setShowAdmin(false);

    if (page === "public-files") {
      fetchPublicFiles("");
    } else {
      fetchFiles("");
    }
  };

  // ================================
  // ADMIN DATA
  // ================================

  const fetchAdminData = async () => {
    try {
      setAdminLoading(true);

      const [
        overviewResponse,
        usersResponse,
        filesResponse,
      ] = await Promise.all([
        authenticatedFetch(`${API_URL}/api/admin/overview`),

        authenticatedFetch(`${API_URL}/api/admin/users`),

        authenticatedFetch(`${API_URL}/api/admin/files`),
      ]);

      if (
        overviewResponse.status === 401 ||
        usersResponse.status === 401 ||
        filesResponse.status === 401
      ) {
        return;
      }

      const overviewData = await overviewResponse.json();

      const usersData = await usersResponse.json();

      const filesData = await filesResponse.json();

      if (
        !overviewResponse.ok ||
        !usersResponse.ok ||
        !filesResponse.ok
      ) {
        setMessageType("error");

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
      console.error("Admin data error:", error);

      setMessageType("error");
      setMessage("Could not load admin dashboard.");
    } finally {
      setAdminLoading(false);
    }
  };

  // ================================
  // REFRESH
  // ================================

  const refreshData = async () => {
    await fetchFiles(search);
    await fetchPublicFiles(search);
    await fetchStorageUsage();

    if (role === "admin") {
      await fetchAdminData();
    }
  };

  // ================================
  // UPLOAD
  // ================================

  const handleUpload = () => {
    const isFolderUpload = Boolean(selectedFolder) || uploadMode === "folder";

    if (!isFolderUpload && !selectedFile) {
      setMessageType("error");
      setMessage("Please select a file first.");
      return;
    }

    if (
      isFolderUpload &&
      (!selectedFolder ||
        !selectedFolder.files?.length)
    ) {
      setMessageType("error");
      setMessage("Please select a folder first.");
      return;
    }

    if (isFolderUpload && !String(selectedFolder?.name || "").trim()) {
      setMessageType("error");
      setMessage("Please enter a folder name.");
      return;
    }

    const formData = new FormData();

    if (isFolderUpload) {
      selectedFolder.files.forEach((file) => {
        formData.append("files", file);
      });

      formData.append(
        "folderName",
        String(selectedFolder.name).trim()
      );

      formData.append(
        "relativePaths",
        JSON.stringify(
          selectedFolder.relativePaths
        )
      );
    } else {
      formData.append("file", selectedFile);
    }

    formData.append("description", description);
    formData.append("category", category);
    formData.append("visibility", visibility);
    formData.append("tier", tier);

    const xhr = new XMLHttpRequest();

    setUploading(true);
    setUploadProgress(0);
    setMessage("");

    xhr.open(
      "POST",
      `${API_URL}${isFolderUpload
        ? "/api/upload-folder"
        : "/api/upload"
      }`
    );

    const token =
      localStorage.getItem("token");

    xhr.setRequestHeader(
      "Authorization",
      `Bearer ${token}`
    );

    xhr.upload.addEventListener(
      "progress",
      (event) => {
        if (event.lengthComputable) {
          const progress = Math.round(
            (event.loaded /
              event.total) *
            100
          );

          setUploadProgress(progress);
        }
      }
    );

    xhr.addEventListener(
      "load",
      async () => {
        try {
          const data =
            JSON.parse(
              xhr.responseText || "{}"
            );

          if (xhr.status === 401) {
            handleSessionExpired();
            return;
          }

          if (
            xhr.status < 200 ||
            xhr.status >= 300
          ) {
            setMessageType("error");
            setMessage(
              data.message ||
              `${isFolderUpload
                ? "Folder"
                : "File"
              } upload failed.`
            );
            return;
          }

          setSelectedFile(null);
          setSelectedFolder(null);
          setDescription("");
          setCategory("General");
          setVisibility("private");
          setTier("Hot");
          setSearch("");
          setUploadProgress(100);

          const fileInput =
            document.getElementById(
              "fileInput"
            );

          if (fileInput) {
            fileInput.value = "";
          }

          const folderInput =
            document.getElementById(
              "folderInput"
            );

          if (folderInput) {
            folderInput.value = "";
          }

          await refreshData();

          setMessageType("success");
          setMessage(
            data.message ||
            `${isFolderUpload
              ? "Folder"
              : "File"
            } uploaded successfully!`
          );
        } catch (error) {
          console.error(
            "Upload response error:",
            error
          );

          setMessageType("error");
          setMessage(
            `${isFolderUpload
              ? "Folder"
              : "File"
            } upload failed.`
          );
        } finally {
          setUploading(false);
        }
      }
    );

    xhr.addEventListener(
      "error",
      () => {
        setMessageType("error");

        setMessage(
          `${isFolderUpload
            ? "Folder"
            : "File"
          } upload failed.`
        );

        setUploading(false);
        setUploadProgress(0);
      }
    );

    xhr.send(formData);
  };

  // ================================
  // DOWNLOAD
  // ================================

  const handleDownload = async (fileId, fileName = "download") => {
    try {
      const response = await authenticatedFetch(
        `${API_URL}/api/files/${fileId}/download`
      );

      if (response.status === 401) {
        return;
      }

      if (!response.ok) {
        const data = await response.json().catch(() => null);

        setMessageType("error");

        setMessage(data?.message || "Download failed.");

        return;
      }

      const blob = await response.blob();

      const contentType =
        response.headers.get("content-type") || blob.type || "";

      let resolvedFileName =
        fileName || "download";

      if (
        contentType.includes("application/zip") &&
        !resolvedFileName.toLowerCase().endsWith(".zip")
      ) {
        resolvedFileName = `${resolvedFileName}.zip`;
      }

      const url = window.URL.createObjectURL(blob);

      const link = document.createElement("a");

      link.href = url;
      link.download = resolvedFileName;

      document.body.appendChild(link);

      link.click();
      link.remove();

      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error("Download error:", error);

      setMessageType("error");

      setMessage("Download failed.");
    }
  };

  // ================================
  // DELETE
  // ================================

  const handleDelete = (
    fileId,
    fileName = "this item",
    itemType = "file"
  ) => {
    setPendingDelete({
      type: "file",
      id: fileId,
      name: fileName,
      itemType,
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
        setMessageType("error");

        setMessage(data.message || "Delete failed.");

        return;
      }

      setMessageType("success");

      setMessage(data.message);

      setPendingDelete(null);

      await refreshData();
    } catch (error) {
      console.error("Delete error:", error);

      setMessageType("error");

      setMessage("Delete failed.");
    } finally {
      setDeleteLoading(false);
    }
  };

  // ================================
  // TIER
  // ================================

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
        setMessageType("error");

        setMessage(data.message || "Could not change storage tier.");

        return;
      }

      setMessageType("success");

      setMessage(data.message);

      await refreshData();
    } catch (error) {
      console.error("Tier change error:", error);

      setMessageType("error");

      setMessage("Could not change storage tier.");
    }
  };

  // ================================
  // EDIT FILE
  // ================================

  const handleEditFile = (file) => {
    setEditingFile(file);

    setEditFileName(file.name || "");

    setEditDescription(file.metadata?.description || "");

    setEditCategory(file.metadata?.category || "General");

    setEditVisibility(file.visibility || "private");

    setEditTier(file.tier || "Hot");
  };

  // ================================
  // PREVIEW
  // ================================

  const handlePreviewFile = (file) => {
    setPreviewFile(file);
  };

  // ================================
  // SAVE FILE DETAILS
  // ================================

  const handleSaveFileDetails = async () => {
    if (!editingFile) {
      return;
    }

    if (!editFileName.trim()) {
      setMessageType("error");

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
          setMessageType("error");

          setMessage(data.message || "Could not rename file.");

          return;
        }
      }

      // Metadata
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
        setMessageType("error");

        setMessage(
          metadataData.message || "Could not update file details."
        );

        return;
      }

      // Visibility
      if (editVisibility !== editingFile.visibility) {
        const response = await authenticatedFetch(
          `${API_URL}/api/files/${editingFile.id}/visibility`,
          {
            method: "PATCH",
            headers,
            body: JSON.stringify({
              visibility: editVisibility,
            }),
          }
        );

        if (response.status === 401) {
          return;
        }

        const data = await response.json();

        if (!response.ok) {
          setMessageType("error");

          setMessage(
            data.message || "Could not change file visibility."
          );

          return;
        }
      }

      // Tier
      if (editTier !== (editingFile.tier || "Hot")) {
        const response = await authenticatedFetch(
          `${API_URL}/api/files/${editingFile.id}/tier`,
          {
            method: "PATCH",
            headers,
            body: JSON.stringify({
              tier: editTier,
            }),
          }
        );

        if (response.status === 401) {
          return;
        }

        const data = await response.json();

        if (!response.ok) {
          setMessageType("error");

          setMessage(data.message || "Could not change storage tier.");

          return;
        }
      }

      setMessageType("success");

      setMessage("File updated successfully.");

      setEditingFile(null);

      await refreshData();
    } catch (error) {
      console.error("File update error:", error);

      setMessageType("error");

      setMessage("Could not update file.");
    } finally {
      setSavingFileDetails(false);
    }
  };

  // ================================
  // ADMIN VISIBILITY
  // ================================

  const handleAdminVisibilityChange = async (
    fileId,
    newVisibility
  ) => {
    try {
      const response = await authenticatedFetch(
        `${API_URL}/api/files/${fileId}/visibility`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            visibility: newVisibility,
          }),
        }
      );

      if (response.status === 401) {
        return;
      }

      const data = await response.json();

      if (!response.ok) {
        setMessageType("error");

        setMessage(data.message || "Could not change visibility.");

        return;
      }

      setMessageType("success");

      setMessage(data.message);

      await refreshData();
    } catch (error) {
      console.error("Admin visibility error:", error);

      setMessageType("error");

      setMessage("Could not change file visibility.");
    }
  };

  // ================================
  // ADMIN ROLE
  // ================================

  const handleAdminRoleChange = async (
    selectedUserId,
    newRole
  ) => {
    try {
      const response = await authenticatedFetch(
        `${API_URL}/api/admin/users/${selectedUserId}/role`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            role: newRole,
          }),
        }
      );

      if (response.status === 401) {
        return;
      }

      const data = await response.json();

      if (!response.ok) {
        setMessageType("error");

        setMessage(data.message || "Could not change user role.");

        return;
      }

      setMessageType("success");

      setMessage(data.message);

      await fetchAdminData();
    } catch (error) {
      console.error("Admin role change error:", error);

      setMessageType("error");

      setMessage("Could not change user role.");
    }
  };

  // ================================
  // ADMIN DELETE USER
  // ================================

  const handleAdminUserDelete = (
    selectedUserId,
    selectedUsername
  ) => {
    setPendingDelete({
      type: "user",
      id: selectedUserId,
      username: selectedUsername,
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
        setMessageType("error");

        setMessage(data.message || "Could not delete user.");

        return;
      }

      setMessageType("success");

      setMessage(data.message);

      setPendingDelete(null);

      await refreshData();
    } catch (error) {
      console.error("Admin user deletion error:", error);

      setMessageType("error");

      setMessage("Could not delete user.");
    } finally {
      setDeleteLoading(false);
    }
  };

  // ================================
  // SHARE
  // ================================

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
        setMessageType("error");

        setMessage(data.message || "Could not create share link.");

        return;
      }

      await navigator.clipboard.writeText(data.url);

      setMessageType("success");

      setMessage(
        "Temporary share link copied! It expires in 15 minutes."
      );
    } catch (error) {
      console.error("Share error:", error);

      setMessageType("error");

      setMessage("Could not create share link.");
    }
  };

  // ================================
  // ACCOUNT SECURITY
  // ================================

  const handleChangePassword = async (event) => {
    event.preventDefault();

    if (
      !currentPassword ||
      !newAccountPassword ||
      !confirmAccountPassword
    ) {
      setMessageType("error");
      setMessage("Complete all password fields.");
      return;
    }

    if (newAccountPassword.length < 8) {
      setMessageType("error");
      setMessage("New password must be at least 8 characters.");
      return;
    }

    if (
      newAccountPassword !==
      confirmAccountPassword
    ) {
      setMessageType("error");
      setMessage("New passwords do not match.");
      return;
    }

    try {
      setPasswordUpdating(true);

      const response =
        await authenticatedFetch(
          `${API_URL}/api/account/password`,
          {
            method: "PATCH",
            headers: {
              "Content-Type":
                "application/json",
            },
            body: JSON.stringify({
              currentPassword,
              newPassword:
                newAccountPassword,
            }),
          }
        );

      const data =
        await response.json();

      if (!response.ok) {
        setMessageType("error");
        setMessage(
          data.message ||
          "Could not change password."
        );
        return;
      }

      setCurrentPassword("");
      setNewAccountPassword("");
      setConfirmAccountPassword("");

      setMessageType("success");
      setMessage(data.message);
    } catch (error) {
      console.error(
        "Change password error:",
        error
      );

      setMessageType("error");
      setMessage(
        "Could not change password."
      );
    } finally {
      setPasswordUpdating(false);
    }
  };

  const handleDeleteOwnAccount = async (event) => {
    event.preventDefault();

    if (!deleteAccountPassword) {
      setMessageType("error");
      setMessage(
        "Enter your password to delete your account."
      );
      return;
    }

    if (deleteAccountConfirm !== username) {
      setMessageType("error");
      setMessage(
        `Type "${username}" exactly to confirm account deletion.`
      );
      return;
    }

    try {
      setDeletingAccount(true);

      const response =
        await authenticatedFetch(
          `${API_URL}/api/account`,
          {
            method: "DELETE",
            headers: {
              "Content-Type":
                "application/json",
            },
            body: JSON.stringify({
              password:
                deleteAccountPassword,
            }),
          }
        );

      const data =
        await response.json();

      if (!response.ok) {
        setMessageType("error");
        setMessage(
          data.message ||
          "Could not delete account."
        );
        return;
      }

      localStorage.removeItem("token");
      localStorage.removeItem("username");
      localStorage.removeItem("role");
      localStorage.removeItem("userId");

      setUsername(null);
      setRole(null);
      setUserId("");
      setEmail("");
      setEmailVerified(false);
      setFiles([]);
      setPublicFiles([]);
      setStorageUsage(null);
      setSelectedFolder(null);
      setActiveFolder(null);
      setDeleteAccountPassword("");
      setDeleteAccountConfirm("");
      setCurrentPage("home");
      setShowAdmin(false);

      setAuthMessage(
        "Your account and all stored files were permanently deleted."
      );
    } catch (error) {
      console.error(
        "Delete account error:",
        error
      );

      setMessageType("error");
      setMessage(
        "Could not delete account."
      );
    } finally {
      setDeletingAccount(false);
    }
  };

  // ================================
  // LOADING
  // ================================

  if (authChecking) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
        <div className="text-center">
          <div className="mx-auto mb-3 h-8 w-8 animate-spin rounded-full border-4 border-slate-200 border-t-blue-600 dark:border-slate-700 dark:border-t-blue-400" />

          <p className="text-sm text-slate-500 dark:text-slate-400">
            Checking your session...
          </p>
        </div>
      </div>
    );
  }

  // ================================
  // LOGIN SCREEN
  // ================================

  if (!username) {
    return (
      <>
        {authMessage && (
          <div className="fixed left-1/2 top-5 z-50 -translate-x-1/2 rounded-lg border border-amber-200 bg-amber-50 px-5 py-3 text-sm font-medium text-amber-800 shadow dark:border-amber-900 dark:bg-amber-950 dark:text-amber-300">
            {authMessage}
          </div>
        )}

        <Login
          onLogin={handleLogin}
          theme={theme}
          onThemeToggle={() => setTheme(toggleTheme)}
        />
      </>
    );
  }

  // ================================
  // ADMIN DASHBOARD
  // ================================

  if (showAdmin) {
    return (
      <>
        <AdminDashboard
          adminOverview={adminOverview}
          adminUsers={adminUsers}
          adminFiles={adminFiles}
          adminLoading={adminLoading}
          username={username}
          theme={theme}
          setTheme={setTheme}
          onExit={() => {
            setShowAdmin(false);
            setCurrentPage("home");
          }}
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
              : pendingDelete?.itemType === "folder"
                ? "Delete Folder"
                : "Delete File"
          }
          message={
            pendingDelete?.type === "user"
              ? `Are you sure you want to delete "${pendingDelete.username}"? All files owned by this user will also be permanently deleted.`
              : pendingDelete?.itemType === "folder"
                ? `Are you sure you want to delete "${pendingDelete?.name}"? Every file inside this folder will also be permanently deleted from Azure Blob Storage.`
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

        <Toast
          message={message}
          type={messageType}
          onClose={() => setMessage("")}
        />
      </>
    );
  }

  // ================================
  // MAIN APPLICATION
  // ================================

  const myFiles = files.filter(
    (file) => String(file.ownerId) === String(userId)
  );

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950">
      <div className="flex min-h-screen flex-col">
        <Sidebar
          currentPage={currentPage}
          setCurrentPage={handlePageChange}
          username={username}
          role={role}
          theme={theme}
          setTheme={setTheme}
        />

        <main className="flex min-h-screen min-w-0 flex-1 flex-col lg:ml-64">
          <div className="flex flex-1 flex-col px-4 py-6 sm:px-6 sm:py-8">
            <div className="mx-auto w-full max-w-5xl">
              {/* HEADER */}

              <Header
                username={username}
                role={role}
                onLogout={handleLogout}
                theme={theme}
                onThemeToggle={() => setTheme(toggleTheme)}
              />

              {/* HOME */}

              {currentPage === "home" && (
                <div className="space-y-8">
                  {/* Welcome */}
                  <section>
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                      <div>
                        <p className="text-sm font-medium text-blue-600 dark:text-blue-400">
                          Welcome back
                        </p>

                        <h2 className="mt-1 text-2xl font-bold tracking-tight text-slate-950 dark:text-white sm:text-3xl">
                          {username}
                        </h2>

                        <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500 dark:text-slate-400">
                          Manage your files, upload new documents, and keep
                          everything organized in your cloud workspace.
                        </p>
                      </div>

                      <div className="flex shrink-0 items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                        <span className="h-2 w-2 rounded-full bg-emerald-500" />
                        Storage connected
                      </div>
                    </div>
                  </section>

                  {/* Storage */}
                  <section>
                    <StorageUsage storageUsage={storageUsage} />
                  </section>

                  {/* Upload */}
                  <section>
                    <div className="mb-4">
                      <h2 className="text-lg font-semibold text-slate-950 dark:text-white">
                        Upload files or folders
                      </h2>


                    </div>

                    <UploadSection
                      selectedFile={selectedFile}
                      setSelectedFile={setSelectedFile}
                      uploadMode={uploadMode}
                      setUploadMode={setUploadMode}
                      selectedFolder={selectedFolder}
                      setSelectedFolder={setSelectedFolder}
                      description={description}
                      setDescription={setDescription}
                      category={category}
                      setCategory={setCategory}
                      visibility={visibility}
                      setVisibility={setVisibility}
                      tier={tier}
                      setTier={setTier}
                      onUpload={handleUpload}
                      uploading={uploading}
                      uploadProgress={uploadProgress}
                    />
                  </section>

                  {/* Recent files */}
                  <section>
                    <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
                      <div>
                        <h2 className="text-lg font-semibold text-slate-950 dark:text-white">
                          Recent Items
                        </h2>

                        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                          Your most recently uploaded files and folders.
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => setCurrentPage("my-files")}
                        className="self-start text-sm font-medium text-blue-600 transition hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300 sm:self-auto"
                      >
                        View all items →
                      </button>
                    </div>

                    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-6">
                      <FileList
                        files={files
                          .filter(
                            (file) =>
                              String(file.ownerId) === String(userId)
                          )
                          .sort(
                            (a, b) =>
                              new Date(b.lastModified) -
                              new Date(a.lastModified)
                          )
                          .slice(0, 3)
                        }
                        onDownload={handleDownload}
                        onShare={handleShare}
                        onEdit={handleEditFile}
                        onDelete={handleDelete}
                        onPreview={handlePreviewFile}
                        onOpenFolder={setActiveFolder}
                      />
                    </div>
                  </section>
                </div>
              )}

              {/* MY FILES */}

              {currentPage === "my-files" && (
                <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-6">
                  <div className="mb-5 flex items-center justify-between gap-4">
                    <div>
                      <h2 className="text-xl font-semibold text-slate-950 dark:text-slate-100">
                        My Files
                      </h2>

                      <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                        Files and folders uploaded by you.
                      </p>
                    </div>

                    <span className="rounded-full bg-slate-100 px-3 py-1 text-sm font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                      {myFiles.length}{" "}
                      {myFiles.length === 1 ? "item" : "items"}
                    </span>
                  </div>

                  <p className="mb-3 text-sm text-slate-500 dark:text-slate-400">Browse and manage your items.</p>
                  <SearchBar
                    search={search}
                    setSearch={setSearch}
                  />

                  <FileList
                    files={myFiles}
                    onDownload={handleDownload}
                    onShare={handleShare}
                    onEdit={handleEditFile}
                    onDelete={handleDelete}
                    onPreview={handlePreviewFile}
                    onOpenFolder={setActiveFolder}
                  />
                </div>
              )}

              {/* PUBLIC FILES */}

              {currentPage === "public-files" && (
                <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-6">
                  <div className="mb-5 flex items-center justify-between gap-4">
                    <div>
                      <h2 className="text-xl font-semibold text-slate-950 dark:text-slate-100">
                        Public Files
                      </h2>

                      <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                        Files and folders shared publicly by users.
                      </p>
                    </div>

                    <span className="rounded-full bg-slate-100 px-3 py-1 text-sm font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                      {publicFiles.length}{" "}
                      {publicFiles.length === 1 ? "item" : "items"}
                    </span>
                  </div>

                  <p className="mb-3 text-sm text-slate-500 dark:text-slate-400">Explore files shared by the community.</p>
                  <SearchBar
                    search={search}
                    setSearch={setSearch}
                  />

                  <FileList
                    files={publicFiles}
                    onDownload={handleDownload}
                    onShare={handleShare}
                    onEdit={handleEditFile}
                    onDelete={handleDelete}
                    onPreview={handlePreviewFile}
                    onOpenFolder={setActiveFolder}
                  />
                </div>
              )}

              {/* SETTINGS */}

              {currentPage === "settings" && (
                <div className="space-y-6">
                  <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                    <div className="mb-6">
                      <h2 className="text-xl font-semibold text-slate-950 dark:text-slate-100">
                        Settings
                      </h2>

                      <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                        Manage your profile, account security and application preferences.
                      </p>
                    </div>

                    <div className="grid gap-4 md:grid-cols-2">
                      <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-800/50">
                        <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                          Profile
                        </p>
                        <p className="mt-3 text-sm font-semibold text-slate-900 dark:text-slate-100">
                          {username}
                        </p>
                        <p className="mt-1 text-xs capitalize text-slate-500 dark:text-slate-400">
                          Role: {role}
                        </p>
                      </div>

                      <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-800/50">
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                              Email
                            </p>
                            <p className="mt-3 break-all text-sm font-semibold text-slate-900 dark:text-slate-100">
                              {email || "Not configured"}
                            </p>
                          </div>

                          <span
                            className={`rounded-full px-2.5 py-1 text-[11px] font-medium ${emailVerified
                              ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300"
                              : "bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300"
                              }`}
                          >
                            {emailVerified ? "Verified" : "Not verified"}
                          </span>
                        </div>
                      </div>
                    </div>
                  </section>

                  <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                    <div className="mb-5">
                      <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                        Security
                      </h3>
                      <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                        Change your password. Your login session is valid for 7 days.
                      </p>
                    </div>

                    <form
                      onSubmit={handleChangePassword}
                      className="grid gap-4 md:grid-cols-3"
                    >
                      <input
                        type="password"
                        value={currentPassword}
                        onChange={(event) => setCurrentPassword(event.target.value)}
                        placeholder="Current password"
                        autoComplete="current-password"
                        className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:ring-blue-950"
                      />

                      <input
                        type="password"
                        value={newAccountPassword}
                        onChange={(event) => setNewAccountPassword(event.target.value)}
                        placeholder="New password (8+ characters)"
                        autoComplete="new-password"
                        className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:ring-blue-950"
                      />

                      <input
                        type="password"
                        value={confirmAccountPassword}
                        onChange={(event) => setConfirmAccountPassword(event.target.value)}
                        placeholder="Confirm new password"
                        autoComplete="new-password"
                        className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:ring-blue-950"
                      />

                      <div className="md:col-span-3">
                        <button
                          type="submit"
                          disabled={passwordUpdating}
                          className="rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:opacity-50 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-white"
                        >
                          {passwordUpdating ? "Updating..." : "Change password"}
                        </button>
                      </div>
                    </form>
                  </section>

                  <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                    <div className="flex items-center justify-between gap-4">
                      <div>
                        <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                          Appearance
                        </h3>
                        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                          Switch between light and dark mode.
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => setTheme(toggleTheme)}
                        className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                      >
                        {theme === "dark" ? "Light Mode" : "Dark Mode"}
                      </button>
                    </div>
                  </section>

                  <section className="rounded-2xl border border-red-200 bg-red-50/50 p-6 shadow-sm dark:border-red-950 dark:bg-red-950/10">
                    <div className="mb-5">
                      <h3 className="text-base font-semibold text-red-700 dark:text-red-300">
                        Delete account
                      </h3>
                      <p className="mt-1 max-w-3xl text-sm leading-6 text-red-600/80 dark:text-red-300/70">
                        This permanently deletes your account and every file inside your files and folders from Azure Blob Storage. This action cannot be undone.
                      </p>
                    </div>

                    <form onSubmit={handleDeleteOwnAccount} className="grid gap-4 md:grid-cols-2">
                      <div>
                        <label className="mb-2 block text-xs font-semibold text-red-700 dark:text-red-300">
                          Type your username to confirm
                        </label>
                        <input
                          type="text"
                          value={deleteAccountConfirm}
                          onChange={(event) => setDeleteAccountConfirm(event.target.value)}
                          placeholder={username}
                          className="w-full rounded-xl border border-red-200 bg-white px-4 py-3 text-sm outline-none transition focus:border-red-400 focus:ring-2 focus:ring-red-100 dark:border-red-900 dark:bg-slate-900 dark:text-slate-100 dark:focus:ring-red-950"
                        />
                      </div>

                      <div>
                        <label className="mb-2 block text-xs font-semibold text-red-700 dark:text-red-300">
                          Current password
                        </label>
                        <input
                          type="password"
                          value={deleteAccountPassword}
                          onChange={(event) => setDeleteAccountPassword(event.target.value)}
                          placeholder="Enter your password"
                          autoComplete="current-password"
                          className="w-full rounded-xl border border-red-200 bg-white px-4 py-3 text-sm outline-none transition focus:border-red-400 focus:ring-2 focus:ring-red-100 dark:border-red-900 dark:bg-slate-900 dark:text-slate-100 dark:focus:ring-red-950"
                        />
                      </div>

                      <div className="md:col-span-2">
                        <button
                          type="submit"
                          disabled={deletingAccount}
                          className="rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-red-700 disabled:opacity-50"
                        >
                          {deletingAccount ? "Deleting account..." : "Permanently delete account"}
                        </button>
                      </div>
                    </form>
                  </section>
                </div>
              )}

              {activeFolder && (
                <FolderModal
                  folder={activeFolder}
                  onClose={() => setActiveFolder(null)}
                  onPreview={setPreviewFile}
                  onRefresh={refreshData}
                  isPreviewing={Boolean(previewFile)}
                  onMessage={(text, type = "error") => {
                    setMessageType(type);
                    setMessage(text);
                  }}
                />
              )}

              {/* EDIT MODAL */}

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

              {/* DELETE MODAL */}

              <ConfirmModal
                open={pendingDelete !== null}
                title={
                  pendingDelete?.type === "user"
                    ? "Delete User"
                    : pendingDelete?.itemType === "folder"
                      ? "Delete Folder"
                      : "Delete File"
                }
                message={
                  pendingDelete?.type === "user"
                    ? `Are you sure you want to delete "${pendingDelete.username}"? All files owned by this user will also be permanently deleted.`
                    : pendingDelete?.itemType === "folder"
                      ? `Are you sure you want to delete "${pendingDelete?.name}"? Every file inside this folder will also be permanently deleted from Azure Blob Storage.`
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

              {/* PREVIEW */}

              {previewFile && (
                <PreviewModal
                  file={previewFile}
                  onClose={() => setPreviewFile(null)}
                />
              )}
            </div>

            <footer className="mt-auto border-t border-slate-200 py-5 text-center text-sm text-slate-500 dark:border-slate-800 dark:text-slate-500">
              Cloud File Manager <span className="mx-1.5">•</span> Azure Blob Storage
            </footer>
          </div>
        </main>
      </div>

      <Toast
        message={message}
        type={messageType}
        onClose={() => setMessage("")}
      />
    </div>
  );
}

export default App;