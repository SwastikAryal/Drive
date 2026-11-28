require("dotenv").config();

const express = require("express");
const multer = require("multer");
const cors = require("cors");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const crypto = require("crypto");
const db = require("./db-helpers");

const {
  containerClient,
  accountName,
  sharedKeyCredential,
  generateBlobSASQueryParameters,
  BlobSASPermissions,
} = require("./config/azure");

const app = express();

const allowedOrigins = [
  "http://localhost:5173",
  "https://drive.aryalswastik.com.np",
];

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }

      return callback(new Error("Not allowed by CORS"));
    },
  })
);
app.use(express.json());

const getUsers = () => db.getUsers();
const getFiles = () => db.getFiles();
const findFileRecord = (fileId) => db.findFileRecord(fileId);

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


const AUTH_TOKEN_EXPIRES_IN = "7d";
const CODE_TTL_MS = 10 * 60 * 1000;
const MAX_FOLDER_FILES = 500;
const MAX_FOLDER_BYTES = 1024 * 1024 * 1024;

const normalizeEmail = (value = "") =>
  String(value).trim().toLowerCase();

const isValidEmail = (value = "") =>
  /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizeEmail(value));

const isStrongEnoughPassword = (value = "") =>
  String(value).length >= 8;

const createSixDigitCode = () =>
  String(crypto.randomInt(100000, 1000000));

const hashCode = (value = "") =>
  crypto
    .createHash("sha256")
    .update(String(value))
    .digest("hex");

const createAuthToken = (user) =>
  jwt.sign(
    {
      userId: user.id,
      username: user.username,
      role: user.role,
    },
    process.env.JWT_SECRET,
    {
      expiresIn: AUTH_TOKEN_EXPIRES_IN,
    }
  );

const getUserById = (userId) => db.getUserById(userId);

const getUserByEmail = (email) => db.getUserByEmail(email);

const maskEmail = (email = "") => {
  const normalized = normalizeEmail(email);
  const [name, domain] = normalized.split("@");

  if (!name || !domain) {
    return "";
  }

  const visible =
    name.length <= 2
      ? `${name[0] || "*"}*`
      : `${name.slice(0, 2)}${"*".repeat(
        Math.max(name.length - 2, 2)
      )}`;

  return `${visible}@${domain}`;
};

const escapeHtml = (value = "") =>
  String(value).replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[character]);

const getEmailTemplate = ({
  purpose,
  username,
  code,
}) => {
  const templates = {
    register: {
      subject: "Welcome to Cloud File Manager | Verify your email",
      heading: "Verify your email address",
      message:
        "Welcome to Cloud File Manager! Please verify your email address to activate your account.",
      codeLabel: "Your secure verification code",
    },
    verify: {
      subject: "Verify your email address | Cloud File Manager",
      heading: "Verify your email address",
      message:
        "Use this secure code to verify your email address.",
      codeLabel: "Your secure verification code",
    },
    reset: {
      subject: "Reset your password | Cloud File Manager",
      heading: "Reset your password",
      message:
        "We received a request to reset your Cloud File Manager password. Enter this code to continue.",
      codeLabel: "Your password reset code",
    },
    passwordchange: {
      subject: "Your password was changed | Cloud File Manager",
      heading: "Password changed",
      message:
        "Your Cloud File Manager password was changed successfully. If you did not make this change, reset your password immediately.",
    },
  };
  const template =
    templates[purpose] || templates.verify;
  const greetingName =
    String(username || "there")
      .replace(/[\r\n\t]+/g, " ")
      .trim() || "there";
  const expiryMinutes = Math.ceil(
    CODE_TTL_MS / 60_000
  );
  const hasCode = Boolean(code);
  const escapedCode = escapeHtml(code);
  const escapedName = escapeHtml(greetingName);
  const changedAt = new Date().toUTCString();
  const codeContent = hasCode
    ? `
      <p style="margin:24px 0 8px;color:#475569;font-size:14px">${template.codeLabel}</p>
      <div style="padding:18px 16px;border:1px solid #dbeafe;border-radius:12px;background:#eff6ff;text-align:center">
        <span style="color:#1d4ed8;font-size:32px;font-weight:700;letter-spacing:8px">${escapedCode}</span>
      </div>
      <p style="margin:14px 0 0;color:#64748b;font-size:13px">This code expires after ${expiryMinutes} minutes.</p>
    `
    : `
      <p style="margin:20px 0 0;color:#64748b;font-size:13px">Changed on ${escapeHtml(changedAt)}.</p>
    `;
  const textContent = hasCode
    ? `${template.message}\n\n${template.codeLabel}: ${code}\nThis code expires after ${expiryMinutes} minutes.`
    : `${template.message}\n\nChanged on ${changedAt}. If you did not make this change, reset your password immediately.`;

  return {
    subject: template.subject,
    text:
      `Cloud File Manager\n\n${template.heading}\n\nHello ${greetingName},\n\n` +
      `${textContent}\n\nCloud File Manager · Secure cloud storage`,
    html: `<!doctype html>
      <html lang="en">
        <body style="margin:0;padding:32px 12px;background:#f1f5f9;font-family:Arial,sans-serif;color:#0f172a">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;margin:0 auto;border:1px solid #e2e8f0;border-radius:16px;background:#ffffff">
            <tr>
              <td style="padding:28px 32px 12px">
                <p style="margin:0;color:#2563eb;font-size:13px;font-weight:700;letter-spacing:1px;text-transform:uppercase">Cloud File Manager</p>
                <h1 style="margin:24px 0 12px;font-size:26px;line-height:1.25">${template.heading}</h1>
                <p style="margin:0;color:#334155;font-size:15px">Hello ${escapedName},</p>
                <p style="margin:12px 0 0;color:#475569;font-size:15px;line-height:1.6">${template.message}</p>
                ${codeContent}
              </td>
            </tr>
            <tr>
              <td style="padding:20px 32px 28px;border-top:1px solid #e2e8f0">
                <p style="margin:0;color:#64748b;font-size:12px">Cloud File Manager · Secure cloud storage</p>
                ${hasCode ? '<p style="margin:8px 0 0;color:#94a3b8;font-size:12px">If you did not request this, you can ignore this email.</p>' : ""}
              </td>
            </tr>
          </table>
        </body>
      </html>`,
  };
};

const sendAccountEmail = async ({
  to,
  code,
  purpose,
  username,
}) => {
  const template = getEmailTemplate({
    purpose,
    username,
    code,
  });

  if (
    String(process.env.EMAIL_DEV_MODE || "").toLowerCase() === "true"
  ) {
    console.log(
      `[EMAIL_DEV_MODE] ${template.subject} for ${to}${code ? `: ${code}` : ""}`
    );
    return;
  }

  const apiKey =
    process.env.RESEND_API_KEY;
  const from =
    process.env.EMAIL_FROM;

  if (!apiKey || !from) {
    throw new Error(
      "Email is not configured. Set RESEND_API_KEY and EMAIL_FROM, or set EMAIL_DEV_MODE=true for local testing."
    );
  }

  const response = await fetch(
    "https://api.resend.com/emails",
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: [to],
        subject: template.subject,
        text: template.text,
        html: template.html,
      }),
    }
  );

  if (!response.ok) {
    const data =
      await response.json().catch(() => null);

    throw new Error(
      data?.message ||
      "Email provider rejected the message"
    );
  }
};

const notifyPasswordChanged = async (user, action) => {
  if (!user.email || user.emailVerified !== true) {
    console.warn(
      `${action} notification skipped: no verified email address`
    );
    return;
  }

  try {
    await sendAccountEmail({
      to: user.email,
      purpose: "passwordchange",
      username: user.username,
    });
  } catch (error) {
    console.error(
      `${action} notification email error:`,
      error.message
    );
  }
};

const sanitizePathSegment = (value = "") =>
  String(value)
    .replace(/\\/g, "/")
    .split("/")
    .filter(
      (segment) =>
        segment &&
        segment !== "." &&
        segment !== ".."
    )
    .join("/");

const getRecordBlobNames = (record) => {
  if (
    record?.type === "folder" &&
    Array.isArray(record.children)
  ) {
    return record.children
      .map((child) => child.blobName)
      .filter(Boolean);
  }

  return record?.blobName
    ? [record.blobName]
    : [];
};

const deleteRecordBlobs = async (
  record,
  { strict = false } = {}
) => {
  const blobNames = getRecordBlobNames(record);
  const failures = [];

  for (const blobName of blobNames) {
    try {
      const blobClient =
        containerClient.getBlobClient(blobName);
      await blobClient.deleteIfExists();
    } catch (error) {
      failures.push({
        blobName,
        message: error.message,
      });

      console.error(
        `Failed to delete blob ${blobName}:`,
        error.message
      );
    }
  }

  if (strict && failures.length > 0) {
    throw new Error(
      `Could not delete ${failures.length} Azure blob(s)`
    );
  }

  return {
    deleted:
      blobNames.length - failures.length,
    failures,
  };
};

const canAccessRecord = (record, user) => {
  const isOwner =
    String(record.ownerId) === String(user.userId);
  const isAdmin = user.role === "admin";
  const isPublic =
    record.visibility === "public";

  return isOwner || isAdmin || isPublic;
};

const mapRecordForResponse = (
  record,
  ownerName
) => ({
  id: record.id,
  type: record.type || "file",
  name: record.originalName,
  size: Number(record.size || 0),
  lastModified: record.createdAt,
  metadata: {
    description: record.description || "",
    category: record.category || "General",
  },
  visibility: record.visibility || "private",
  tier: record.tier || "Hot",
  ownerId: record.ownerId,
  ...(ownerName
    ? {
      owner: ownerName,
    }
    : {}),
  ...(record.type === "folder"
    ? {
      itemCount: Array.isArray(record.children)
        ? record.children.length
        : 0,
    }
    : {
      contentType: record.contentType || "",
    }),
});

const CRC32_TABLE = (() => {
  const table = new Uint32Array(256);

  for (let index = 0; index < 256; index += 1) {
    let value = index;

    for (let bit = 0; bit < 8; bit += 1) {
      value =
        value & 1
          ? 0xedb88320 ^ (value >>> 1)
          : value >>> 1;
    }

    table[index] = value >>> 0;
  }

  return table;
})();

const crc32 = (buffer) => {
  let crc = 0xffffffff;

  for (const byte of buffer) {
    crc =
      CRC32_TABLE[
      (crc ^ byte) & 0xff
      ] ^
      (crc >>> 8);
  }

  return (crc ^ 0xffffffff) >>> 0;
};

const getDosDateTime = (
  date = new Date()
) => {
  const year = Math.max(
    date.getFullYear(),
    1980
  );

  const dosTime =
    ((date.getHours() & 0x1f) << 11) |
    ((date.getMinutes() & 0x3f) << 5) |
    ((Math.floor(date.getSeconds() / 2)) &
      0x1f);

  const dosDate =
    (((year - 1980) & 0x7f) << 9) |
    (((date.getMonth() + 1) & 0x0f) << 5) |
    (date.getDate() & 0x1f);

  return {
    dosTime,
    dosDate,
  };
};

const streamFolderZip = async (
  record,
  res
) => {
  if (
    record.type !== "folder" ||
    !Array.isArray(record.children)
  ) {
    throw new Error("Folder record is invalid");
  }

  const safeName =
    String(record.originalName || "folder")
      .replace(/[<>:"/\\|?*\x00-\x1F]/g, "_")
      .trim() || "folder";

  res.setHeader(
    "Content-Type",
    "application/zip"
  );
  res.setHeader(
    "Content-Disposition",
    `attachment; filename="${safeName}.zip"`
  );

  const centralDirectory = [];
  let offset = 0;

  for (const child of record.children) {
    const blobClient =
      containerClient.getBlobClient(
        child.blobName
      );

    const data =
      await blobClient.downloadToBuffer();

    const nameBuffer = Buffer.from(
      String(
        child.relativePath ||
        child.name ||
        "file"
      ).replace(/\\/g, "/"),
      "utf8"
    );

    const checksum = crc32(data);

    const {
      dosTime,
      dosDate,
    } = getDosDateTime(
      record.createdAt
        ? new Date(record.createdAt)
        : new Date()
    );

    const localHeader =
      Buffer.alloc(30);

    localHeader.writeUInt32LE(
      0x04034b50,
      0
    );
    localHeader.writeUInt16LE(20, 4);
    localHeader.writeUInt16LE(
      0x0800,
      6
    );
    localHeader.writeUInt16LE(0, 8);
    localHeader.writeUInt16LE(
      dosTime,
      10
    );
    localHeader.writeUInt16LE(
      dosDate,
      12
    );
    localHeader.writeUInt32LE(
      checksum,
      14
    );
    localHeader.writeUInt32LE(
      data.length,
      18
    );
    localHeader.writeUInt32LE(
      data.length,
      22
    );
    localHeader.writeUInt16LE(
      nameBuffer.length,
      26
    );
    localHeader.writeUInt16LE(0, 28);

    res.write(localHeader);
    res.write(nameBuffer);
    res.write(data);

    centralDirectory.push({
      nameBuffer,
      checksum,
      size: data.length,
      offset,
      dosTime,
      dosDate,
    });

    offset +=
      localHeader.length +
      nameBuffer.length +
      data.length;
  }

  const centralStart = offset;

  for (const entry of centralDirectory) {
    const header = Buffer.alloc(46);

    header.writeUInt32LE(
      0x02014b50,
      0
    );
    header.writeUInt16LE(20, 4);
    header.writeUInt16LE(20, 6);
    header.writeUInt16LE(
      0x0800,
      8
    );
    header.writeUInt16LE(0, 10);
    header.writeUInt16LE(
      entry.dosTime,
      12
    );
    header.writeUInt16LE(
      entry.dosDate,
      14
    );
    header.writeUInt32LE(
      entry.checksum,
      16
    );
    header.writeUInt32LE(
      entry.size,
      20
    );
    header.writeUInt32LE(
      entry.size,
      24
    );
    header.writeUInt16LE(
      entry.nameBuffer.length,
      28
    );
    header.writeUInt16LE(0, 30);
    header.writeUInt16LE(0, 32);
    header.writeUInt16LE(0, 34);
    header.writeUInt16LE(0, 36);
    header.writeUInt32LE(0, 38);
    header.writeUInt32LE(
      entry.offset,
      42
    );

    res.write(header);
    res.write(entry.nameBuffer);

    offset +=
      header.length +
      entry.nameBuffer.length;
  }

  const centralSize =
    offset - centralStart;

  const endRecord =
    Buffer.alloc(22);

  endRecord.writeUInt32LE(
    0x06054b50,
    0
  );
  endRecord.writeUInt16LE(0, 4);
  endRecord.writeUInt16LE(0, 6);
  endRecord.writeUInt16LE(
    centralDirectory.length,
    8
  );
  endRecord.writeUInt16LE(
    centralDirectory.length,
    10
  );
  endRecord.writeUInt32LE(
    centralSize,
    12
  );
  endRecord.writeUInt32LE(
    centralStart,
    16
  );
  endRecord.writeUInt16LE(0, 20);

  res.end(endRecord);
};

const verifySetupToken = (
  token,
  purpose = "email-setup"
) => {
  const payload = jwt.verify(
    token,
    process.env.JWT_SECRET
  );

  if (payload.purpose !== purpose) {
    throw new Error("Invalid setup token");
  }

  return payload;
};

// ================================
// AUTH
// ================================

app.post("/api/auth/register", async (req, res) => {
  try {
    const username = String(
      req.body.username || ""
    ).trim();

    const email = normalizeEmail(req.body.email);

    const password = String(
      req.body.password || ""
    );

    if (!username || !email || !password) {
      return res.status(400).json({
        message: "Username, email and password are required",
      });
    }

    if (!isValidEmail(email)) {
      return res.status(400).json({
        message: "Enter a valid email address",
      });
    }

    if (!isStrongEnoughPassword(password)) {
      return res.status(400).json({
        message: "Password must be at least 8 characters",
      });
    }

    // Check existing usernames and emails in PostgreSQL.
    const users = await db.getUsers();

    const usernameTaken = users.some(
      (user) =>
        String(user.username).toLowerCase() ===
        username.toLowerCase()
    );

    if (usernameTaken) {
      return res.status(409).json({
        message: "Username already exists",
      });
    }

    const emailTaken = users.some(
      (user) => normalizeEmail(user.email) === email
    );

    if (emailTaken) {
      return res.status(409).json({
        message: "An account already uses this email",
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const code = createSixDigitCode();

    const newUser = {
      id: Date.now().toString(),
      username,
      email,
      emailVerified: false,
      password: hashedPassword,
      role: "user",
    };

    // Create the account and verification code
    // together in one PostgreSQL transaction.
    await db.createUserWithVerificationCode(newUser, {
      purpose: "verify",
      codeHash: hashCode(code),
      expiresAt: new Date(Date.now() + CODE_TTL_MS),
      targetEmail: email,
    });

    try {
      await sendAccountEmail({
        to: email,
        code,
        purpose: "register",
        username: newUser.username,
      });
    } catch (error) {
      // Remove the newly created account if email delivery fails.
      await db.deleteUser(newUser.id);

      console.error(
        "Verification email error:",
        error.message
      );

      return res.status(500).json({
        message:
          "Account could not be created because the verification email could not be sent.",
      });
    }

    res.status(201).json({
      message:
        "Account created. Check your email for the verification code.",
      requiresVerification: true,
      email,
      maskedEmail: maskEmail(email),
    });
  } catch (error) {
    if (error.code === "23505") {
      return res.status(409).json({
        message: "Username or email already exists",
      });
    }

    console.error(
      "Registration error:",
      error.message
    );

    res.status(500).json({
      message: "Registration failed",
    });
  }
});

app.post("/api/auth/verify-email", async (req, res) => {
  try {
    const email = normalizeEmail(req.body.email);

    const code = String(
      req.body.code || ""
    ).trim();

    const user = await db.getUserByEmail(email);

    if (!user) {
      return res.status(400).json({
        message: "Invalid or expired verification code",
      });
    }

    if (user.emailVerified === true) {
      return res.json({
        message:
          "Email is already verified. You can log in.",
      });
    }

    const verification = await db.getVerificationCode(
      user.id,
      "verify"
    );

    if (
      !verification ||
      !verification.expiresAt ||
      Date.now() > new Date(verification.expiresAt).getTime() ||
      hashCode(code) !== verification.codeHash
    ) {
      return res.status(400).json({
        message: "Invalid or expired verification code",
      });
    }

    // Update the account and consume the code transactionally.
    await db.verifyUserEmail(user.id);

    res.json({
      message:
        "Email verified successfully. You can now log in.",
    });
  } catch (error) {
    console.error(
      "Email verification error:",
      error.message
    );

    res.status(500).json({
      message: "Could not verify email",
    });
  }
});

app.post("/api/auth/resend-verification", async (req, res) => {
  try {
    const email = normalizeEmail(req.body.email);

    const user = await db.getUserByEmail(email);

    if (!user || user.emailVerified === true) {
      return res.json({
        message:
          "If that account requires verification, a new code has been sent.",
      });
    }

    const code = createSixDigitCode();

    // Save the new code in PostgreSQL.
    await db.setVerificationCode(
      user.id,
      "verify",
      hashCode(code),
      new Date(Date.now() + CODE_TTL_MS),
      email
    );

    await sendAccountEmail({
      to: email,
      code,
      purpose: "verify",
      username: user.username,
    });

    res.json({
      message: "A new verification code has been sent.",
    });
  } catch (error) {
    console.error(
      "Resend verification error:",
      error.message
    );

    res.status(500).json({
      message: "Could not send a new verification code",
    });
  }
});

app.post("/api/auth/login", async (req, res) => {
  try {
    const identifier = String(
      req.body.username ||
      req.body.identifier ||
      ""
    )
      .trim()
      .toLowerCase();

    const password = String(
      req.body.password || ""
    );

    if (!identifier || !password) {
      return res.status(400).json({
        message:
          "Username/email and password are required",
      });
    }

    // Retrieve the account directly from PostgreSQL.
    const user = await db.getUserByLogin(identifier);

    if (!user) {
      return res.status(401).json({
        message:
          "Invalid username/email or password",
      });
    }

    const passwordMatch = await bcrypt.compare(
      password,
      user.password
    );

    if (!passwordMatch) {
      return res.status(401).json({
        message:
          "Invalid username/email or password",
      });
    }

    // Accounts without an email must complete email setup.
    if (!user.email) {
      const setupToken = jwt.sign(
        {
          userId: user.id,
          purpose: "email-setup",
        },
        process.env.JWT_SECRET,
        {
          expiresIn: "15m",
        }
      );

      return res.json({
        message:
          "Add and verify an email address to continue.",
        requiresEmailSetup: true,
        setupToken,
        username: user.username,
      });
    }

    // Require email verification before login.
    if (user.emailVerified !== true) {
      return res.json({
        message:
          "Verify your email before signing in.",
        requiresVerification: true,
        email: user.email,
        maskedEmail: maskEmail(user.email),
      });
    }

    const token = createAuthToken(user);

    res.json({
      message: "Login successful",
      token,
      username: user.username,
      role: user.role,
      userId: user.id,
      email: user.email,
      emailVerified: true,
      expiresIn: AUTH_TOKEN_EXPIRES_IN,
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

app.post("/api/auth/setup-email", async (req, res) => {
  try {
    const setupToken = String(
      req.body.setupToken || ""
    );

    const email = normalizeEmail(req.body.email);

    if (!setupToken || !isValidEmail(email)) {
      return res.status(400).json({
        message:
          "A valid email address is required",
      });
    }

    const payload = verifySetupToken(setupToken);

    // Retrieve the account from PostgreSQL.
    const user = await db.getUserById(payload.userId);

    if (!user) {
      return res.status(404).json({
        message: "User not found",
      });
    }

    // Check whether another account already owns this email.
    const existingUser = await db.getUserByEmail(email);

    if (
      existingUser &&
      String(existingUser.id) !== String(user.id)
    ) {
      return res.status(409).json({
        message:
          "That email is already linked to another account",
      });
    }

    const code = createSixDigitCode();

    // Save the pending email.
    await db.updateUser(user.id, {
      pendingEmail: email,
    });

    // Save its verification code separately.
    await db.setVerificationCode(
      user.id,
      "setup",
      hashCode(code),
      new Date(Date.now() + CODE_TTL_MS),
      email
    );

    await sendAccountEmail({
      to: email,
      code,
      purpose: "verify",
      username: user.username,
    });

    res.json({
      message: "Verification code sent.",
      maskedEmail: maskEmail(email),
    });
  } catch (error) {
    if (error.code === "23505") {
      return res.status(409).json({
        message:
          "That email is already linked to another account",
      });
    }

    console.error(
      "Email setup error:",
      error.message
    );

    res.status(400).json({
      message:
        "Email setup session expired. Please log in again.",
    });
  }
});

app.post("/api/auth/verify-setup-email", async (req, res) => {
  try {
    const setupToken = String(
      req.body.setupToken || ""
    );

    const code = String(
      req.body.code || ""
    ).trim();

    const payload = verifySetupToken(setupToken);

    const user = await db.getUserById(payload.userId);

    if (!user || !user.pendingEmail) {
      return res.status(400).json({
        message:
          "Invalid or expired verification code",
      });
    }

    // Retrieve the setup verification code.
    const verification = await db.getVerificationCode(
      user.id,
      "setup"
    );

    if (
      !verification ||
      !verification.expiresAt ||
      Date.now() >
        new Date(verification.expiresAt).getTime() ||
      hashCode(code) !== verification.codeHash
    ) {
      return res.status(400).json({
        message:
          "Invalid or expired verification code",
      });
    }

    // Verify email, update account and delete code atomically.
    const updatedUser = await db.completeEmailSetup(user.id);

    const token = createAuthToken(updatedUser);

    res.json({
      message: "Email verified successfully",
      token,
      username: updatedUser.username,
      role: updatedUser.role,
      userId: updatedUser.id,
      email: updatedUser.email,
      emailVerified: true,
      expiresIn: AUTH_TOKEN_EXPIRES_IN,
    });
  } catch (error) {
    console.error(
      "Verify setup email error:",
      error.message
    );

    res.status(400).json({
      message:
        "Verification session expired. Please log in again.",
    });
  }
});

app.post("/api/auth/forgot-password", async (req, res) => {
    const genericMessage =
      "If a verified account uses that email, a reset code has been sent.";

    try {
      const email =
        normalizeEmail(req.body.email);

      if (!isValidEmail(email)) {
        return res.json({
          message: genericMessage,
        });
      }

      const user = await db.getUserByEmail(email);

      if (!user || user.emailVerified !== true) {
        return res.json({
          message: genericMessage,
        });
      }

      const code = createSixDigitCode();
      await db.setVerificationCode(
        user.id,
        "reset",
        hashCode(code),
        new Date(Date.now() + CODE_TTL_MS),
        email
      );

      try {
        await sendAccountEmail({
          to: email,
          code,
          purpose: "reset",
          username: user.username,
        });
      } catch (error) {
        console.error(
          "Password reset email error:",
          error.message
        );
      }

      res.json({
        message: genericMessage,
      });
    } catch (error) {
      console.error(
        "Forgot password error:",
        error.message
      );

      res.json({
        message: genericMessage,
      });
    }
  }
);

app.post("/api/auth/reset-password", async (req, res) => {
    try {
      const email =
        normalizeEmail(req.body.email);
      const code =
        String(req.body.code || "").trim();
      const newPassword =
        String(req.body.newPassword || "");

      if (
        !isValidEmail(email) ||
        !code ||
        !isStrongEnoughPassword(
          newPassword
        )
      ) {
        return res.status(400).json({
          message:
            "Enter a valid code and a password of at least 8 characters",
        });
      }

      const user = await db.getUserByEmail(email);

      const verification = user
        ? await db.getVerificationCode(user.id, "reset")
        : null;

      if (
        !verification ||
        !verification.expiresAt ||
        Date.now() > new Date(verification.expiresAt).getTime() ||
        hashCode(code) !== verification.codeHash
      ) {
        return res.status(400).json({
          message:
            "Invalid or expired reset code",
        });
      }

      const passwordHash = await bcrypt.hash(newPassword, 10);
      await db.resetUserPassword(user.id, passwordHash);

      await notifyPasswordChanged(user, "Password reset");

      res.json({
        message:
          "Password reset successfully. You can now log in.",
      });
    } catch (error) {
      console.error(
        "Reset password error:",
        error.message
      );

      res.status(500).json({
        message:
          "Could not reset password",
      });
    }
  }
);

app.get("/api/auth/me", authenticateToken, async (req, res) => {
    const user =
      await getUserById(req.user.userId);

    if (!user) {
      return res.status(401).json({
        message: "User no longer exists",
      });
    }

    res.json({
      userId: user.id,
      username: user.username,
      role: user.role,
      email: user.email || "",
      emailVerified:
        user.emailVerified === true,
    });
  }
);

app.patch("/api/account/password", authenticateToken, async (req, res) => {
    try {
      const currentPassword =
        String(
          req.body.currentPassword || ""
        );
      const newPassword =
        String(
          req.body.newPassword || ""
        );

      if (
        !currentPassword ||
        !isStrongEnoughPassword(
          newPassword
        )
      ) {
        return res.status(400).json({
          message:
            "Current password and a new password of at least 8 characters are required",
        });
      }

      const user =
        await db.getUserById(req.user.userId);

      if (!user) {
        return res.status(404).json({
          message: "User not found",
        });
      }

      const matches =
        await bcrypt.compare(
          currentPassword,
          user.password
        );

      if (!matches) {
        return res.status(400).json({
          message:
            "Current password is incorrect",
        });
      }

      const passwordHash =
        await bcrypt.hash(newPassword, 10);

      await db.updateUser(user.id, {
        password: passwordHash,
      });

      await notifyPasswordChanged(user, "Password change");

      res.json({
        message:
          "Password changed successfully",
      });
    } catch (error) {
      console.error(
        "Change password error:",
        error.message
      );

      res.status(500).json({
        message:
          "Could not change password",
      });
    }
  }
);

app.delete("/api/account", authenticateToken, async (req, res) => {
    try {
      const password =
        String(req.body.password || "");

      const user =
        await db.getUserById(req.user.userId);

      if (!user) {
        return res.status(404).json({
          message: "User not found",
        });
      }

      const matches =
        await bcrypt.compare(
          password,
          user.password
        );

      if (!matches) {
        return res.status(400).json({
          message:
            "Password is incorrect",
        });
      }

      const allFiles = await getFiles();
      const ownedRecords = allFiles.filter(
        (record) =>
          String(record.ownerId) ===
          String(user.id)
      );

      for (const record of ownedRecords) {
        await deleteRecordBlobs(record, {
          strict: true,
        });
      }

      await db.deleteUserAndOwnedRecords(user.id);

      res.json({
        message:
          "Your account and all Azure-stored files were deleted successfully.",
      });
    } catch (error) {
      console.error(
        "Delete account error:",
        error.message
      );

      res.status(500).json({
        message:
          "Could not delete account",
      });
    }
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

app.post("/api/upload", authenticateToken, upload.single("file"), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        message: "No file selected",
      });
    }

    const files = await getFiles();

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
      5 * 1024 * 1024 * 1024;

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
      type: "file",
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

    try {
      await db.createFileRecord(fileRecord);
    } catch (error) {
      await blobClient.deleteIfExists();
      throw error;
    }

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


app.post("/api/upload-folder", authenticateToken, upload.array("files", MAX_FOLDER_FILES), async (req, res) => {
    const uploadedBlobNames = [];

    try {
      if (
        !req.files ||
        req.files.length === 0
      ) {
        return res.status(400).json({
          message:
            "Select a folder containing at least one file",
        });
      }

      const folderName =
        String(req.body.folderName || "")
          .trim();

      if (!folderName) {
        return res.status(400).json({
          message:
            "Folder name is required",
        });
      }

      let relativePaths = [];

      try {
        relativePaths = JSON.parse(
          req.body.relativePaths || "[]"
        );
      } catch {
        return res.status(400).json({
          message:
            "Folder paths are invalid",
        });
      }

      if (
        !Array.isArray(relativePaths) ||
        relativePaths.length !==
        req.files.length
      ) {
        return res.status(400).json({
          message:
            "Folder file paths do not match uploaded files",
        });
      }

      const incomingBytes =
        req.files.reduce(
          (total, file) =>
            total +
            Number(file.size || 0),
          0
        );

      if (
        incomingBytes >
        MAX_FOLDER_BYTES
      ) {
        return res.status(413).json({
          message:
            "Folder upload is too large. The current limit is 1 GB per folder upload.",
        });
      }

      const files = await getFiles();

      const userFiles =
        files.filter(
          (record) =>
            String(record.ownerId) ===
            String(req.user.userId)
        );

      const usedBytes =
        userFiles.reduce(
          (total, record) =>
            total +
            Number(record.size || 0),
          0
        );

      const quotaBytes =
        5 * 1024 * 1024 * 1024;

      if (
        usedBytes + incomingBytes >
        quotaBytes
      ) {
        return res.status(413).json({
          message:
            "Storage quota exceeded. You do not have enough storage space for this folder.",
        });
      }

      const description =
        String(req.body.description || "");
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
          message:
            "Invalid storage tier",
        });
      }

      const folderId =
        `folder-${Date.now()}-${Math.random()
          .toString(36)
          .substring(2, 8)}`;

      const folderBlobName =
        sanitizePathSegment(folderName)
          .replace(/\//g, "_")
          .replace(/[^a-zA-Z0-9._ -]/g, "_")
          .trim() || "folder";

      const children = [];

      for (
        let index = 0;
        index < req.files.length;
        index += 1
      ) {
        const currentFile =
          req.files[index];

        let relativePath =
          sanitizePathSegment(
            relativePaths[index] ||
            currentFile.originalname
          );

        const normalizedRoot =
          sanitizePathSegment(folderName);

        if (
          relativePath.startsWith(
            `${normalizedRoot}/`
          )
        ) {
          relativePath =
            relativePath.slice(
              normalizedRoot.length + 1
            );
        }

        if (!relativePath) {
          relativePath =
            sanitizePathSegment(
              currentFile.originalname
            );
        }

        const blobName =
          `users/${req.user.userId}/folders/${folderBlobName}-${folderId}/${relativePath}`;

        const blobClient =
          containerClient.getBlockBlobClient(
            blobName
          );

        await blobClient.uploadData(
          currentFile.buffer,
          {
            blobHTTPHeaders: {
              blobContentType:
                currentFile.mimetype ||
                "application/octet-stream",
            },
            tier,
          }
        );

        uploadedBlobNames.push(blobName);

        children.push({
          id:
            `item-${index + 1}-${Math.random()
              .toString(36)
              .substring(2, 7)}`,
          name:
            currentFile.originalname,
          relativePath,
          blobName,
          contentType:
            currentFile.mimetype ||
            "application/octet-stream",
          size:
            currentFile.size,
        });
      }

      const folderRecord = {
        id: folderId,
        type: "folder",
        ownerId: req.user.userId,
        originalName: folderName,
        visibility,
        description,
        category,
        tier,
        size: incomingBytes,
        createdAt:
          new Date().toISOString(),
        children,
      };

      await db.createFolderRecord(folderRecord);

      res.json({
        message:
          "Folder uploaded successfully!",
        folderId,
        folderName,
        itemCount:
          children.length,
        size:
          incomingBytes,
      });
    } catch (error) {
      for (const blobName of uploadedBlobNames) {
        try {
          await containerClient
            .getBlobClient(blobName)
            .deleteIfExists();
        } catch {
          // Best-effort rollback.
        }
      }

      console.error(
        "Folder upload error:",
        error.message
      );

      res.status(500).json({
        message:
          "Folder upload failed",
      });
    }
  }
);

// ================================
// FILE LIST
// ================================

app.get("/api/files", authenticateToken, async (req, res) => {
    try {
      const search = String(
        req.query.search || ""
      )
        .toLowerCase()
        .trim();

      const files = await getFiles();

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
        filteredFiles.map((file) =>
          mapRecordForResponse(file)
        );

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

app.get("/api/files/public", authenticateToken, async (req, res) => {
    try {
      const search = String(
        req.query.search || ""
      )
        .toLowerCase()
        .trim();

      const files = await getFiles();
      const users = await getUsers();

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

          return mapRecordForResponse(
            file,
            owner
              ? owner.username
              : "Unknown"
          );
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


app.get("/api/storage/usage", authenticateToken, async (req, res) => {
    try {
      const files = await getFiles();

      const currentUserId = String(req.user.userId);
      const currentUsername = String(
        req.user.username || ""
      ).trim().toLowerCase();

      // Include current records and records that use the
      // same user's username as a legacy owner identifier.
      // Never include records belonging to a different user.
      const userFiles = files.filter((record) => {
        const ownerId = String(record.ownerId || "");

        if (ownerId === currentUserId) {
          return true;
        }

        return (
          currentUsername !== "" &&
          ownerId.toLowerCase() === currentUsername
        );
      });

      const getActualBlobSize = async (blobName) => {
        if (!blobName || !containerClient) {
          return null;
        }

        try {
          const blobClient =
            containerClient.getBlobClient(blobName);

          const properties = await blobClient.getProperties();

          return Number.isFinite(properties.contentLength)
            ? properties.contentLength
            : null;
        } catch (error) {
          // Keep the saved metadata as a fallback if Azure
          // cannot return the blob's properties.
          console.warn(
            `Could not read Azure blob size for ${blobName}:`,
            error.message
          );

          return null;
        }
      };

      const getRecordSize = async (record) => {
        // A folder record represents all its child files.
        if (
          record.type === "folder" &&
          Array.isArray(record.children)
        ) {
          const childSizes = await Promise.all(
            record.children.map(async (child) => {
              const savedSize = Number(child.size);

              const actualSize = await getActualBlobSize(
                child.blobName
              );

              if (actualSize !== null) {
                return actualSize;
              }

              return Number.isFinite(savedSize) && savedSize >= 0
                ? savedSize
                : 0;
            })
          );

          return childSizes.reduce(
            (total, size) => total + size,
            0
          );
        }

        // For an ordinary file, prefer Azure's actual size.
        const actualSize = await getActualBlobSize(
          record.blobName
        );

        if (actualSize !== null) {
          return actualSize;
        }

        const savedSize = Number(record.size);

        return Number.isFinite(savedSize) && savedSize >= 0
          ? savedSize
          : 0;
      };

      const recordSizes = await Promise.all(
        userFiles.map(async (record) => ({
          record,
          size: await getRecordSize(record),
        }))
      );

      const usedBytes = recordSizes.reduce(
        (total, item) => total + item.size,
        0
      );

      const quotaBytes = 5 * 1024 * 1024 * 1024;

      const remainingBytes = Math.max(
        quotaBytes - usedBytes,
        0
      );

      // Count individual files, including files inside folders.
      const fileCount = userFiles.reduce(
        (total, record) => {
          if (
            record.type === "folder" &&
            Array.isArray(record.children)
          ) {
            return total + record.children.length;
          }

          return total + 1;
        },
        0
      );

      res.set("Cache-Control", "no-store");

      res.json({
        usedBytes,
        quotaBytes,
        remainingBytes,
        fileCount,
        itemCount: userFiles.length,
      });
    } catch (error) {
      console.error(
        "Storage usage error:",
        error.message
      );

      res.status(500).json({
        message: "Failed to calculate storage usage",
      });
    }
  }
);

// ================================
// DOWNLOAD
// ================================

app.get("/api/files/:id/download", authenticateToken, async (req, res) => {
    try {
      const record =
        await findFileRecord(req.params.id);

      if (!record) {
        return res.status(404).json({
          message: "File not found",
        });
      }

      if (
        !canAccessRecord(
          record,
          req.user
        )
      ) {
        return res.status(403).json({
          message:
            "You do not have permission to download this item",
        });
      }

      if (record.type === "folder") {
        await streamFolderZip(
          record,
          res
        );
        return;
      }

      const blobClient =
        containerClient.getBlobClient(
          record.blobName
        );

      const exists =
        await blobClient.exists();

      if (!exists) {
        return res.status(404).json({
          message:
            "File not found in Azure Storage",
        });
      }

      const download =
        await blobClient.download(0);

      res.setHeader(
        "Content-Type",
        record.contentType ||
        download.contentType ||
        "application/octet-stream"
      );

      res.setHeader(
        "Content-Disposition",
        `attachment; filename="${encodeURIComponent(
          record.originalName
        )}"`
      );

      download.readableStreamBody.pipe(
        res
      );
    } catch (error) {
      console.error(
        "Download error:",
        error.message
      );

      if (!res.headersSent) {
        res.status(500).json({
          message: "Download failed",
        });
      }
    }
  }
);

app.get("/api/folders/:id", authenticateToken, async (req, res) => {
    try {
      const record =
        await findFileRecord(req.params.id);

      if (
        !record ||
        record.type !== "folder"
      ) {
        return res.status(404).json({
          message: "Folder not found",
        });
      }

      if (
        !canAccessRecord(
          record,
          req.user
        )
      ) {
        return res.status(403).json({
          message:
            "You do not have permission to open this folder",
        });
      }

      res.json({
        id: record.id,
        name: record.originalName,
        ownerId: record.ownerId,
        size: record.size,
        visibility: record.visibility,
        tier: record.tier,
        itemCount:
          record.children?.length || 0,
        items:
          (record.children || []).map(
            (child) => ({
              id: child.id,
              name: child.name,
              relativePath:
                child.relativePath,
              contentType:
                child.contentType,
              size: child.size,
            })
          ),
      });
    } catch (error) {
      console.error(
        "Folder details error:",
        error.message
      );

      res.status(500).json({
        message:
          "Could not open folder",
      });
    }
  }
);

app.get("/api/folders/:id/items/:itemId/preview", authenticateToken, async (req, res) => {
    try {
      const record =
        await findFileRecord(req.params.id);

      if (
        !record ||
        record.type !== "folder"
      ) {
        return res.status(404).json({
          message: "Folder not found",
        });
      }

      if (!canAccessRecord(record, req.user)) {
        return res.status(403).json({
          message:
            "You do not have permission to preview this folder item",
        });
      }

      const child =
        (record.children || []).find(
          (item) =>
            String(item.id) ===
            String(req.params.itemId)
        );

      if (!child) {
        return res.status(404).json({
          message: "Folder item not found",
        });
      }

      const blobClient =
        containerClient.getBlobClient(
          child.blobName
        );
      const download =
        await blobClient.download();

      res.setHeader(
        "Content-Type",
        download.contentType ||
        child.contentType ||
        "application/octet-stream"
      );
      res.setHeader(
        "Content-Disposition",
        "inline"
      );

      download.readableStreamBody.pipe(res);
    } catch (error) {
      console.error(
        "Folder item preview error:",
        error.message
      );

      if (!res.headersSent) {
        res.status(500).json({
          message: "Failed to preview folder item",
        });
      }
    }
  }
);

app.delete("/api/folders/:id/items/:itemId", authenticateToken, async (req, res) => {
    try {
      const record =
        await findFileRecord(req.params.id);

      if (
        !record ||
        record.type !== "folder"
      ) {
        return res.status(404).json({
          message: "Folder not found",
        });
      }

      const isOwner =
        String(record.ownerId) ===
        String(req.user.userId);
      const isAdmin =
        req.user.role === "admin";

      if (!isOwner && !isAdmin) {
        return res.status(403).json({
          message:
            "You do not have permission to delete files from this folder",
        });
      }

      const child =
        (record.children || []).find(
          (item) =>
            String(item.id) ===
            String(req.params.itemId)
        );

      if (!child) {
        return res.status(404).json({
          message: "Folder item not found",
        });
      }

      await containerClient
        .getBlobClient(child.blobName)
        .deleteIfExists();

      const deleted =
        await db.deleteFolderItemRecord(
          record.id,
          child.id
        );

      if (!deleted) {
        return res.status(404).json({
          message: "Folder item not found",
        });
      }

      res.json({
        message: "Folder file deleted successfully",
      });
    } catch (error) {
      console.error(
        "Folder item delete error:",
        error.message
      );

      res.status(500).json({
        message: "Could not delete folder item",
      });
    }
  }
);

app.get("/api/folders/:id/items/:itemId/download", authenticateToken, async (req, res) => {
    try {
      const record =
        await findFileRecord(req.params.id);

      if (
        !record ||
        record.type !== "folder"
      ) {
        return res.status(404).json({
          message: "Folder not found",
        });
      }

      if (
        !canAccessRecord(
          record,
          req.user
        )
      ) {
        return res.status(403).json({
          message:
            "You do not have permission to download this folder item",
        });
      }

      const child =
        (record.children || []).find(
          (item) =>
            String(item.id) ===
            String(req.params.itemId)
        );

      if (!child) {
        return res.status(404).json({
          message:
            "Folder item not found",
        });
      }

      const blobClient =
        containerClient.getBlobClient(
          child.blobName
        );

      const download =
        await blobClient.download(0);

      res.setHeader(
        "Content-Type",
        child.contentType ||
        download.contentType ||
        "application/octet-stream"
      );

      res.setHeader(
        "Content-Disposition",
        `attachment; filename="${encodeURIComponent(
          child.name
        )}"`
      );

      download.readableStreamBody.pipe(
        res
      );
    } catch (error) {
      console.error(
        "Folder item download error:",
        error.message
      );

      if (!res.headersSent) {
        res.status(500).json({
          message:
            "Could not download folder item",
        });
      }
    }
  }
);

// ================================
// PREVIEW
// ================================

app.get("/api/files/:id/preview", authenticateToken, async (req, res) => {
    try {
      const file =
        await findFileRecord(req.params.id);

      if (!file) {
        return res.status(404).json({
          message: "File not found",
        });
      }

      if (file.type === "folder") {
        return res.status(400).json({
          message:
            "Folders cannot be previewed directly. Open the folder or download it as a ZIP.",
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

app.patch("/api/files/:id/tier", authenticateToken, async (req, res) => {
    try {
      const record =
        await findFileRecord(req.params.id);

      if (!record) {
        return res.status(404).json({
          message: "File not found",
        });
      }

      const isOwner =
        String(record.ownerId) ===
        String(req.user.userId);

      const isAdmin =
        req.user.role === "admin";

      if (!isOwner && !isAdmin) {
        return res.status(403).json({
          message:
            "You do not have permission to change this item's storage tier",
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

      const blobNames =
        getRecordBlobNames(record);

      for (const blobName of blobNames) {
        const blobClient =
          containerClient.getBlobClient(
            blobName
          );

        const exists =
          await blobClient.exists();

        if (exists) {
          await blobClient.setAccessTier(
            tier
          );
        }
      }

      await db.updateFileRecord(record.id, { tier });

      res.json({
        message:
          `${record.type === "folder" ? "Folder" : "File"} storage tier changed to ${tier}`,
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

app.patch("/api/files/:id/rename", authenticateToken, async (req, res) => {
    try {
      const file = await findFileRecord(req.params.id);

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

      await db.updateFileRecord(file.id, {
        originalName: newName,
      });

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

app.patch("/api/files/:id/metadata", authenticateToken, async (req, res) => {
    try {
      const file = await findFileRecord(req.params.id);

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

      await db.updateFileRecord(file.id, {
        ...(description !== undefined
          ? { description: String(description).trim() }
          : {}),
        ...(category !== undefined ? { category } : {}),
      });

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

app.delete("/api/files/:id", authenticateToken, async (req, res) => {
    try {
      const record =
        await findFileRecord(req.params.id);

      if (!record) {
        return res.status(404).json({
          message: "File not found",
        });
      }

      const isOwner =
        String(record.ownerId) ===
        String(req.user.userId);

      const isAdmin =
        req.user.role === "admin";

      if (!isOwner && !isAdmin) {
        return res.status(403).json({
          message:
            "You do not have permission to delete this item",
        });
      }

      await deleteRecordBlobs(record, { strict: true });

      await db.deleteFileRecord(record.id);

      res.json({
        message:
          `${record.type === "folder" ? "Folder" : "File"} deleted successfully!`,
        fileName:
          record.originalName,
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

app.post("/api/files/:id/share", authenticateToken, async (req, res) => {
    try {
      const record =
        await findFileRecord(req.params.id);

      if (!record) {
        return res.status(404).json({
          message: "File not found",
        });
      }

      const isOwner =
        String(record.ownerId) ===
        String(req.user.userId);

      const isAdmin =
        req.user.role === "admin";

      if (!isOwner && !isAdmin) {
        return res.status(403).json({
          message:
            "You do not have permission to share this item",
        });
      }

      const startsOn =
        new Date();

      const expiresOn =
        new Date(
          startsOn.getTime() +
          15 * 60 * 1000
        );

      if (record.type === "folder") {
        const shareToken = jwt.sign(
          {
            folderId: record.id,
            purpose: "folder-share",
          },
          process.env.JWT_SECRET,
          {
            expiresIn: "15m",
          }
        );

        const baseUrl =
          process.env.PUBLIC_API_URL ||
          `${req.protocol}://${req.get("host")}`;

        return res.json({
          message:
            "Temporary folder sharing link generated!",
          url:
            `${baseUrl}/api/shared/folders/${encodeURIComponent(
              record.id
            )}/download?token=${encodeURIComponent(
              shareToken
            )}`,
          expiresAt: expiresOn,
        });
      }

      const blobClient =
        containerClient.getBlobClient(
          record.blobName
        );

      const exists =
        await blobClient.exists();

      if (!exists) {
        return res.status(404).json({
          message:
            "File not found in Azure Storage",
        });
      }

      const sasToken =
        generateBlobSASQueryParameters(
          {
            containerName:
              process.env
                .AZURE_STORAGE_CONTAINER_NAME,
            blobName:
              record.blobName,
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

app.get("/api/shared/folders/:id/download", async (req, res) => {
    try {
      const token =
        String(req.query.token || "");

      if (!token) {
        return res.status(401).json({
          message:
            "Sharing token is required",
        });
      }

      const payload = jwt.verify(
        token,
        process.env.JWT_SECRET
      );

      if (
        payload.purpose !==
        "folder-share" ||
        String(payload.folderId) !==
        String(req.params.id)
      ) {
        return res.status(401).json({
          message:
            "Invalid sharing link",
        });
      }

      const record =
        await findFileRecord(req.params.id);

      if (
        !record ||
        record.type !== "folder"
      ) {
        return res.status(404).json({
          message: "Folder not found",
        });
      }

      await streamFolderZip(
        record,
        res
      );
    } catch (error) {
      console.error(
        "Shared folder download error:",
        error.message
      );

      if (!res.headersSent) {
        res.status(401).json({
          message:
            "This sharing link is invalid or has expired",
        });
      }
    }
  }
);

// ================================
// VISIBILITY
// ================================

app.patch("/api/files/:id/visibility", authenticateToken, async (req, res) => {
    try {
      const file = await findFileRecord(req.params.id);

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

      await db.updateFileRecord(file.id, { visibility });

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

app.patch("/api/files/:id/category", authenticateToken, async (req, res) => {
    try {
      const file = await findFileRecord(req.params.id);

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

      await db.updateFileRecord(file.id, { category });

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

app.patch("/api/admin/users/:id/role", authenticateToken, requireAdmin, async (req, res) => {
    try {
      const user = await db.getUserById(req.params.id);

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

      await db.updateUser(user.id, { role });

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

app.delete("/api/admin/users/:id", authenticateToken, requireAdmin, async (req, res) => {
    try {
      const user = await db.getUserById(req.params.id);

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

      const allFiles = await getFiles();

      const userFiles =
        allFiles.filter(
          (file) =>
            String(file.ownerId) ===
            String(user.id)
        );

      for (const file of userFiles) {
        await deleteRecordBlobs(file, {
          strict: true,
        });
      }

      await db.deleteUserAndOwnedRecords(user.id);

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

app.get("/api/admin/overview", authenticateToken, requireAdmin, async (req, res) => {
    try {
      const users = await getUsers();
      const files = await getFiles();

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

app.get("/api/admin/users", authenticateToken, requireAdmin, async (req, res) => {
    try {
      const users = await getUsers();
      const files = await getFiles();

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

app.get("/api/admin/files", authenticateToken, requireAdmin, async (req, res) => {
    try {
      const files = await getFiles();
      const users = await getUsers();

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
            type:
              file.type || "file",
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
            itemCount:
              file.type === "folder" &&
                Array.isArray(file.children)
                ? file.children.length
                : undefined,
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