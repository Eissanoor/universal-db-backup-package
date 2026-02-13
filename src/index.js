/**
 * universal-db-backup
 * Main controller - detects dbType and routes to appropriate backup handler
 */

const path = require('path');
const { backupMongoDB } = require('./backup/mongodb');
const { backupMySQL } = require('./backup/mysql');
const { backupPostgres } = require('./backup/postgres');
const { compressDirectory } = require('./utils/zip');
const cron = require('node-cron');
const logger = require('./utils/logger');

/** Supported database types */
const SUPPORTED_DB_TYPES = ['mongodb', 'mysql', 'postgres', 'postgresql'];

/**
 * Schedule a backup using cron expression
 * @param {Object} config - Backup configuration (same as backup())
 * @param {string} cronExpression - Cron expression (e.g., '0 2 * * *' for daily at 2 AM)
 * @param {Object} [options] - Additional options
 * @param {boolean} [options.zip] - Compress backup after completion
 * @returns {Object} - Cron job object with .stop() method
 */
function schedule(config, cronExpression, options = {}) {
  if (!cron.validate(cronExpression)) {
    throw new Error(`Invalid cron expression: ${cronExpression}`);
  }

  const backupConfig = { ...config, zip: options.zip || config.zip || false };
  const job = cron.schedule(cronExpression, async () => {
    try {
      logger.info(`Scheduled backup started (${config.dbType})`);
      const result = await backup(backupConfig);
      logger.success(`Scheduled backup completed: ${result.path}`);
    } catch (err) {
      logger.error(`Scheduled backup failed: ${err.message}`);
    }
  });

  return job;
}

/**
 * Execute database backup based on configuration
 * @param {Object} config - Backup configuration
 * @param {string} config.dbType - Database type: 'mongodb' | 'mysql' | 'postgres' | 'postgresql'
 * @param {string} config.output - Output directory for backup
 * @param {boolean} [config.zip] - Compress backup to ZIP after completion (default: false)
 * @param {...*} config - Additional db-specific config (uri for MongoDB; host, user, password, database for MySQL/Postgres)
 * @returns {Promise<Object>} - { path: string, zipPath?: string }
 */
async function backup(config) {
  const { dbType, output, zip: shouldZip = false } = config;

  if (!dbType) {
    throw new Error('Backup requires "dbType" in config (mongodb | mysql | postgres)');
  }

  const normalizedType = dbType.toLowerCase();
  if (!SUPPORTED_DB_TYPES.includes(normalizedType)) {
    throw new Error(
      `Unsupported dbType: ${dbType}. Supported: ${SUPPORTED_DB_TYPES.join(', ')}`
    );
  }

  let backupPath;

  switch (normalizedType) {
    case 'mongodb':
      backupPath = await backupMongoDB(config);
      break;
    case 'mysql':
      backupPath = await backupMySQL(config);
      break;
    case 'postgres':
    case 'postgresql':
      backupPath = await backupPostgres(config);
      break;
    default:
      throw new Error(`No handler for dbType: ${dbType}`);
  }

  const result = { path: backupPath };

  if (shouldZip) {
    logger.info('Compressing backup to ZIP...');
    const zipPath = await compressDirectory(backupPath);
    result.zipPath = zipPath;
    logger.success(`Backup compressed: ${zipPath}`);
  }

  return result;
}

module.exports = {
  backup,
  schedule,
  SUPPORTED_DB_TYPES,
  logger,
};
