/**
 * ZIP compression utility for backup folders
 * Uses archiver to create compressed archives
 */

const path = require('path');
const fs = require('fs');
const archiver = require('archiver');

/**
 * Compress a directory into a ZIP file
 * @param {string} sourceDir - Path to directory to compress
 * @param {string} outputPath - Path for output ZIP file (optional, defaults to sourceDir.zip)
 * @returns {Promise<string>} - Resolves with path to created ZIP file
 */
function compressDirectory(sourceDir, outputPath = null) {
  return new Promise((resolve, reject) => {
    if (!fs.existsSync(sourceDir)) {
      reject(new Error(`Source directory does not exist: ${sourceDir}`));
      return;
    }

    const dirName = path.basename(sourceDir);
    const zipPath = outputPath || path.join(path.dirname(sourceDir), `${dirName}.zip`);

    const output = fs.createWriteStream(zipPath);
    const archive = archiver('zip', {
      zlib: { level: 6 },
    });

    output.on('close', () => {
      resolve(zipPath);
    });

    archive.on('error', (err) => {
      reject(err);
    });

    archive.pipe(output);
    archive.directory(sourceDir, dirName);
    archive.finalize();
  });
}

module.exports = {
  compressDirectory,
};
