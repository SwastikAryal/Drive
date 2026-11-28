
require("dotenv").config();

const pool = require("./db");

async function testConnection() {
  try {
    const result = await pool.query(`
      SELECT
        version() AS version,
        current_database() AS database,
        NOW() AS server_time;
    `);

    console.log("PostgreSQL connection successful!");
    console.log(result.rows[0]);
  } catch (error) {
    console.error("PostgreSQL connection failed:");
    console.error(error.message);
  } finally {
    await pool.end();
  }
}

testConnection();
