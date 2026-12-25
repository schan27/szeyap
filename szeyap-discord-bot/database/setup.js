const fs = require("fs");
const path = require("path");

// Creates any tables that are missing, so that new ones are added to existing databases
module.exports = async function setupDatabase(connection) {
  const schema = fs.readFileSync(path.join(__dirname, "schema.sql"), "utf8");
  for (const statement of schema.split(";")) {
    if (statement.trim()) await connection.query(statement);
  }
};
