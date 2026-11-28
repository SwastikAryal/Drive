
const pool = require("./db");

// Convert a PostgreSQL user row into the
// JavaScript object format used by the application.
const mapUser = (row) => {
  if (!row) return null;

  return {
    id: row.id,
    username: row.username,
    password: row.password_hash,
    role: row.role,
    email: row.email,
    emailVerified: row.email_verified,
    pendingEmail: row.pending_email,
    createdAt: row.created_at,
  };
};

// Convert a PostgreSQL file row into the
// JavaScript object format used by the application.
const mapFile = (row) => ({
  id: row.id,
  type: row.type || "file",
  ownerId: row.owner_id,
  blobName: row.blob_name,
  originalName: row.original_name,
  visibility: row.visibility,
  description: row.description || "",
  category: row.category || "General",
  tier: row.tier || "Hot",
  contentType: row.content_type,
  size: Number(row.size || 0),
  createdAt: row.created_at,
  metadata: row.metadata || undefined,
});

// USERS

async function getUsers() {
  const result = await pool.query(
    "SELECT * FROM users ORDER BY username"
  );

  return result.rows.map(mapUser);
}

async function getUserById(userId) {
  const result = await pool.query(
    "SELECT * FROM users WHERE id = $1",
    [String(userId)]
  );

  return mapUser(result.rows[0]);
}

async function getUserByEmail(email) {
  const result = await pool.query(
    `SELECT * FROM users
     WHERE LOWER(email) = LOWER($1)`,
    [String(email).trim()]
  );

  return mapUser(result.rows[0]);
}

// FILES AND FOLDERS

async function getFiles() {
  const filesResult = await pool.query(
    "SELECT * FROM files ORDER BY created_at DESC"
  );

  const records = filesResult.rows.map(mapFile);

  const folderIds = records
    .filter((record) => record.type === "folder")
    .map((record) => record.id);

  if (folderIds.length === 0) {
    return records;
  }

  const childrenResult = await pool.query(
    `SELECT *
     FROM folder_items
     WHERE folder_id = ANY($1::text[])
     ORDER BY folder_id, relative_path`,
    [folderIds]
  );

  const childrenByFolder = new Map();

  for (const row of childrenResult.rows) {
    const child = {
      id: row.id,
      name: row.name,
      relativePath: row.relative_path,
      blobName: row.blob_name,
      contentType: row.content_type,
      size: Number(row.size || 0),
    };

    if (!childrenByFolder.has(row.folder_id)) {
      childrenByFolder.set(row.folder_id, []);
    }

    childrenByFolder.get(row.folder_id).push(child);
  }

  for (const record of records) {
    if (record.type === "folder") {
      record.children =
        childrenByFolder.get(record.id) || [];
    }
  }

  return records;
}

async function findFileRecord(fileId) {
  const result = await pool.query(
    "SELECT * FROM files WHERE id = $1",
    [String(fileId)]
  );

  if (result.rows.length === 0) {
    return null;
  }

  const record = mapFile(result.rows[0]);

  if (record.type === "folder") {
    const childrenResult = await pool.query(
      `SELECT *
       FROM folder_items
       WHERE folder_id = $1
       ORDER BY relative_path`,
      [record.id]
    );

    record.children = childrenResult.rows.map(
      (row) => ({
        id: row.id,
        name: row.name,
        relativePath: row.relative_path,
        blobName: row.blob_name,
        contentType: row.content_type,
        size: Number(row.size || 0),
      })
    );
  }

  return record;
}


// AUTHENTICATION AND USER WRITES

async function getUserByLogin(identifier) {
  const result = await pool.query(
    `SELECT * FROM users
     WHERE LOWER(username) = LOWER($1)
        OR LOWER(email) = LOWER($1)
     LIMIT 1`,
    [String(identifier).trim()]
  );

  return mapUser(result.rows[0]);
}

async function createUserWithVerificationCode(user, verification) {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const userResult = await client.query(
      `INSERT INTO users
        (id, username, password_hash, role, email, email_verified)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [
        user.id,
        user.username,
        user.password,
        user.role || "user",
        user.email || null,
        Boolean(user.emailVerified),
      ]
    );

    await client.query(
      `INSERT INTO verification_codes
        (user_id, purpose, code_hash, expires_at, target_email)
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (user_id, purpose)
       DO UPDATE SET
         code_hash = EXCLUDED.code_hash,
         expires_at = EXCLUDED.expires_at,
         target_email = EXCLUDED.target_email`,
      [
        user.id,
        verification.purpose,
        verification.codeHash,
        verification.expiresAt,
        verification.targetEmail || null,
      ]
    );

    await client.query("COMMIT");

    return mapUser(userResult.rows[0]);
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

async function updateUser(userId, updates) {
  const allowedColumns = {
    username: "username",
    password: "password_hash",
    role: "role",
    email: "email",
    emailVerified: "email_verified",
    pendingEmail: "pending_email",
  };

  const entries = Object.entries(updates).filter(
    ([key]) => allowedColumns[key]
  );

  if (entries.length === 0) {
    return getUserById(userId);
  }

  const values = [String(userId)];
  const assignments = entries.map(([key, value], index) => {
    values.push(value);
    return `${allowedColumns[key]} = $${index + 2}`;
  });

  const result = await pool.query(
    `UPDATE users
     SET ${assignments.join(", ")}
     WHERE id = $1
     RETURNING *`,
    values
  );

  return mapUser(result.rows[0]);
}

async function setVerificationCode(
  userId,
  purpose,
  codeHash,
  expiresAt,
  targetEmail = null
) {
  await pool.query(
    `INSERT INTO verification_codes
      (user_id, purpose, code_hash, expires_at, target_email)
     VALUES ($1, $2, $3, $4, $5)
     ON CONFLICT (user_id, purpose)
     DO UPDATE SET
       code_hash = EXCLUDED.code_hash,
       expires_at = EXCLUDED.expires_at,
       target_email = EXCLUDED.target_email`,
    [userId, purpose, codeHash, expiresAt, targetEmail]
  );
}

async function getVerificationCode(userId, purpose) {
  const result = await pool.query(
    `SELECT user_id, purpose, code_hash, expires_at, target_email
     FROM verification_codes
     WHERE user_id = $1 AND purpose = $2`,
    [userId, purpose]
  );

  const row = result.rows[0];

  if (!row) return null;

  return {
    userId: row.user_id,
    purpose: row.purpose,
    codeHash: row.code_hash,
    expiresAt: row.expires_at,
    targetEmail: row.target_email,
  };
}

async function deleteVerificationCode(userId, purpose) {
  await pool.query(
    `DELETE FROM verification_codes
     WHERE user_id = $1 AND purpose = $2`,
    [userId, purpose]
  );
}

async function deleteUser(userId) {
  await pool.query(
    "DELETE FROM users WHERE id = $1",
    [String(userId)]
  );
}

async function deleteUserAndOwnedRecords(userId) {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    await client.query(
      "DELETE FROM folder_items WHERE folder_id IN (SELECT id FROM files WHERE owner_id = $1)",
      [String(userId)]
    );
    await client.query(
      "DELETE FROM files WHERE owner_id = $1",
      [String(userId)]
    );
    await client.query(
      "DELETE FROM verification_codes WHERE user_id = $1",
      [String(userId)]
    );
    await client.query(
      "DELETE FROM users WHERE id = $1",
      [String(userId)]
    );

    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

async function verifyUserEmail(userId) {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    await client.query(
      `UPDATE users
       SET email_verified = TRUE
       WHERE id = $1`,
      [String(userId)]
    );

    await client.query(
      `DELETE FROM verification_codes
       WHERE user_id = $1
       AND purpose = 'verify'`,
      [String(userId)]
    );

    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}


async function completeEmailSetup(userId) {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const result = await client.query(
      `UPDATE users
       SET email = pending_email,
           email_verified = TRUE,
           pending_email = NULL
       WHERE id = $1
         AND pending_email IS NOT NULL
       RETURNING *`,
      [String(userId)]
    );

    if (result.rows.length === 0) {
      throw new Error("No pending email setup found");
    }

    await client.query(
      `DELETE FROM verification_codes
       WHERE user_id = $1
         AND purpose = 'setup'`,
      [String(userId)]
    );

    await client.query("COMMIT");

    return mapUser(result.rows[0]);
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

async function resetUserPassword(userId, passwordHash) {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    await client.query(
      "UPDATE users SET password_hash = $1 WHERE id = $2",
      [passwordHash, String(userId)]
    );
    await client.query(
      "DELETE FROM verification_codes WHERE user_id = $1 AND purpose = 'reset'",
      [String(userId)]
    );

    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

async function createFileRecord(record) {
  const result = await pool.query(
    `INSERT INTO files
      (id, owner_id, type, blob_name, original_name, visibility,
       description, category, tier, content_type, size, created_at, metadata)
     VALUES ($1, $2, 'file', $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
     RETURNING *`,
    [
      String(record.id),
      String(record.ownerId),
      record.blobName || null,
      record.originalName,
      record.visibility || "private",
      record.description || "",
      record.category || "General",
      record.tier || "Hot",
      record.contentType || null,
      Number(record.size || 0),
      record.createdAt ? new Date(record.createdAt) : new Date(),
      record.metadata ? JSON.stringify(record.metadata) : null,
    ]
  );

  return mapFile(result.rows[0]);
}

async function createFolderRecord(record) {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const folderResult = await client.query(
      `INSERT INTO files
        (id, owner_id, type, blob_name, original_name, visibility,
         description, category, tier, content_type, size, created_at, metadata)
       VALUES ($1, $2, 'folder', NULL, $3, $4, $5, $6, $7, NULL, $8, $9, $10)
       RETURNING *`,
      [
        String(record.id),
        String(record.ownerId),
        record.originalName,
        record.visibility || "private",
        record.description || "",
        record.category || "General",
        record.tier || "Hot",
        Number(record.size || 0),
        record.createdAt ? new Date(record.createdAt) : new Date(),
        record.metadata ? JSON.stringify(record.metadata) : null,
      ]
    );

    for (const child of record.children || []) {
      await client.query(
        `INSERT INTO folder_items
          (id, folder_id, name, relative_path, blob_name, content_type, size)
         VALUES ($1, $2, $3, $4, $5, $6, $7)`,
        [
          String(child.id),
          String(record.id),
          child.name,
          child.relativePath,
          child.blobName,
          child.contentType || null,
          Number(child.size || 0),
        ]
      );
    }

    await client.query("COMMIT");

    return mapFile(folderResult.rows[0]);
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

async function updateFileRecord(fileId, updates) {
  const allowedColumns = {
    originalName: "original_name",
    visibility: "visibility",
    description: "description",
    category: "category",
    tier: "tier",
  };

  const entries = Object.entries(updates).filter(([key]) => allowedColumns[key]);

  if (entries.length === 0) {
    return findFileRecord(fileId);
  }

  const values = [String(fileId)];
  const assignments = entries.map(([key, value], index) => {
    values.push(value);
    return `${allowedColumns[key]} = $${index + 2}`;
  });

  const result = await pool.query(
    `UPDATE files SET ${assignments.join(", ")} WHERE id = $1 RETURNING *`,
    values
  );

  if (result.rows.length === 0) {
    return null;
  }

  return findFileRecord(fileId);
}

async function deleteFileRecord(fileId) {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");
    await client.query(
      "DELETE FROM folder_items WHERE folder_id = $1",
      [String(fileId)]
    );
    await client.query(
      "DELETE FROM files WHERE id = $1",
      [String(fileId)]
    );
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

async function deleteFolderItemRecord(folderId, itemId) {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const result = await client.query(
      `DELETE FROM folder_items
       WHERE folder_id = $1 AND id = $2
       RETURNING size`,
      [String(folderId), String(itemId)]
    );

    if (result.rows.length === 0) {
      await client.query("COMMIT");
      return false;
    }

    await client.query(
      `UPDATE files
       SET size = GREATEST(size - $1, 0)
       WHERE id = $2 AND type = 'folder'`,
      [result.rows[0].size, String(folderId)]
    );

    await client.query("COMMIT");
    return true;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}


module.exports = {
  mapUser,
  mapFile,

  getUsers,
  getUserById,
  getUserByEmail,
  getUserByLogin,

  getFiles,
  findFileRecord,

  createUserWithVerificationCode,
  updateUser,
  setVerificationCode,
  getVerificationCode,
  deleteVerificationCode,
  deleteUser,
  deleteUserAndOwnedRecords,
  verifyUserEmail,
  completeEmailSetup,
  resetUserPassword,
  createFileRecord,
  createFolderRecord,
  updateFileRecord,
  deleteFileRecord,
  deleteFolderItemRecord,
};
