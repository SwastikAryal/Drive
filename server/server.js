require("dotenv").config();

const express = require("express");
const multer = require("multer");
const cors = require("cors");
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

const PORT = process.env.PORT || 5000;
app.use(express.json());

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

app.post("/api/upload", upload.single("file"), async (req, res) => {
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

app.get("/api/files", async (req, res) => {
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

app.get("/api/files/:name/download", async (req, res) => {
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

app.delete("/api/files/:name", async (req, res) => {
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

app.post("/api/files/:name/share", async (req, res) => {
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