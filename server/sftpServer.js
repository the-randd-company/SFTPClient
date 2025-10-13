import ssh2 from 'ssh2';
import ssh2Streams from 'ssh2-streams';

const { Server } = ssh2;
const { SFTPStream } = ssh2Streams;
import fs from 'fs';
import path from 'path';
import localOperations from './localOperations.js';

class SFTPServer {
  constructor() {
    this.server = null;
    this.isRunning = false;
    this.port = 8022;
    this.hostKey = null;
  }

  async initialize() {
    try {
      // Generate or load host key
      this.hostKey = await this.getHostKey();
      return true;
    } catch (error) {
      console.error('Failed to initialize SFTP server:', error);
      return false;
    }
  }

  async getHostKey() {
    const keyPath = path.join(process.cwd(), 'sftp_host_rsa_key');
    
    if (fs.existsSync(keyPath)) {
      return fs.readFileSync(keyPath);
    } else {
      // In a real implementation, you'd generate a proper RSA key
      // For now, we'll create a simple key file
      const crypto = require('crypto');
      const key = crypto.randomBytes(256).toString('hex');
      fs.writeFileSync(keyPath, key);
      return Buffer.from(key);
    }
  }

  start() {
    if (this.isRunning) {
      console.log('SFTP server is already running');
      return;
    }

    this.server = new Server({
      hostKeys: [this.hostKey]
    }, (client) => this.handleClient(client));

    this.server.listen(this.port, '127.0.0.1', () => {
      this.isRunning = true;
      console.log(`SFTP server listening on port ${this.port}`);
    });

    this.server.on('error', (err) => {
      console.error('SFTP server error:', err);
      this.isRunning = false;
    });
  }

  handleClient(client) {
    client.on('authentication', (ctx) => {
      // Accept any authentication for development
      // In production, implement proper authentication
      ctx.accept();
    });

    client.on('ready', () => {
      console.log('Client authenticated');

      client.on('session', (accept, reject) => {
        const session = accept();

        session.on('sftp', (accept, reject) => {
          console.log('Client requested SFTP');
          const sftp = accept();

          this.setupSFTPHandlers(sftp);
        });
      });
    });

    client.on('error', (err) => {
      console.error('Client error:', err);
    });
  }

  setupSFTPHandlers(sftp) {
    // READ operations
    sftp.on('READ', (reqId, handle, offset, length, reply) => {
      const filePath = this.getHandlePath(handle);
      if (!filePath) {
        reply(reqId);
        return;
      }

      localOperations.readFileChunk(filePath, offset, length)
        .then((data) => {
          reply(reqId, data);
        })
        .catch((error) => {
          console.error('READ error:', error);
          reply(reqId, SFTPStream.STATUS_CODE.FAILURE);
        });
    });

    // WRITE operations
    sftp.on('WRITE', (reqId, handle, offset, data, reply) => {
      const filePath = this.getHandlePath(handle);
      if (!filePath) {
        reply(reqId);
        return;
      }

      localOperations.writeFileChunk(filePath, offset, data)
        .then(() => {
          reply(reqId);
        })
        .catch((error) => {
          console.error('WRITE error:', error);
          reply(reqId, SFTPStream.STATUS_CODE.FAILURE);
        });
    });

    // OPEN file
    sftp.on('OPEN', (reqId, filePath, flags, attrs, reply) => {
      localOperations.openFile(filePath, flags, attrs)
        .then((handle) => {
          this.setHandlePath(handle, filePath);
          reply(reqId, handle);
        })
        .catch((error) => {
          console.error('OPEN error:', error);
          reply(reqId, SFTPStream.STATUS_CODE.FAILURE);
        });
    });

    // CLOSE file
    sftp.on('CLOSE', (reqId, handle, reply) => {
      this.removeHandle(handle);
      reply(reqId);
    });

    // STAT file/folder
    sftp.on('STAT', (reqId, filePath, reply) => {
      localOperations.getStats(filePath)
        .then((stats) => {
          reply(reqId, stats);
        })
        .catch((error) => {
          console.error('STAT error:', error);
          reply(reqId, SFTPStream.STATUS_CODE.FAILURE);
        });
    });

    // READDIR - list directory contents
    sftp.on('READDIR', (reqId, handle, reply) => {
      const dirPath = this.getHandlePath(handle);
      if (!dirPath) {
        reply(reqId);
        return;
      }

      localOperations.readDirectory(dirPath)
        .then((files) => {
          reply(reqId, files);
        })
        .catch((error) => {
          console.error('READDIR error:', error);
          reply(reqId, SFTPStream.STATUS_CODE.FAILURE);
        });
    });

    // OPENDIR - open directory
    sftp.on('OPENDIR', (reqId, dirPath, reply) => {
      localOperations.openDirectory(dirPath)
        .then((handle) => {
          this.setHandlePath(handle, dirPath);
          reply(reqId, handle);
        })
        .catch((error) => {
          console.error('OPENDIR error:', error);
          reply(reqId, SFTPStream.STATUS_CODE.FAILURE);
        });
    });

    // MKDIR - create directory
    sftp.on('MKDIR', (reqId, dirPath, attrs, reply) => {
      localOperations.createDirectory(dirPath, attrs)
        .then(() => {
          reply(reqId);
        })
        .catch((error) => {
          console.error('MKDIR error:', error);
          reply(reqId, SFTPStream.STATUS_CODE.FAILURE);
        });
    });

    // RMDIR - remove directory
    sftp.on('RMDIR', (reqId, dirPath, reply) => {
      localOperations.removeDirectory(dirPath)
        .then(() => {
          reply(reqId);
        })
        .catch((error) => {
          console.error('RMDIR error:', error);
          reply(reqId, SFTPStream.STATUS_CODE.FAILURE);
        });
    });

    // REMOVE - remove file
    sftp.on('REMOVE', (reqId, filePath, reply) => {
      localOperations.removeFile(filePath)
        .then(() => {
          reply(reqId);
        })
        .catch((error) => {
          console.error('REMOVE error:', error);
          reply(reqId, SFTPStream.STATUS_CODE.FAILURE);
        });
    });

    // RENAME - rename file/directory
    sftp.on('RENAME', (reqId, oldPath, newPath, reply) => {
      localOperations.renamePath(oldPath, newPath)
        .then(() => {
          reply(reqId);
        })
        .catch((error) => {
          console.error('RENAME error:', error);
          reply(reqId, SFTPStream.STATUS_CODE.FAILURE);
        });
    });

    // SETSTAT - set file attributes
    sftp.on('SETSTAT', (reqId, filePath, attrs, reply) => {
      localOperations.setAttributes(filePath, attrs)
        .then(() => {
          reply(reqId);
        })
        .catch((error) => {
          console.error('SETSTAT error:', error);
          reply(reqId, SFTPStream.STATUS_CODE.FAILURE);
        });
    });

    // LSTAT - get file stats without following symbolic links
    sftp.on('LSTAT', (reqId, filePath, reply) => {
      localOperations.getLStats(filePath)
        .then((stats) => {
          reply(reqId, stats);
        })
        .catch((error) => {
          console.error('LSTAT error:', error);
          reply(reqId, SFTPStream.STATUS_CODE.FAILURE);
        });
    });

    // FSTAT - get file stats from handle
    sftp.on('FSTAT', (reqId, handle, reply) => {
      localOperations.getFStats(handle)
        .then((stats) => {
          reply(reqId, stats);
        })
        .catch((error) => {
          console.error('FSTAT error:', error);
          reply(reqId, SFTPStream.STATUS_CODE.FAILURE);
        });
    });

    // SYMLINK - create symbolic link
    sftp.on('SYMLINK', (reqId, targetPath, linkPath, reply) => {
      localOperations.createSymlink(targetPath, linkPath)
        .then(() => {
          reply(reqId);
        })
        .catch((error) => {
          console.error('SYMLINK error:', error);
          reply(reqId, SFTPStream.STATUS_CODE.FAILURE);
        });
    });

    // READLINK - read symbolic link target
    sftp.on('READLINK', (reqId, linkPath, reply) => {
      localOperations.readSymlink(linkPath)
        .then((targetPath) => {
          reply(reqId, targetPath);
        })
        .catch((error) => {
          console.error('READLINK error:', error);
          reply(reqId, SFTPStream.STATUS_CODE.FAILURE);
        });
    });

    // REALPATH - resolve symbolic links and return absolute path
    sftp.on('REALPATH', (reqId, filePath, reply) => {
      localOperations.getRealPath(filePath)
        .then((realPath) => {
          reply(reqId, realPath);
        })
        .catch((error) => {
          console.error('REALPATH error:', error);
          reply(reqId, SFTPStream.STATUS_CODE.FAILURE);
        });
    });

    sftp.on('error', (err) => {
      console.error('SFTP stream error:', err);
    });
  }

  // Handle management for tracking open files/directories
  setHandlePath(handle, filePath) {
    if (!this.handles) this.handles = new Map();
    this.handles.set(handle.toString('hex'), filePath);
  }

  getHandlePath(handle) {
    if (!this.handles) return null;
    return this.handles.get(handle.toString('hex'));
  }

  removeHandle(handle) {
    if (!this.handles) return;
    this.handles.delete(handle.toString('hex'));
  }

  stop() {
    if (this.server && this.isRunning) {
      this.server.close();
      this.isRunning = false;
      console.log('SFTP server stopped');
    }
  }

  getStatus() {
    return {
      isRunning: this.isRunning,
      port: this.port
    };
  }
}

export default new SFTPServer();