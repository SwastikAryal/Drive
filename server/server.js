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

// Path to the users.json file
const usersFilePath = path.join(__dirname, "users.json");

const getUsers = () => {
  return JSON.parse(fs.readFileSync(usersFilePath, "utf8"));
};

const saveUsers = (users) => {
  fs.writeFileSync(
    usersFilePath,
    JSON.stringify(users, null, 2)
  );
};

// Middleware to authenticate JWT token
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers.authorization;

  const token = authHeader && authHeader.split(" ")[1];

  if (!token) {
    return res.status(401).json({
      message: "Authentication required",
    });
  }

  jwt.verify(token, process.env.JWT_SECRET, (error, user) => {
    if (error) {
      return res.status(403).json({
        message: "Invalid or expired token",
      });
    }

    req.user = user;

    next();
  });
};

//Register API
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

    const hashedPassword = await bcrypt.hash(password, 10);

    const newUser = {
      id: Date.now().toString(),
      username,
      password: hashedPassword,
    };

    users.push(newUser);

    saveUsers(users);

    res.status(201).json({
      message: "User registered successfully",
    });
  } catch (error) {
    console.error("Registration error:", error.message);

    res.status(500).json({
      message: "Registration failed",
    });
  }
});

//Login API
app.post("/api/auth/login", async (req, res) => {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      return res.status(400).json({
        message: "Username and password are required",
      });
    }

    const users = getUsers();

    const user = users.find(
      (user) => user.username === username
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
      },
      process.env.JWT_SECRET,
      {
        expiresIn: "2h",
      }
    );

    res.json({
      message: "Login successful",
      token,
      username: user.username,
    });
  } catch (error) {
    console.error("Login error:", error.message);

    res.status(500).json({
      message: "Login failed",
    });
  }
});

const PORT = process.env.PORT || 5000;

const storage = multer.memoryStorage();
const upload = multer({ storage });

app.get("/", (req, res) => {
  res.send("Cloud File Manager API is running!");
});

app.get("/api/test-azure", async (req, res) => {
  try {
    const exists = await containerClient.exists();

    res.json({
      connected: true,
      container: process.env.AZURE_STORAGE_CONTAINER_NAME,
      exists: exists,
    });
  } catch (error) {
    console.error("Azure connection error:", error.message);

    res.status(500).json({
      connected: false,
      error: error.message,
    });
  }
});

app.post("/api/upload", authenticateToken, upload.single("file"), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: "No file selected" });
    }

    const blobClient = containerClient.getBlockBlobClient(req.file.originalname);

    const metadata = {
      description: req.body.description || "",
      category: req.body.category || "General",
    };

    await blobClient.uploadData(req.file.buffer, {
      blobHTTPHeaders: {
        blobContentType: req.file.mimetype,
      },
      metadata,
    });

    res.json({
      message: "File uploaded successfully!",
      fileName: req.file.originalname,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Upload failed" });
  }
});

app.get("/api/files", authenticateToken, async (req, res) => {
  try {
    const search = String(req.query.search || "")
      .toLowerCase()
      .trim();

    console.log("Search term:", search);

    const files = [];

    for await (const blob of containerClient.listBlobsFlat({
      includeMetadata: true,
    })) {
      const metadata = blob.metadata || {};

      const fileName = blob.name.toLowerCase();
      const description = String(metadata.description || "").toLowerCase();
      const category = String(metadata.category || "").toLowerCase();

      const matchesSearch =
        search === "" ||
        fileName.includes(search) ||
        description.includes(search) ||
        category.includes(search);

      if (!matchesSearch) {
        continue;
      }

      files.push({
        name: blob.name,
        size: blob.properties.contentLength,
        lastModified: blob.properties.lastModified,
        metadata,
      });
    }

    res.json(files);
  } catch (error) {
    console.error("Error listing files:", error.message);

    res.status(500).json({
      message: "Failed to retrieve files",
    });
  }
});

app.get("/api/files/:name/download", authenticateToken, async (req, res) => {
  try {
    const fileName = req.params.name;

    const blobClient = containerClient.getBlobClient(fileName);

    const exists = await blobClient.exists();

    if (!exists) {
      return res.status(404).json({
        message: "File not found",
      });
    }

    const downloadResponse = await blobClient.download();

    res.setHeader(
      "Content-Type",
      downloadResponse.contentType || "application/octet-stream"
    );

    res.setHeader(
      "Content-Disposition",
      `attachment; filename="${fileName}"`
    );

    downloadResponse.readableStreamBody.pipe(res);
  } catch (error) {
    console.error("Download error:", error.message);

    res.status(500).json({
      message: "Download failed",
    });
  }
});

app.delete("/api/files/:name", authenticateToken, async (req, res) => {
  try {
    const fileName = req.params.name;

    const blobClient = containerClient.getBlobClient(fileName);

    const deleted = await blobClient.deleteIfExists();

    if (!deleted) {
      return res.status(404).json({
        message: "File not found",
      });
    }

    res.json({
      message: "File deleted successfully!",
      fileName,
    });
  } catch (error) {
    console.error("Delete error:", error.message);

    res.status(500).json({
      message: "Delete failed",
    });
  }
});

app.post("/api/files/:name/share", authenticateToken, async (req, res) => {
  try {
    const fileName = req.params.name;

    const blobClient = containerClient.getBlobClient(fileName);

    const exists = await blobClient.exists();

    if (!exists) {
      return res.status(404).json({
        message: "File not found",
      });
    }

    const startsOn = new Date();
    const expiresOn = new Date(
      startsOn.getTime() + 15 * 60 * 1000
    );

    const sasToken = generateBlobSASQueryParameters(
      {
        containerName: process.env.AZURE_STORAGE_CONTAINER_NAME,
        blobName: fileName,
        permissions: BlobSASPermissions.parse("r"),
        startsOn,
        expiresOn,
      },
      sharedKeyCredential
    ).toString();

    const shareUrl =
      `https://${accountName}.blob.core.windows.net/` +
      `${process.env.AZURE_STORAGE_CONTAINER_NAME}/` +
      `${encodeURIComponent(fileName)}?${sasToken}`;

    res.json({
      message: "Temporary sharing link generated!",
      expiresAt: expiresOn,
      url: shareUrl,
    });
  } catch (error) {
    console.error("Share error:", error.message);

    res.status(500).json({
      message: "Failed to generate sharing link",
    });
  }
});

app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});