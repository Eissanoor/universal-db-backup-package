/**
 * Simple logger utility for consistent console output
 * Supports log levels: info, success, warn, error
 */

const LOG_LEVELS = {
  info: '\x1b[36m',    // Cyan
  success: '\x1b[32m', // Green
  warn: '\x1b[33m',    // Yellow
  error: '\x1b[31m',   // Red
};
const RESET = '\x1b[0m';

/**
 * Format and log a message with optional level
 * @param {string} message - Message to log
 * @param {string} level - Log level (info|success|warn|error)
 */
function log(message, level = 'info') {
  const color = LOG_LEVELS[level] || LOG_LEVELS.info;
  const prefix = level === 'success' ? '✓' : level === 'error' ? '✗' : level === 'warn' ? '!' : '→';
  console.log(`${color}${prefix} ${message}${RESET}`);
}

/**
 * Log info message
 */
function info(message) {
  log(message, 'info');
}

/**
 * Log success message
 */
function success(message) {
  log(message, 'success');
}

/**
 * Log warning message
 */
function warn(message) {
  log(message, 'warn');
}

/**
 * Log error message
 */
function error(message) {
  log(message, 'error');
}

module.exports = {
  log,
  info,
  success,
  warn,
  error,
};
