#!/usr/bin/env node

/**
 * universal-db-backup CLI
 * Usage: universal-db-backup [options] or udb-backup [options]
 */

const path = require('path');
const { program } = require('commander');
const { backup, schedule, logger } = require('../src/index');

const pkg = require(path.join(__dirname, '../package.json'));

program
  .name('universal-db-backup')
  .description('Universal database backup tool for MongoDB, MySQL, and PostgreSQL')
  .version(pkg.version);

program
  .command('backup')
  .description('Run a one-time backup')
  .requiredOption('-t, --type <dbType>', 'Database type: mongodb, mysql, postgres')
  .requiredOption('-o, --output <path>', 'Output directory for backup')
  .option('-u, --uri <uri>', 'MongoDB connection URI (for mongodb)')
  .option('-H, --host <host>', 'Database host (for mysql/postgres)', 'localhost')
  .option('-P, --port <port>', 'Database port', '')
  .option('-U, --user <user>', 'Database user (for mysql/postgres)')
  .option('-p, --password <password>', 'Database password')
  .option('-d, --database <name>', 'Database name (for mysql/postgres)')
  .option('-z, --zip', 'Compress backup to ZIP after completion')
  .option('--gzip', 'Use gzip for MongoDB dump')
  .action(async (options) => {
    try {
      const config = buildConfig(options);
      const result = await backup(config);
      logger.success(`Backup completed: ${result.path}`);
      if (result.zipPath) {
        logger.success(`Compressed: ${result.zipPath}`);
      }
      process.exit(0);
    } catch (err) {
      logger.error(err.message);
      process.exit(1);
    }
  });

program
  .command('schedule')
  .description('Schedule recurring backups with cron')
  .requiredOption('-t, --type <dbType>', 'Database type: mongodb, mysql, postgres')
  .requiredOption('-o, --output <path>', 'Output directory for backup')
  .requiredOption('-c, --cron <expression>', 'Cron expression (e.g., "0 2 * * *" for daily at 2 AM)')
  .option('-u, --uri <uri>', 'MongoDB connection URI (for mongodb)')
  .option('-H, --host <host>', 'Database host (for mysql/postgres)', 'localhost')
  .option('-P, --port <port>', 'Database port', '')
  .option('-U, --user <user>', 'Database user (for mysql/postgres)')
  .option('-p, --password <password>', 'Database password')
  .option('-d, --database <name>', 'Database name (for mysql/postgres)')
  .option('-z, --zip', 'Compress backup to ZIP after completion')
  .action(async (options) => {
    try {
      const config = buildConfig(options);
      const job = schedule(config, options.cron, { zip: options.zip });
      logger.success(`Scheduled backup: ${options.cron} (${config.dbType})`);
      logger.info('Press Ctrl+C to stop scheduler');
    } catch (err) {
      logger.error(err.message);
      process.exit(1);
    }
  });

/**
 * Build backup config from CLI options
 */
function buildConfig(options) {
  const config = {
    dbType: options.type,
    output: options.output,
    zip: options.zip,
  };

  if (options.type === 'mongodb') {
    if (!options.uri) {
      throw new Error('MongoDB requires --uri');
    }
    config.uri = options.uri;
    if (options.gzip) config.gzip = true;
  } else if (options.type === 'mysql' || options.type === 'postgres') {
    config.host = options.host;
    config.user = options.user;
    config.password = options.password;
    config.database = options.database;
    if (options.port) {
      config.port = parseInt(options.port, 10);
    }
    if (!config.user || !config.database) {
      throw new Error('MySQL/Postgres requires --user and --database');
    }
  }

  return config;
}

program.parse();
