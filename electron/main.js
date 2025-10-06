import { app, BrowserWindow, Menu, ipcMain } from "electron";
import path from "path";
import { fileURLToPath } from "url";
import fs from "fs/promises";
import os from "os";
import SftpClient from 'ssh2-sftp-client';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

let mainWindow;
const sftpConnections = new Map(); // Store persistent connections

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

  mainWindow.loadURL("http://localhost:5173"); // dev server
  // mainWindow.loadFile(path.join(__dirname, "dist/index.html")); // production
}

// IPC Handlers for file system operations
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
  // Return C:\ on Windows, home directory on other platforms
  if (process.platform === "win32") {
    return "C:\\";
  }
  return os.homedir();
});

// SFTP Handlers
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

app.whenReady().then(() => {
  createWindow();

  // Build the native menu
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
    }
  ];

  const menu = Menu.buildFromTemplate(menuTemplate);
  Menu.setApplicationMenu(menu);
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});

app.on("activate", () => {
  if (BrowserWindow.getAllWindows().length === 0) createWindow();
});