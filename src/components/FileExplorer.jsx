import React, { useState, useEffect } from 'react';
import { showNotification } from './Notification';

export default function FileExplorer({ tab, onNavigate }) {
  const [files, setFiles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [cache, setCache] = useState({});

  useEffect(() => {
    fetchFiles();
  }, [tab.path, tab.type, tab.connection?.id]);

  async function fetchFiles() {
    // Check cache first
    const cacheKey = tab.type === "local" ? `local:${tab.path}` : `remote:${tab.connection?.id}:${tab.path}`;
    if (cache[cacheKey]) {
      setFiles(cache[cacheKey]);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    
    try {
      let fileList;
      if (tab.type === "local") {
        // Read local file system via Electron IPC
        if (window.electronAPI) {
          fileList = await window.electronAPI.readDirectory(tab.path);
          setFiles(fileList);
          setCache(prev => ({ ...prev, [cacheKey]: fileList }));
        } else {
          // Fallback for development without Electron
          fileList = [
            { name: "Documents", type: "d", path: "/Documents" },
            { name: "Downloads", type: "d", path: "/Downloads" },
            { name: "file.txt", type: "f", path: "/file.txt" }
          ];
          setFiles(fileList);
        }
      } else {
        // Read remote file system via SFTP
        if (window.electronAPI && tab.connection) {
          showNotification(`Connecting to ${tab.connection.name}...`, "info");
          try {
            const sftpFiles = await window.electronAPI.sftpListFiles(tab.connection, tab.path);
            fileList = sftpFiles.map(f => ({
              ...f,
              path: `${tab.path}${tab.path.endsWith('/') ? '' : '/'}${f.name}`
            }));
            setFiles(fileList);
            setCache(prev => ({ ...prev, [cacheKey]: fileList }));
            showNotification(`Connected to ${tab.connection.name}`, "success");
          } catch (err) {
            showNotification(`Failed to connect to ${tab.connection.name}: ${err.message}`, "error");
            throw err;
          }
        } else {
          // Fallback
          fileList = [
            { name: "var", type: "d" },
            { name: "home", type: "d" },
            { name: "config.json", type: "f" }
          ];
          setFiles(fileList);
        }
      }
    } catch (err) {
      setError(err.message);
      console.error("Failed to fetch files:", err);
    } finally {
      setLoading(false);
    }
  }

  const handleFileClick = (file) => {
    if (file.type === "d") {
      // Navigate into directory
      if (tab.type === "local") {
        // Use the full path provided by the file object
        onNavigate(file.path);
      } else {
        // For remote SFTP, construct Unix-style path
        const newPath = file.path || `${tab.path}${tab.path.endsWith('/') ? '' : '/'}${file.name}`;
        onNavigate(newPath);
      }
    }
  };

  const handleGoUp = () => {
    if (tab.type === "local") {
      // For Windows paths
      if (tab.path.match(/^[A-Z]:\\?$/i)) {
        // Already at root (e.g., "C:\"), can't go up
        return;
      }
      const pathParts = tab.path.split(/[/\\]/).filter(Boolean);
      pathParts.pop();
      let newPath;
      if (pathParts.length === 1 && pathParts[0].match(/^[A-Z]:$/i)) {
        // Going to drive root
        newPath = pathParts[0] + "\\";
      } else if (pathParts.length === 0) {
        newPath = "C:\\";
      } else {
        newPath = pathParts.join("\\");
        if (!newPath.endsWith("\\")) newPath += "\\";
      }
      onNavigate(newPath);
    } else {
      // For remote/SFTP paths (Unix-style)
      if (tab.path === "/") return; // Already at root
      const pathParts = tab.path.split("/").filter(Boolean);
      pathParts.pop();
      const newPath = "/" + pathParts.join("/");
      onNavigate(newPath);
    }
  };

  const canGoUp = tab.type === "local" 
    ? !tab.path.match(/^[A-Z]:\\?$/i) 
    : tab.path !== "/";

  if (loading) return <div style={{ padding: 20, color: "#888", fontSize: "13px" }}>Loading files...</div>;
  if (error) return <div style={{ padding: 20, color: "#ff4a4a", fontSize: "13px" }}>Error: {error}</div>;

  return (
    <div style={{ padding: 12, overflow: "auto", flex: 1, background: "#1f1f1f" }}>
      <div style={{ fontSize: "12px", color: "#888", marginBottom: "12px", paddingBottom: "8px", borderBottom: "1px solid #2a2a2a" }}>
        <span style={{ fontFamily: "monospace" }}>
          {tab.path}
        </span>
      </div>
      <ul style={{ margin: 0, padding: 0, listStyle: "none" }}>
        {canGoUp && (
          <li 
            onClick={handleGoUp}
            style={{ 
              whiteSpace: "nowrap", 
              overflow: "hidden", 
              textOverflow: "ellipsis", 
              padding: "6px 8px", 
              fontSize: "13px", 
              color: "#4a9eff", 
              cursor: "pointer", 
              transition: "background 0.2s",
              display: "flex",
              alignItems: "center",
              fontWeight: "500"
            }} 
            onMouseEnter={e => e.currentTarget.style.background = "#2a2a2a"} 
            onMouseLeave={e => e.currentTarget.style.background = "transparent"}
          >
            <span style={{ marginRight: "8px" }}>📁</span>
            ..
          </li>
        )}
        {files.map(f => (
          <li 
            key={f.name} 
            onClick={() => handleFileClick(f)}
            style={{ 
              whiteSpace: "nowrap", 
              overflow: "hidden", 
              textOverflow: "ellipsis", 
              padding: "6px 8px", 
              fontSize: "13px", 
              color: "#e0e0e0", 
              cursor: "pointer", 
              transition: "background 0.2s",
              display: "flex",
              alignItems: "center"
            }} 
            onMouseEnter={e => e.currentTarget.style.background = "#2a2a2a"} 
            onMouseLeave={e => e.currentTarget.style.background = "transparent"}
          >
            <span style={{ marginRight: "8px" }}>{f.type === "d" ? "📁" : "📄"}</span>
            {f.name}
          </li>
        ))}
      </ul>
    </div>
  );
}