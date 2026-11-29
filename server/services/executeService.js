const Database = require('better-sqlite3');
const crypto = require('crypto');
const stringify = require('json-stable-stringify');

/**
 * Normalizes and hashes the result of a query.
 * Deterministic sorting and column name normalization.
 */
function hashResult(rows) {
  if (!rows || rows.length === 0) return crypto.createHash('sha256').update('[]').digest('hex');

  // Normalize column names to lowercase (SQLite might keep original case depending on how it's queried)
  const normalizedRows = rows.map(row => {
    const newRow = {};
    for (const key in row) {
      newRow[key.toLowerCase()] = row[key];
    }
    return newRow;
  });

  // Sort rows deterministically by stringifying them first
  normalizedRows.sort((a, b) => {
    const strA = stringify(a);
    const strB = stringify(b);
    return strA.localeCompare(strB);
  });

  const jsonString = stringify(normalizedRows);
  return crypto.createHash('sha256').update(jsonString).digest('hex');
}

/**
 * Runs the user query against an ephemeral SQLite DB.
 * Validates no destructive commands.
 */
function evaluateQuery(setupScript, groundTruthQuery, userQuery) {
  // Pre-parser Security Check
  const destructiveRegex = /^\s*(DROP|ALTER|DELETE|UPDATE|INSERT|REPLACE|TRUNCATE)\b/i;
  // Also check if any statement within the query is destructive
  const statements = userQuery.split(';').map(s => s.trim()).filter(s => s.length > 0);
  for (const stmt of statements) {
    if (destructiveRegex.test(stmt)) {
      throw new Error("Destructive commands are not allowed.");
    }
  }

  // Create an in-memory SQLite database
  const db = new Database(':memory:');

  try {
    // Run the setup script (DDL/DML)
    db.exec(setupScript);

    // Execute ground truth to get the expected hash
    const gtStmt = db.prepare(groundTruthQuery);
    const gtResult = gtStmt.all();
    const gtHash = hashResult(gtResult);

    // Execute user query
    let userResult = [];
    try {
      const userStmt = db.prepare(userQuery);
      userResult = userStmt.all();
    } catch (err) {
      throw new Error(`Execution Error: ${err.message}`);
    }

    const userHash = hashResult(userResult);
    const isSuccess = gtHash === userHash;

    return {
      success: isSuccess,
      output: userResult,
      message: isSuccess ? "Success! Your query matches the expected result." : "Result does not match the expected output."
    };
  } finally {
    db.close();
  }
}

module.exports = {
  evaluateQuery,
  hashResult
};
