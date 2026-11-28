
require("dotenv").config();

const { Pool } = require("pg");

const pool = new Pool({
  host: process.env.PGHOST,
  port: Number(process.env.PGPORT || 5432),
  database: "postgres",
  user: process.env.PGUSER,
  password: process.env.PGPASSWORD,
  ssl: {
    rejectUnauthorized: true,
  },
});

async function createDatabase() {
  try {
    const result = await pool.query(
      "SELECT datname FROM pg_database WHERE datname = $1",
      ["cloud_file_manager"]
    );

    if (result.rowCount === 0) {
      await pool.query("CREATE DATABASE cloud_file_manager");
      console.log("Database created successfully!");
    } else {
      console.log("Database already exists. Nothing changed.");
    }
  } catch (error) {
    console.error("Database creation failed:", error.message);
  } finally {
    await pool.end();
  }
}

createDatabase();
