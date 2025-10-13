import { app, BrowserWindow, Menu, ipcMain } from "electron";
import path from "path";
import { fileURLToPath } from "url";
import fs from "fs/promises";
import os from "os";
import SftpClient from 'ssh2-sftp-client';
import sftpServer from '../server/sftpServer.js';
import localOperations from '../server/localOperations.js';
import Store from 'electron-store';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// ============================================================================
// GLOBAL STATE
// ============================================================================

let mainWindow;
const sftpConnections = new Map();
let sftpServerRunning = false;

// Initialize persistent storage
const store = new Store({
  defaults: {
    connections: []
  }
});

// ============================================================================
// WINDOW MANAGEMENT
// ============================================================================

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      nodeIntegration: false,
      contextIsolation: true
    }
  });

  mainWindow.loadURL("http://localhost:5173");
}

// ============================================================================
// LOCAL FILE SYSTEM IPC HANDLERS
// ============================================================================

ipcMain.handle("fs-readdir", async (event, dirPath) => {
  try {
    const files = await fs.readdir(dirPath, { withFileTypes: true });
    return files.map(f => ({
      name: f.name,
      type: f.isDirectory() ? "d" : "f",
      path: path.join(dirPath, f.name)
    }));
  } catch (err) {
    throw new Error(`Failed to read directory: ${err.message}`);
  }
});

ipcMain.handle("fs-stat", async (event, filePath) => {
  try {
    const stats = await fs.stat(filePath);
    return {
      isDirectory: stats.isDirectory(),
      isFile: stats.isFile(),
      size: stats.size,
      modified: stats.mtime
    };
  } catch (err) {
    throw new Error(`Failed to stat file: ${err.message}`);
  }
});

ipcMain.handle("get-home-dir", async () => {
  if (process.platform === "win32") {
    return "C:\\";
  }
  return os.homedir();
});

// ============================================================================
// CONNECTION PERSISTENCE IPC HANDLERS
// ============================================================================

ipcMain.handle("connections-save", async (event, connections) => {
  try {
    store.set('connections', connections);
    return { success: true };
  } catch (error) {
    console.error('Failed to save connections:', error);
    return { success: false, message: error.message };
  }
});

ipcMain.handle("connections-load", async () => {
  try {
    const connections = store.get('connections', []);
    return { success: true, connections };
  } catch (error) {
    console.error('Failed to load connections:', error);
    return { success: false, message: error.message, connections: [] };
  }
});

ipcMain.handle("connections-add", async (event, connection) => {
  try {
    const connections = store.get('connections', []);
    const newConnection = {
      ...connection,
      id: Date.now().toString(),
      createdAt: new Date().toISOString()
    };
    connections.push(newConnection);
    store.set('connections', connections);
    return { success: true, connection: newConnection };
  } catch (error) {
    console.error('Failed to add connection:', error);
    return { success: false, message: error.message };
  }
});

ipcMain.handle("connections-update", async (event, connectionId, updates) => {
  try {
    const connections = store.get('connections', []);
    const index = connections.findIndex(conn => conn.id === connectionId);
    if (index === -1) {
      return { success: false, message: 'Connection not found' };
    }
    
    connections[index] = {
      ...connections[index],
      ...updates,
      updatedAt: new Date().toISOString()
    };
    store.set('connections', connections);
    return { success: true, connection: connections[index] };
  } catch (error) {
    console.error('Failed to update connection:', error);
    return { success: false, message: error.message };
  }
});

ipcMain.handle("connections-delete", async (event, connectionId) => {
  try {
    const connections = store.get('connections', []);
    const filteredConnections = connections.filter(conn => conn.id !== connectionId);
    store.set('connections', filteredConnections);
    return { success: true };
  } catch (error) {
    console.error('Failed to delete connection:', error);
    return { success: false, message: error.message };
  }
});

// ============================================================================
// SFTP CLIENT IPC HANDLERS
// ============================================================================

ipcMain.handle("sftp-list-files", async (event, connection, remotePath) => {
  const client = new SftpClient();
  try {
    console.log(`Connecting to SFTP: ${connection.host}:${connection.port} as ${connection.username}`);
    await client.connect({
      host: connection.host,
      port: connection.port,
      username: connection.username,
      password: connection.password
    });
    console.log(`Connected! Listing files in: ${remotePath}`);
    const files = await client.list(remotePath);
    console.log(`Found ${files.length} files`);
    return files.map(f => ({
      name: f.name,
      type: f.type === 'd' ? 'd' : 'f',
      size: f.size,
      modified: f.modifyTime
    }));
  } catch (err) {
    console.error(`SFTP error:`, err);
    throw new Error(`SFTP error: ${err.message}`);
  } finally {
    client.end();
  }
});

ipcMain.handle("sftp-download", async (event, connection, remotePath, localPath) => {
  const client = new SftpClient();
  try {
    await client.connect({
      host: connection.host,
      port: connection.port,
      username: connection.username,
      password: connection.password
    });
    await client.fastGet(remotePath, localPath);
  } finally {
    client.end();
  }
});

ipcMain.handle("sftp-upload", async (event, connection, localPath, remotePath) => {
  const client = new SftpClient();
  try {
    await client.connect({
      host: connection.host,
      port: connection.port,
      username: connection.username,
      password: connection.password
    });
    await client.fastPut(localPath, remotePath);
  } finally {
    client.end();
  }
});


// ============================================================================
// MENU CONFIGURATION
// ============================================================================

const menuTemplate = [
  {
    label: "File",
    submenu: [
      { role: "quit" }
    ]
  },
  {
    label: "Edit",
    submenu: [
      { role: "undo" },
      { role: "redo" },
      { type: "separator" },
      { role: "cut" },
      { role: "copy" },
      { role: "paste" }
    ]
  },
  {
    label: "View",
    submenu: [
      { role: "reload" },
      { role: "toggledevtools" },
      { type: "separator" },
      { role: "resetzoom" },
      { role: "zoomin" },
      { role: "zoomout" }
    ]
  },
  {
    label: "Connections",
    submenu: [
      {
        label: "Add Connection...",
        accelerator: "CmdOrCtrl+N",
        click: () => {
          mainWindow.webContents.send("menu-add-connection");
        }
      },
      { type: "separator" },
      {
        label: "Manage Connections",
        click: () => {
          mainWindow.webContents.send("menu-toggle-connection-pills");
        }
      }
    ]
  },
];

// ============================================================================
// APP LIFECYCLE
// ============================================================================

app.whenReady().then(async () => {
  createWindow();
  const menu = Menu.buildFromTemplate(menuTemplate);
  Menu.setApplicationMenu(menu);
  
  // Start SFTP server automatically in background
  try {
    const initialized = await sftpServer.initialize();
    if (initialized) {
      sftpServer.start();
      sftpServerRunning = true;
      console.log('SFTP server started automatically on port 8022');
    }
  } catch (error) {
    console.error('Failed to start SFTP server automatically:', error);
  }
});

app.on("window-all-closed", () => {
  if (sftpServerRunning) {
    sftpServer.stop();
    sftpServerRunning = false;
  }
  
  if (process.platform !== "darwin") app.quit();
});

app.on("activate", () => {
  if (BrowserWindow.getAllWindows().length === 0) createWindow();
});

app.on("before-quit", () => {
  if (sftpServerRunning) {
    sftpServer.stop();
    sftpServerRunning = false;
  }
});
