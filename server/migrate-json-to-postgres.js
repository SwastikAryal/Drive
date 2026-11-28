
require("dotenv").config();

const fs = require("fs");
const path = require("path");
const pool = require("./db");

const usersPath = path.join(__dirname, "users.json");
const filesPath = path.join(__dirname, "files.json");

function readJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, "utf8"));
}

function parseDate(value, label) {
  if (value === undefined || value === null || value === "") {
    throw new Error(`Missing timestamp: ${label}`);
  }

  // Support Unix timestamps in seconds or milliseconds.
  const normalized =
    typeof value === "number" && value < 1e12
      ? value * 1000
      : value;

  const date = new Date(normalized);

  if (Number.isNaN(date.getTime())) {
    throw new Error(`Invalid timestamp: ${label}`);
  }

  return date.toISOString();
}

async function migrate() {
  const users = readJson(usersPath);
  const files = readJson(filesPath);

  if (!Array.isArray(users) || !Array.isArray(files)) {
    throw new Error("JSON data must contain arrays.");
  }

  const userIds = new Set(users.map((user) => String(user.id)));

  // Validate ownership before inserting anything.
  for (const file of files) {
    if (!userIds.has(String(file.ownerId))) {
      throw new Error(
        `File ${file.id} references an unknown owner.`
      );
    }

    if (file.type === "folder" && !Array.isArray(file.children)) {
      throw new Error(
        `Folder ${file.id} has an invalid children array.`
      );
    }
  }

  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    // 1. Migrate users.
    for (const user of users) {
      await client.query(
        `INSERT INTO users (
          id,
          username,
          password_hash,
          role,
          email,
          email_verified
        )
        VALUES ($1, $2, $3, $4, $5, $6)
        ON CONFLICT (id) DO UPDATE SET
          username = EXCLUDED.username,
          password_hash = EXCLUDED.password_hash,
          role = EXCLUDED.role,
          email = EXCLUDED.email,
          email_verified = EXCLUDED.email_verified`,
        [
          String(user.id),
          user.username,
          user.password,
          user.role || "user",
          user.email || null,
          Boolean(user.emailVerified),
        ]
      );
    }

    // 2. Migrate files and folders.
    for (const file of files) {
      const isFolder = file.type === "folder";

      await client.query(
        `INSERT INTO files (
          id,
          owner_id,
          type,
          blob_name,
          original_name,
          visibility,
          description,
          category,
          tier,
          content_type,
          size,
          created_at,
          metadata
        )
        VALUES (
          $1, $2, $3, $4, $5, $6, $7,
          $8, $9, $10, $11, $12, $13
        )
        ON CONFLICT (id) DO UPDATE SET
          owner_id = EXCLUDED.owner_id,
          type = EXCLUDED.type,
          blob_name = EXCLUDED.blob_name,
          original_name = EXCLUDED.original_name,
          visibility = EXCLUDED.visibility,
          description = EXCLUDED.description,
          category = EXCLUDED.category,
          tier = EXCLUDED.tier,
          content_type = EXCLUDED.content_type,
          size = EXCLUDED.size,
          created_at = EXCLUDED.created_at,
          metadata = EXCLUDED.metadata`,
        [
          String(file.id),
          String(file.ownerId),
          isFolder ? "folder" : "file",
          file.blobName || null,
          file.originalName,
          file.visibility || "private",
          file.description || "",
          file.category || "General",
          file.tier || null,
          file.contentType || null,
          Number(file.size || 0),
          parseDate(file.createdAt, `file ${file.id}`),
          file.metadata ? JSON.stringify(file.metadata) : null,
        ]
      );

      // 3. Migrate children belonging to folders.
      if (isFolder) {
        for (const child of file.children) {
          await client.query(
            `INSERT INTO folder_items (
              id,
              folder_id,
              name,
              relative_path,
              blob_name,
              content_type,
              size
            )
            VALUES ($1, $2, $3, $4, $5, $6, $7)
            ON CONFLICT (id) DO UPDATE SET
              folder_id = EXCLUDED.folder_id,
              name = EXCLUDED.name,
              relative_path = EXCLUDED.relative_path,
              blob_name = EXCLUDED.blob_name,
              content_type = EXCLUDED.content_type,
              size = EXCLUDED.size`,
            [
              String(child.id),
              String(file.id),
              child.name,
              child.relativePath,
              child.blobName,
              child.contentType || null,
              Number(child.size || 0),
            ]
          );
        }
      }
    }

    await client.query("COMMIT");

    console.log("\nMigration completed successfully!");
    console.log(`Users processed: ${users.length}`);
    console.log(`File/folder records processed: ${files.length}`);

    const childCount = files
      .filter((file) => file.type === "folder")
      .reduce(
        (total, folder) => total + folder.children.length,
        0
      );

    console.log(`Folder children processed: ${childCount}`);
  } catch (error) {
    await client.query("ROLLBACK");
    console.error("\nMigration failed. Transaction rolled back.");
    throw error;
  } finally {
    client.release();
    await pool.end();
  }
}

migrate().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
