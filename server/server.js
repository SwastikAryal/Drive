require("dotenv").config();

const express = require("express");
const multer = require("multer");
const cors = require("cors");
const fs = require("fs");
const path = require("path");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const {
  containerClient,
  accountName,
  sharedKeyCredential,
  generateBlobSASQueryParameters,
  BlobSASPermissions,
} = require("./config/azure");

const app = express();

app.use(cors());
app.use(express.json());

const usersFilePath = path.join(__dirname, "users.json");
const filesFilePath = path.join(__dirname, "files.json");

const getUsers = () => {
  return JSON.parse(fs.readFileSync(usersFilePath, "utf8"));
};

const saveUsers = (users) => {
  fs.writeFileSync(
    usersFilePath,
    JSON.stringify(users, null, 2)
  );
};

const getFiles = () => {
  return JSON.parse(fs.readFileSync(filesFilePath, "utf8"));
};

const saveFiles = (files) => {
  fs.writeFileSync(
    filesFilePath,
    JSON.stringify(files, null, 2)
  );
};

const findFileRecord = (fileId) => {
  const files = getFiles();

  return files.find(
    (file) => file.id === fileId
  );
};

const authenticateToken = (req, res, next) => {
  const authHeader = req.headers.authorization;
  const token =
    authHeader && authHeader.split(" ")[1];

  if (!token) {
    return res.status(401).json({
      message: "Authentication required",
    });
  }

  jwt.verify(
    token,
    process.env.JWT_SECRET,
    (error, user) => {
      if (error) {
        return res.status(401).json({
          message: "Invalid or expired token",
        });
      }

      req.user = user;
      next();
    }
  );
};

const requireAdmin = (req, res, next) => {
  if (req.user.role !== "admin") {
    return res.status(403).json({
      message: "Administrator access required",
    });
  }

  next();
};

// ================================
// AUTH
// ================================

app.post("/api/auth/register", async (req, res) => {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      return res.status(400).json({
        message: "Username and password are required",
      });
    }

    const users = getUsers();

    const existingUser = users.find(
      (user) => user.username === username
    );

    if (existingUser) {
      return res.status(409).json({
        message: "Username already exists",
      });
    }

    const hashedPassword = await bcrypt.hash(
      password,
      10
    );

    const newUser = {
      id: Date.now().toString(),
      username,
      password: hashedPassword,
      role: "user",
    };

    users.push(newUser);
    saveUsers(users);

    res.status(201).json({
      message: "User registered successfully",
    });
  } catch (error) {
    console.error(
      "Registration error:",
      error.message
    );

    res.status(500).json({
      message: "Registration failed",
    });
  }
});

app.post("/api/auth/login", async (req, res) => {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      return res.status(400).json({
        message:
          "Username and password are required",
      });
    }

    const users = getUsers();

    const user = users.find(
      (item) => item.username === username
    );

    if (!user) {
      return res.status(401).json({
        message: "Invalid username or password",
      });
    }

    const passwordMatch = await bcrypt.compare(
      password,
      user.password
    );

    if (!passwordMatch) {
      return res.status(401).json({
        message: "Invalid username or password",
      });
    }

    const token = jwt.sign(
      {
        userId: user.id,
        username: user.username,
        role: user.role,
      },
      process.env.JWT_SECRET,
      {
        expiresIn: "7d",
      }
    );

    res.json({
      message: "Login successful",
      token,
      username: user.username,
      role: user.role,
      userId: user.id,
    });
  } catch (error) {
    console.error(
      "Login error:",
      error.message
    );

    res.status(500).json({
      message: "Login failed",
    });
  }
});

app.get(
  "/api/auth/me",
  authenticateToken,
  (req, res) => {
    res.json({
      userId: req.user.userId,
      username: req.user.username,
      role: req.user.role,
    });
  }
);

// ================================
// BASIC
// ================================

const PORT = process.env.PORT || 5000;

const storage = multer.memoryStorage();

const upload = multer({
  storage,
});

app.get("/", (req, res) => {
  res.send(
    "Cloud File Manager API is running!"
  );
});

app.get("/api/health", (req, res) => {
  res.json({
    status: "ok",
    message: "Backend is running",
  });
});

app.get("/api/test-azure", async (req, res) => {
  try {
    const exists =
      await containerClient.exists();

    res.json({
      connected: true,
      container:
        process.env.AZURE_STORAGE_CONTAINER_NAME,
      exists,
      accountName,
    });
  } catch (error) {
    console.error(
      "Azure connection error:",
      error.message
    );

    res.status(500).json({
      connected: false,
      error: error.message,
    });
  }
});

// ================================
// UPLOAD
// ================================

app.post(
  "/api/upload",
  authenticateToken,
  upload.single("file"),
  async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({
          message: "No file selected",
        });
      }

      const files = getFiles();

      const userFiles = files.filter(
        (file) =>
          String(file.ownerId) ===
          String(req.user.userId)
      );

      const usedBytes = userFiles.reduce(
        (total, file) =>
          total + Number(file.size || 0),
        0
      );

      const quotaBytes =
        10 * 1024 * 1024 * 1024;

      const incomingFileSize =
        req.file.size;

      if (
        usedBytes + incomingFileSize >
        quotaBytes
      ) {
        return res.status(413).json({
          message:
            "Storage quota exceeded. You do not have enough storage space for this file.",
          usedBytes,
          quotaBytes,
          remainingBytes: Math.max(
            quotaBytes - usedBytes,
            0
          ),
        });
      }

      const description =
        req.body.description || "";

      const category =
        req.body.category || "General";

      const visibility =
        req.body.visibility || "private";

      const tier =
        req.body.tier || "Hot";

      const allowedCategories = [
        "General",
        "Documents",
        "Images",
        "Videos",
        "Audio",
        "Other",
      ];

      const allowedTiers = [
        "Hot",
        "Cool",
        "Cold",
        "Archive",
      ];

      if (
        !allowedCategories.includes(category)
      ) {
        return res.status(400).json({
          message: "Invalid category",
        });
      }

      if (
        !["private", "public"].includes(
          visibility
        )
      ) {
        return res.status(400).json({
          message: "Invalid visibility",
        });
      }

      if (!allowedTiers.includes(tier)) {
        return res.status(400).json({
          message: "Invalid storage tier",
        });
      }

      const fileId =
        `file-${Date.now()}-${Math.random()
          .toString(36)
          .substring(2, 8)}`;

      const blobName =
        `users/${req.user.userId}/${fileId}-${req.file.originalname}`;

      const blobClient =
        containerClient.getBlockBlobClient(
          blobName
        );

      const metadata = {
        description,
        category,
      };

      await blobClient.uploadData(
        req.file.buffer,
        {
          blobHTTPHeaders: {
            blobContentType:
              req.file.mimetype,
          },
          metadata,
          tier,
        }
      );

      const fileRecord = {
        id: fileId,
        ownerId: req.user.userId,
        blobName,
        originalName:
          req.file.originalname,
        visibility,
        description,
        category,
        tier,
        contentType:
          req.file.mimetype,
        size: req.file.size,
        createdAt:
          new Date().toISOString(),
      };

      files.push(fileRecord);
      saveFiles(files);

      res.json({
        message:
          "File uploaded successfully!",
        fileName:
          req.file.originalname,
        fileId: fileRecord.id,
        visibility,
      });
    } catch (error) {
      console.error(
        "Upload error:",
        error.message
      );

      res.status(500).json({
        message: "Upload failed",
      });
    }
  }
);

// ================================
// FILE LIST
// ================================

app.get(
  "/api/files",
  authenticateToken,
  async (req, res) => {
    try {
      const search = String(
        req.query.search || ""
      )
        .toLowerCase()
        .trim();

      const files = getFiles();

      let visibleFiles;

      if (req.user.role === "admin") {
        visibleFiles = files;
      } else {
        visibleFiles = files.filter(
          (file) =>
            String(file.ownerId) ===
            String(req.user.userId) ||
            file.visibility === "public"
        );
      }

      const filteredFiles =
        visibleFiles.filter((file) => {
          if (!search) {
            return true;
          }

          const fileName = String(
            file.originalName || ""
          ).toLowerCase();

          const description = String(
            file.description || ""
          ).toLowerCase();

          const category = String(
            file.category || ""
          ).toLowerCase();

          return (
            fileName.includes(search) ||
            description.includes(search) ||
            category.includes(search)
          );
        });

      const responseFiles =
        filteredFiles.map((file) => ({
          id: file.id,
          name: file.originalName,
          size: file.size,
          lastModified:
            file.createdAt,
          metadata: {
            description:
              file.description || "",
            category:
              file.category ||
              "General",
          },
          visibility:
            file.visibility ||
            "private",
          tier:
            file.tier || "Hot",
          ownerId: file.ownerId,
        }));

      res.json(responseFiles);
    } catch (error) {
      console.error(
        "Error listing files:",
        error.message
      );

      res.status(500).json({
        message:
          "Failed to retrieve files",
      });
    }
  }
);

// ================================
// PUBLIC FILES
// ================================

app.get(
  "/api/files/public",
  authenticateToken,
  async (req, res) => {
    try {
      const search = String(
        req.query.search || ""
      )
        .toLowerCase()
        .trim();

      const files = getFiles();
      const users = getUsers();

      const publicFiles = files.filter(
        (file) =>
          file.visibility === "public"
      );

      const filteredFiles =
        publicFiles.filter((file) => {
          if (!search) {
            return true;
          }

          const fileName = String(
            file.originalName || ""
          ).toLowerCase();

          const description = String(
            file.description || ""
          ).toLowerCase();

          const category = String(
            file.category || ""
          ).toLowerCase();

          return (
            fileName.includes(search) ||
            description.includes(search) ||
            category.includes(search)
          );
        });

      const responseFiles =
        filteredFiles.map((file) => {
          const owner = users.find(
            (user) =>
              String(user.id) ===
              String(file.ownerId)
          );

          return {
            id: file.id,
            name: file.originalName,
            size: file.size,
            lastModified:
              file.createdAt,
            metadata: {
              description:
                file.description || "",
              category:
                file.category ||
                "General",
            },
            visibility: "public",
            tier:
              file.tier || "Hot",
            ownerId: file.ownerId,
            owner: owner
              ? owner.username
              : "Unknown",
          };
        });

      res.json(responseFiles);
    } catch (error) {
      console.error(
        "Public files error:",
        error.message
      );

      res.status(500).json({
        message:
          "Failed to retrieve public files",
      });
    }
  }
);

// ================================
// STORAGE USAGE
// ================================

app.get(
  "/api/storage/usage",
  authenticateToken,
  async (req, res) => {
    try {
      const files = getFiles();

      const userFiles =
        files.filter(
          (file) =>
            String(file.ownerId) ===
            String(req.user.userId)
        );

      const usedBytes =
        userFiles.reduce(
          (total, file) =>
            total +
            Number(file.size || 0),
          0
        );

      const quotaBytes =
        10 * 1024 * 1024 * 1024;

      const remainingBytes =
        Math.max(
          quotaBytes - usedBytes,
          0
        );

      res.json({
        usedBytes,
        quotaBytes,
        remainingBytes,
        fileCount:
          userFiles.length,
      });
    } catch (error) {
      console.error(
        "Storage usage error:",
        error.message
      );

      res.status(500).json({
        message:
          "Failed to calculate storage usage",
      });
    }
  }
);

// ================================
// DOWNLOAD
// ================================

app.get(
  "/api/files/:id/download",
  authenticateToken,
  async (req, res) => {
    try {
      const file =
        findFileRecord(req.params.id);

      if (!file) {
        return res.status(404).json({
          message: "File not found",
        });
      }

      const isOwner =
        String(file.ownerId) ===
        String(req.user.userId);

      const isAdmin =
        req.user.role === "admin";

      const isPublic =
        file.visibility === "public";

      if (
        !isOwner &&
        !isAdmin &&
        !isPublic
      ) {
        return res.status(403).json({
          message:
            "You do not have permission to download this file",
        });
      }

      const blobClient =
        containerClient.getBlobClient(
          file.blobName
        );

      const exists =
        await blobClient.exists();

      if (!exists) {
        return res.status(404).json({
          message:
            "File not found in Azure Storage",
        });
      }

      const downloadResponse =
        await blobClient.download();

      res.setHeader(
        "Content-Type",
        downloadResponse.contentType ||
        file.contentType ||
        "application/octet-stream"
      );

      res.setHeader(
        "Content-Disposition",
        `attachment; filename="${file.originalName}"`
      );

      downloadResponse
        .readableStreamBody
        .pipe(res);
    } catch (error) {
      console.error(
        "Download error:",
        error.message
      );

      res.status(500).json({
        message: "Download failed",
      });
    }
  }
);

// ================================
// PREVIEW
// ================================

app.get(
  "/api/files/:id/preview",
  authenticateToken,
  async (req, res) => {
    try {
      const file =
        findFileRecord(req.params.id);

      if (!file) {
        return res.status(404).json({
          message: "File not found",
        });
      }

      const isOwner =
        String(file.ownerId) ===
        String(req.user.userId);

      const isAdmin =
        req.user.role === "admin";

      const isPublic =
        file.visibility === "public";

      if (
        !isOwner &&
        !isAdmin &&
        !isPublic
      ) {
        return res.status(403).json({
          message:
            "You do not have permission to preview this file",
        });
      }

      const blobClient =
        containerClient.getBlobClient(
          file.blobName
        );

      const exists =
        await blobClient.exists();

      if (!exists) {
        return res.status(404).json({
          message:
            "File does not exist in Azure Blob Storage",
        });
      }

      const downloadResponse =
        await blobClient.download();

      res.setHeader(
        "Content-Type",
        downloadResponse.contentType ||
        file.contentType ||
        "application/octet-stream"
      );

      res.setHeader(
        "Content-Disposition",
        "inline"
      );

      downloadResponse
        .readableStreamBody
        .pipe(res);
    } catch (error) {
      console.error(
        "Preview error:",
        error.message
      );

      res.status(500).json({
        message:
          "Failed to preview file",
      });
    }
  }
);

// ================================
// STORAGE TIER
// ================================

app.patch(
  "/api/files/:id/tier",
  authenticateToken,
  async (req, res) => {
    try {
      const file =
        findFileRecord(req.params.id);

      if (!file) {
        return res.status(404).json({
          message: "File not found",
        });
      }

      const isOwner =
        String(file.ownerId) ===
        String(req.user.userId);

      const isAdmin =
        req.user.role === "admin";

      if (!isOwner && !isAdmin) {
        return res.status(403).json({
          message:
            "You do not have permission to change this file's storage tier",
        });
      }

      const { tier } = req.body;

      const allowedTiers = [
        "Hot",
        "Cool",
        "Cold",
        "Archive",
      ];

      if (!allowedTiers.includes(tier)) {
        return res.status(400).json({
          message:
            "Invalid storage tier. Choose Hot, Cool, Cold, or Archive.",
        });
      }

      const blobClient =
        containerClient.getBlobClient(
          file.blobName
        );

      const exists =
        await blobClient.exists();

      if (!exists) {
        return res.status(404).json({
          message:
            "File not found in Azure Storage",
        });
      }

      await blobClient.setAccessTier(
        tier
      );

      const files = getFiles();

      const updatedFiles =
        files.map((item) => {
          if (item.id === file.id) {
            return {
              ...item,
              tier,
            };
          }

          return item;
        });

      saveFiles(updatedFiles);

      res.json({
        message:
          `Storage tier changed to ${tier}`,
        tier,
      });
    } catch (error) {
      console.error(
        "Tier change error:",
        error.message
      );

      res.status(500).json({
        message:
          "Failed to change storage tier",
      });
    }
  }
);

// ================================
// RENAME
// ================================

app.patch(
  "/api/files/:id/rename",
  authenticateToken,
  async (req, res) => {
    try {
      const files = getFiles();

      const file = files.find(
        (item) =>
          item.id === req.params.id
      );

      if (!file) {
        return res.status(404).json({
          message: "File not found",
        });
      }

      const isOwner =
        String(file.ownerId) ===
        String(req.user.userId);

      const isAdmin =
        req.user.role === "admin";

      if (!isOwner && !isAdmin) {
        return res.status(403).json({
          message:
            "You do not have permission to rename this file",
        });
      }

      const { name } = req.body;

      if (!name || !name.trim()) {
        return res.status(400).json({
          message:
            "File name is required",
        });
      }

      const newName = name.trim();

      if (newName.length > 255) {
        return res.status(400).json({
          message:
            "File name is too long",
        });
      }

      const updatedFiles =
        files.map((item) => {
          if (item.id === file.id) {
            return {
              ...item,
              originalName: newName,
            };
          }

          return item;
        });

      saveFiles(updatedFiles);

      res.json({
        message:
          "File renamed successfully",
        fileName: newName,
      });
    } catch (error) {
      console.error(
        "Rename file error:",
        error.message
      );

      res.status(500).json({
        message:
          "Failed to rename file",
      });
    }
  }
);

// ================================
// METADATA
// ================================

app.patch(
  "/api/files/:id/metadata",
  authenticateToken,
  async (req, res) => {
    try {
      const files = getFiles();

      const file = files.find(
        (item) =>
          item.id === req.params.id
      );

      if (!file) {
        return res.status(404).json({
          message: "File not found",
        });
      }

      const isOwner =
        String(file.ownerId) ===
        String(req.user.userId);

      const isAdmin =
        req.user.role === "admin";

      if (!isOwner && !isAdmin) {
        return res.status(403).json({
          message:
            "You do not have permission to edit this file",
        });
      }

      const {
        description,
        category,
      } = req.body;

      const allowedCategories = [
        "General",
        "Documents",
        "Images",
        "Videos",
        "Audio",
        "Other",
      ];

      if (
        category !== undefined &&
        !allowedCategories.includes(
          category
        )
      ) {
        return res.status(400).json({
          message:
            "Invalid category",
        });
      }

      const updatedFiles =
        files.map((item) => {
          if (item.id === file.id) {
            return {
              ...item,
              description:
                description !==
                  undefined
                  ? String(
                    description
                  ).trim()
                  : item.description ||
                  "",
              category:
                category !==
                  undefined
                  ? category
                  : item.category ||
                  "General",
            };
          }

          return item;
        });

      saveFiles(updatedFiles);

      res.json({
        message:
          "File details updated successfully",
      });
    } catch (error) {
      console.error(
        "Update metadata error:",
        error.message
      );

      res.status(500).json({
        message:
          "Failed to update file details",
      });
    }
  }
);

// ================================
// DELETE
// ================================

app.delete(
  "/api/files/:id",
  authenticateToken,
  async (req, res) => {
    try {
      const file =
        findFileRecord(req.params.id);

      if (!file) {
        return res.status(404).json({
          message: "File not found",
        });
      }

      const isOwner =
        String(file.ownerId) ===
        String(req.user.userId);

      const isAdmin =
        req.user.role === "admin";

      if (!isOwner && !isAdmin) {
        return res.status(403).json({
          message:
            "You do not have permission to delete this file",
        });
      }

      const blobClient =
        containerClient.getBlobClient(
          file.blobName
        );

      const deleted =
        await blobClient.deleteIfExists();

      if (!deleted) {
        return res.status(404).json({
          message:
            "File not found in Azure Storage",
        });
      }

      const files = getFiles();

      const updatedFiles =
        files.filter(
          (item) =>
            item.id !== file.id
        );

      saveFiles(updatedFiles);

      res.json({
        message:
          "File deleted successfully!",
        fileName:
          file.originalName,
      });
    } catch (error) {
      console.error(
        "Delete error:",
        error.message
      );

      res.status(500).json({
        message: "Delete failed",
      });
    }
  }
);

// ================================
// SHARE
// ================================

app.post(
  "/api/files/:id/share",
  authenticateToken,
  async (req, res) => {
    try {
      const file =
        findFileRecord(req.params.id);

      if (!file) {
        return res.status(404).json({
          message: "File not found",
        });
      }

      const isOwner =
        String(file.ownerId) ===
        String(req.user.userId);

      const isAdmin =
        req.user.role === "admin";

      if (!isOwner && !isAdmin) {
        return res.status(403).json({
          message:
            "You do not have permission to share this file",
        });
      }

      const blobClient =
        containerClient.getBlobClient(
          file.blobName
        );

      const exists =
        await blobClient.exists();

      if (!exists) {
        return res.status(404).json({
          message:
            "File not found in Azure Storage",
        });
      }

      const startsOn =
        new Date();

      const expiresOn =
        new Date(
          startsOn.getTime() +
          15 * 60 * 1000
        );

      const sasToken =
        generateBlobSASQueryParameters(
          {
            containerName:
              process.env
                .AZURE_STORAGE_CONTAINER_NAME,
            blobName:
              file.blobName,
            permissions:
              BlobSASPermissions.parse(
                "r"
              ),
            startsOn,
            expiresOn,
          },
          sharedKeyCredential
        ).toString();

      const shareUrl =
        `${blobClient.url}?${sasToken}`;

      res.json({
        message:
          "Temporary sharing link generated!",
        url: shareUrl,
        expiresAt: expiresOn,
      });
    } catch (error) {
      console.error(
        "Share error:",
        error.message
      );

      res.status(500).json({
        message:
          "Failed to generate sharing link",
      });
    }
  }
);

// ================================
// VISIBILITY
// ================================

app.patch(
  "/api/files/:id/visibility",
  authenticateToken,
  async (req, res) => {
    try {
      const files = getFiles();

      const file = files.find(
        (item) =>
          item.id === req.params.id
      );

      if (!file) {
        return res.status(404).json({
          message: "File not found",
        });
      }

      const isOwner =
        String(file.ownerId) ===
        String(req.user.userId);

      const isAdmin =
        req.user.role === "admin";

      if (!isOwner && !isAdmin) {
        return res.status(403).json({
          message:
            "You do not have permission to change this file's visibility",
        });
      }

      const { visibility } =
        req.body;

      if (
        !["private", "public"].includes(
          visibility
        )
      ) {
        return res.status(400).json({
          message:
            "Visibility must be either private or public",
        });
      }

      const updatedFiles =
        files.map((item) => {
          if (item.id === file.id) {
            return {
              ...item,
              visibility,
            };
          }

          return item;
        });

      saveFiles(updatedFiles);

      res.json({
        message:
          "File visibility updated successfully",
        visibility,
      });
    } catch (error) {
      console.error(
        "Update visibility error:",
        error.message
      );

      res.status(500).json({
        message:
          "Failed to update file visibility",
      });
    }
  }
);

// ================================
// CATEGORY
// ================================

app.patch(
  "/api/files/:id/category",
  authenticateToken,
  async (req, res) => {
    try {
      const files = getFiles();

      const fileIndex =
        files.findIndex(
          (file) =>
            file.id === req.params.id
        );

      if (fileIndex === -1) {
        return res.status(404).json({
          message: "File not found",
        });
      }

      const file =
        files[fileIndex];

      const isOwner =
        String(file.ownerId) ===
        String(req.user.userId);

      const isAdmin =
        req.user.role === "admin";

      if (!isOwner && !isAdmin) {
        return res.status(403).json({
          message:
            "You do not have permission to modify this file.",
        });
      }

      const { category } =
        req.body;

      const allowedCategories = [
        "General",
        "Documents",
        "Images",
        "Videos",
        "Audio",
        "Other",
      ];

      if (
        !allowedCategories.includes(
          category
        )
      ) {
        return res.status(400).json({
          message:
            "Invalid category.",
        });
      }

      file.category = category;

      file.metadata = {
        ...(file.metadata || {}),
        category,
      };

      saveFiles(files);

      res.json({
        message:
          "File category updated successfully.",
        file,
      });
    } catch (error) {
      console.error(
        "Category update error:",
        error.message
      );

      res.status(500).json({
        message:
          "Failed to update file category.",
      });
    }
  }
);

// ================================
// ADMIN ROLE
// ================================

app.patch(
  "/api/admin/users/:id/role",
  authenticateToken,
  requireAdmin,
  async (req, res) => {
    try {
      const users = getUsers();

      const user = users.find(
        (item) =>
          String(item.id) ===
          String(req.params.id)
      );

      if (!user) {
        return res.status(404).json({
          message: "User not found",
        });
      }

      if (
        String(user.id) ===
        String(req.user.userId)
      ) {
        return res.status(400).json({
          message:
            "You cannot change your own role",
        });
      }

      const { role } =
        req.body;

      if (
        !["user", "admin"].includes(
          role
        )
      ) {
        return res.status(400).json({
          message:
            "Role must be user or admin",
        });
      }

      const updatedUsers =
        users.map((item) => {
          if (
            String(item.id) ===
            String(user.id)
          ) {
            return {
              ...item,
              role,
            };
          }

          return item;
        });

      saveUsers(updatedUsers);

      res.json({
        message:
          `User role changed to ${role}`,
        role,
      });
    } catch (error) {
      console.error(
        "Admin role change error:",
        error.message
      );

      res.status(500).json({
        message:
          "Failed to change user role",
      });
    }
  }
);

// ================================
// ADMIN DELETE USER
// ================================

app.delete(
  "/api/admin/users/:id",
  authenticateToken,
  requireAdmin,
  async (req, res) => {
    try {
      const users = getUsers();

      const user = users.find(
        (item) =>
          String(item.id) ===
          String(req.params.id)
      );

      if (!user) {
        return res.status(404).json({
          message: "User not found",
        });
      }

      if (
        String(user.id) ===
        String(req.user.userId)
      ) {
        return res.status(400).json({
          message:
            "You cannot delete your own account",
        });
      }

      const allFiles =
        getFiles();

      const userFiles =
        allFiles.filter(
          (file) =>
            String(file.ownerId) ===
            String(user.id)
        );

      for (const file of userFiles) {
        try {
          const blobClient =
            containerClient.getBlobClient(
              file.blobName
            );

          await blobClient.deleteIfExists();
        } catch (error) {
          console.error(
            `Failed to delete blob ${file.blobName}:`,
            error.message
          );
        }
      }

      const remainingUsers =
        users.filter(
          (item) =>
            String(item.id) !==
            String(user.id)
        );

      const remainingFiles =
        allFiles.filter(
          (file) =>
            String(file.ownerId) !==
            String(user.id)
        );

      saveUsers(
        remainingUsers
      );

      saveFiles(
        remainingFiles
      );

      res.json({
        message:
          `User ${user.username} deleted successfully`,
      });
    } catch (error) {
      console.error(
        "Admin user deletion error:",
        error.message
      );

      res.status(500).json({
        message:
          "Failed to delete user",
      });
    }
  }
);

// ================================
// ADMIN OVERVIEW
// ================================

app.get(
  "/api/admin/overview",
  authenticateToken,
  requireAdmin,
  async (req, res) => {
    try {
      const users = getUsers();
      const files = getFiles();

      const totalUsers =
        users.length;

      const totalFiles =
        files.length;

      const totalStorage =
        files.reduce(
          (total, file) =>
            total +
            Number(file.size || 0),
          0
        );

      const tierCounts = {
        Hot: 0,
        Cool: 0,
        Cold: 0,
        Archive: 0,
      };

      files.forEach((file) => {
        const tier =
          file.tier || "Hot";

        if (
          tierCounts[tier] !==
          undefined
        ) {
          tierCounts[tier]++;
        }
      });

      res.json({
        totalUsers,
        totalFiles,
        totalStorage,
        tierCounts,
      });
    } catch (error) {
      console.error(
        "Admin overview error:",
        error.message
      );

      res.status(500).json({
        message:
          "Failed to load admin overview",
      });
    }
  }
);

// ================================
// ADMIN USERS
// ================================

app.get(
  "/api/admin/users",
  authenticateToken,
  requireAdmin,
  async (req, res) => {
    try {
      const users = getUsers();
      const files = getFiles();

      const responseUsers =
        users.map((user) => {
          const userFiles =
            files.filter(
              (file) =>
                String(file.ownerId) ===
                String(user.id)
            );

          const storageUsed =
            userFiles.reduce(
              (total, file) =>
                total +
                Number(
                  file.size || 0
                ),
              0
            );

          return {
            id: user.id,
            username:
              user.username,
            role: user.role,
            fileCount:
              userFiles.length,
            storageUsed,
          };
        });

      res.json(
        responseUsers
      );
    } catch (error) {
      console.error(
        "Admin users error:",
        error.message
      );

      res.status(500).json({
        message:
          "Failed to load users",
      });
    }
  }
);

// ================================
// ADMIN FILES
// ================================

app.get(
  "/api/admin/files",
  authenticateToken,
  requireAdmin,
  async (req, res) => {
    try {
      const files = getFiles();
      const users = getUsers();

      const responseFiles =
        files.map((file) => {
          const owner =
            users.find(
              (user) =>
                String(user.id) ===
                String(file.ownerId)
            );

          return {
            id: file.id,
            name:
              file.originalName,
            owner: owner
              ? owner.username
              : "Unknown",
            ownerId:
              file.ownerId,
            size: file.size,
            visibility:
              file.visibility ||
              "private",
            tier:
              file.tier || "Hot",
            category:
              file.category ||
              "General",
            description:
              file.description ||
              "",
            createdAt:
              file.createdAt,
          };
        });

      res.json(
        responseFiles
      );
    } catch (error) {
      console.error(
        "Admin files error:",
        error.message
      );

      res.status(500).json({
        message:
          "Failed to load all files",
      });
    }
  }
);

app.listen(PORT, () => {
  console.log(
    `Server running at http://localhost:${PORT}`
  );
});