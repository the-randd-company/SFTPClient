import { promises as fs } from 'fs';
import fsSync from 'fs';
import path from 'path';
import { constants } from 'fs';

/**
 * LocalOperations class handles all local file system operations for the SFTP server.
 * Provides secure, validated file operations with proper error handling.
 */

class LocalOperations {
  constructor() {
    this.basePath = process.cwd();
  }

  // Set the base path for file operations
  setBasePath(newBasePath) {
    this.basePath = newBasePath;
  }

  // Resolve and validate file paths for security
  resolvePath(requestedPath) {
    // Validate the input path
    this.validatePath(requestedPath);
    
    const resolved = path.resolve(this.basePath, requestedPath);
    
    // Security: Ensure the resolved path is within the base path
    if (!resolved.startsWith(this.basePath)) {
      throw new Error('Path traversal attempt detected');
    }
    
    return resolved;
  }

  // File reading operations
  async readFileChunk(filePath, offset, length) {
    const resolvedPath = this.resolvePath(filePath);
    const buffer = Buffer.alloc(length);
    
    const fd = await fs.open(resolvedPath, 'r');
    try {
      const { bytesRead } = await fd.read(buffer, 0, length, offset);
      return bytesRead === length ? buffer : buffer.slice(0, bytesRead);
    } finally {
      await fd.close();
    }
  }

  async writeFileChunk(filePath, offset, data) {
    const resolvedPath = this.resolvePath(filePath);
    
    const fd = await fs.open(resolvedPath, 'r+');
    try {
      await fd.write(data, 0, data.length, offset);
    } finally {
      await fd.close();
    }
  }

  async openFile(filePath, flags, attrs) {
    const resolvedPath = this.resolvePath(filePath);
    let nodeFlags = 0;

    // Convert SFTP flags to Node.js flags
    if (flags & 0x01) nodeFlags |= constants.O_WRONLY;
    if (flags & 0x02) nodeFlags |= constants.O_RDWR;
    if (flags & 0x04) nodeFlags |= constants.O_APPEND;
    if (flags & 0x08) nodeFlags |= constants.O_CREAT;
    if (flags & 0x10) nodeFlags |= constants.O_TRUNC;
    if (flags & 0x20) nodeFlags |= constants.O_EXCL;

    const fd = await fs.open(resolvedPath, nodeFlags);
    
    // Set attributes if provided
    if (attrs && (attrs.mode !== undefined || attrs.uid !== undefined || attrs.gid !== undefined)) {
      await this.setAttributes(filePath, attrs);
    }

    return Buffer.from(fd.fd.toString());
  }

  async getStats(filePath) {
    const resolvedPath = this.resolvePath(filePath);
    const stats = await fs.stat(resolvedPath);

    return {
      size: stats.size,
      uid: stats.uid,
      gid: stats.gid,
      mode: stats.mode,
      atime: Math.floor(stats.atimeMs / 1000),
      mtime: Math.floor(stats.mtimeMs / 1000)
    };
  }

  // Directory operations
  async readDirectory(dirPath) {
    const resolvedPath = this.resolvePath(dirPath);
    const items = await fs.readdir(resolvedPath, { withFileTypes: true });
    
    return items.map(item => ({
      filename: item.name,
      longname: this.getLongname(item),
      attrs: this.getStatsSync(path.join(resolvedPath, item.name))
    }));
  }

  async openDirectory(dirPath) {
    const resolvedPath = this.resolvePath(dirPath);
    const stats = await fs.stat(resolvedPath);
    
    if (!stats.isDirectory()) {
      throw new Error('Not a directory');
    }

    // For directories, we just need a handle to track the path
    return Buffer.from(resolvedPath);
  }

  async createDirectory(dirPath, attrs) {
    const resolvedPath = this.resolvePath(dirPath);
    const mode = attrs && attrs.mode ? attrs.mode : 0o755;
    
    await fs.mkdir(resolvedPath, { recursive: true, mode });
    
    // Set additional attributes if provided
    if (attrs && (attrs.uid !== undefined || attrs.gid !== undefined)) {
      await this.setAttributes(dirPath, attrs);
    }
  }

  async removeDirectory(dirPath) {
    const resolvedPath = this.resolvePath(dirPath);
    await fs.rmdir(resolvedPath);
  }

  // File operations
  async removeFile(filePath) {
    const resolvedPath = this.resolvePath(filePath);
    await fs.unlink(resolvedPath);
  }

  async renamePath(oldPath, newPath) {
    const resolvedOldPath = this.resolvePath(oldPath);
    const resolvedNewPath = this.resolvePath(newPath);
    await fs.rename(resolvedOldPath, resolvedNewPath);
  }

  // Attribute operations
  async setAttributes(filePath, attrs) {
    const resolvedPath = this.resolvePath(filePath);
    
    if (attrs.mode !== undefined) {
      await fs.chmod(resolvedPath, attrs.mode);
    }
    
    if (attrs.uid !== undefined || attrs.gid !== undefined) {
      await fs.chown(resolvedPath, attrs.uid || 0, attrs.gid || 0);
    }
    
    if (attrs.atime !== undefined || attrs.mtime !== undefined) {
      await fs.utimes(resolvedPath, attrs.atime || new Date(), attrs.mtime || new Date());
    }
  }

  // LSTAT - get file stats without following symbolic links
  async getLStats(filePath) {
    const resolvedPath = this.resolvePath(filePath);
    const stats = await fs.lstat(resolvedPath);

    return {
      size: stats.size,
      uid: stats.uid,
      gid: stats.gid,
      mode: stats.mode,
      atime: Math.floor(stats.atimeMs / 1000),
      mtime: Math.floor(stats.mtimeMs / 1000),
      isSymbolicLink: stats.isSymbolicLink()
    };
  }

  // FSTAT - get file stats from file handle
  async getFStats(handle) {
    // This would typically be used with an open file handle
    // For now, we'll return an error as this requires file descriptor management
    throw new Error('FSTAT not implemented - requires file descriptor tracking');
  }

  // Enhanced error handling wrapper
  async safeOperation(operation, operationName) {
    try {
      return await operation();
    } catch (error) {
      console.error(`${operationName} error:`, error.message);
      throw error;
    }
  }

  // Validate file path for additional security
  validatePath(filePath) {
    if (!filePath || typeof filePath !== 'string') {
      throw new Error('Invalid file path');
    }
    
    // Check for null bytes and other dangerous characters
    if (filePath.includes('\0')) {
      throw new Error('Path contains null bytes');
    }
    
    // Check for excessive path length
    if (filePath.length > 4096) {
      throw new Error('Path too long');
    }
  }

  // SYMLINK - create symbolic link
  async createSymlink(targetPath, linkPath) {
    const resolvedTargetPath = this.resolvePath(targetPath);
    const resolvedLinkPath = this.resolvePath(linkPath);
    
    await fs.symlink(resolvedTargetPath, resolvedLinkPath);
  }

  // READLINK - read symbolic link target
  async readSymlink(linkPath) {
    const resolvedPath = this.resolvePath(linkPath);
    return await fs.readlink(resolvedPath);
  }

  // REALPATH - resolve symbolic links and return absolute path
  async getRealPath(filePath) {
    const resolvedPath = this.resolvePath(filePath);
    return await fs.realpath(resolvedPath);
  }

  // Check if path exists
  async pathExists(filePath) {
    try {
      const resolvedPath = this.resolvePath(filePath);
      await fs.access(resolvedPath);
      return true;
    } catch (error) {
      return false;
    }
  }

  // Get file type (file, directory, symlink, etc.)
  async getFileType(filePath) {
    const resolvedPath = this.resolvePath(filePath);
    const stats = await fs.lstat(resolvedPath);
    
    if (stats.isDirectory()) return 'directory';
    if (stats.isFile()) return 'file';
    if (stats.isSymbolicLink()) return 'symlink';
    if (stats.isBlockDevice()) return 'blockdevice';
    if (stats.isCharacterDevice()) return 'characterdevice';
    if (stats.isFIFO()) return 'fifo';
    if (stats.isSocket()) return 'socket';
    return 'unknown';
  }

  // Get directory size recursively
  async getDirectorySize(dirPath) {
    const resolvedPath = this.resolvePath(dirPath);
    let totalSize = 0;
    
    const items = await fs.readdir(resolvedPath, { withFileTypes: true });
    
    for (const item of items) {
      const itemPath = path.join(resolvedPath, item.name);
      if (item.isDirectory()) {
        totalSize += await this.getDirectorySize(itemPath);
      } else {
        const stats = await fs.stat(itemPath);
        totalSize += stats.size;
      }
    }
    
    return totalSize;
  }

  // Set file permissions with validation
  async setFilePermissions(filePath, mode) {
    const resolvedPath = this.resolvePath(filePath);
    
    // Validate mode is a valid octal number
    if (typeof mode !== 'number' || mode < 0 || mode > 0o7777) {
      throw new Error('Invalid file mode');
    }
    
    await fs.chmod(resolvedPath, mode);
  }

  // Get file permissions as octal string
  async getFilePermissions(filePath) {
    const resolvedPath = this.resolvePath(filePath);
    const stats = await fs.stat(resolvedPath);
    return (stats.mode & 0o777).toString(8).padStart(3, '0');
  }

  // Helper methods
  getStatsSync(filePath) {
    try {
      const stats = fsSync.statSync(filePath);
      return {
        size: stats.size,
        uid: stats.uid,
        gid: stats.gid,
        mode: stats.mode,
        atime: Math.floor(stats.atimeMs / 1000),
        mtime: Math.floor(stats.mtimeMs / 1000)
      };
    } catch (error) {
      return {};
    }
  }

  getLongname(dirent) {
    const stats = this.getStatsSync(path.join(dirent.path, dirent.name));
    const mode = stats.mode || (dirent.isDirectory() ? 0o755 : 0o644);
    const size = stats.size || 0;
    const mtime = stats.mtime || Math.floor(Date.now() / 1000);
    
    // Format similar to ls -l output
    return `${this.modeToString(mode)} 1 ${stats.uid || 0} ${stats.gid || 0} ${size} ${this.formatDate(mtime)} ${dirent.name}`;
  }

  modeToString(mode) {
    const types = {
      [constants.S_IFDIR]: 'd',
      [constants.S_IFLNK]: 'l',
      [constants.S_IFREG]: '-'
    };
    
    let str = '';
    for (const [type, char] of Object.entries(types)) {
      if ((mode & constants.S_IFMT) === parseInt(type)) {
        str += char;
        break;
      }
    }
    if (!str) str = '-';
    
    // Add permissions
    str += (mode & constants.S_IRUSR) ? 'r' : '-';
    str += (mode & constants.S_IWUSR) ? 'w' : '-';
    str += (mode & constants.S_IXUSR) ? 'x' : '-';
    str += (mode & constants.S_IRGRP) ? 'r' : '-';
    str += (mode & constants.S_IWGRP) ? 'w' : '-';
    str += (mode & constants.S_IXGRP) ? 'x' : '-';
    str += (mode & constants.S_IROTH) ? 'r' : '-';
    str += (mode & constants.S_IWOTH) ? 'w' : '-';
    str += (mode & constants.S_IXOTH) ? 'x' : '-';
    
    return str;
  }

  formatDate(timestamp) {
    const date = new Date(timestamp * 1000);
    const now = new Date();
    const sixMonthsAgo = new Date(now.getTime() - 6 * 30 * 24 * 60 * 60 * 1000);
    
    if (date > sixMonthsAgo && date < now) {
      return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
    } else {
      return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    }
  }
}

export default new LocalOperations();