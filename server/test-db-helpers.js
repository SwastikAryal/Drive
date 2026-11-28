
require("dotenv").config();

const pool = require("./db");
const {
  getUsers,
  getFiles,
  findFileRecord,
} = require("./db-helpers");

async function testDatabaseHelpers() {
  try {
    console.log("\n--- Testing PostgreSQL Helpers ---\n");

    // 1. Test users
    const users = await getUsers();

    console.log("USERS");
    console.log("Total users:", users.length);

    users.forEach((user) => {
      console.log({
        username: user.username,
        role: user.role,
        emailVerified: user.emailVerified,
      });
    });

    // 2. Test files and folders
    const files = await getFiles();

    console.log("\nFILES AND FOLDERS");
    console.log("Total records:", files.length);

    files.forEach((record) => {
      console.log({
        id: record.id,
        name: record.originalName,
        type: record.type,
        size: record.size,
        children:
          record.type === "folder"
            ? record.children.length
            : undefined,
      });
    });

    // 3. Test retrieving one individual record
    if (files.length > 0) {
      const firstRecord = await findFileRecord(files[0].id);

      console.log("\nINDIVIDUAL RECORD LOOKUP");
      console.log(
        firstRecord
          ? `Successfully retrieved: ${firstRecord.originalName}`
          : "Record not found"
      );
    }

    console.log("\nAll database helper tests completed.");
  } catch (error) {
    console.error("\nDatabase helper test failed:", error.message);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
}

testDatabaseHelpers();
