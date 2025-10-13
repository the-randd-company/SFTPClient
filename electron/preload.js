const { contextBridge, ipcRenderer } = require("electron");

// Expose safe APIs to the renderer
contextBridge.exposeInMainWorld("electronAPI", {
  // Menu event listeners
  onAddConnectionMenu: (callback) => {
    ipcRenderer.on("menu-add-connection", callback);
    return () => ipcRenderer.removeListener("menu-add-connection", callback);
  },
  
  onToggleConnectionPills: (callback) => {
    ipcRenderer.on("menu-toggle-connection-pills", callback);
    return () => ipcRenderer.removeListener("menu-toggle-connection-pills", callback);
  },

  
  // File system operations
  readDirectory: (dirPath) => ipcRenderer.invoke("fs-readdir", dirPath),
  statFile: (filePath) => ipcRenderer.invoke("fs-stat", filePath),
  getHomeDir: () => ipcRenderer.invoke("get-home-dir"),
  
  // SFTP operations
  sftpListFiles: (connection, path) => ipcRenderer.invoke("sftp-list-files", connection, path),
  sftpDownload: (connection, remotePath, localPath) => ipcRenderer.invoke("sftp-download", connection, remotePath, localPath),
  sftpUpload: (connection, localPath, remotePath) => ipcRenderer.invoke("sftp-upload", connection, localPath, remotePath),
  
  // Connection persistence operations
  saveConnections: (connections) => ipcRenderer.invoke("connections-save", connections),
  loadConnections: () => ipcRenderer.invoke("connections-load"),
  addConnection: (connection) => ipcRenderer.invoke("connections-add", connection),
  updateConnection: (connectionId, updates) => ipcRenderer.invoke("connections-update", connectionId, updates),
  deleteConnection: (connectionId) => ipcRenderer.invoke("connections-delete", connectionId)
});