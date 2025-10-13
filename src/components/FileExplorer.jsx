import React, { useState, useEffect, useRef } from 'react';
import { showNotification } from './Notification';

export default function FileExplorer({ tab, onNavigate, onCreateTabFromDirectory }) {
  const [files, setFiles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [cache, setCache] = useState({});
  const [selectedFiles, setSelectedFiles] = useState([]);
  const lastSelectedIndex = useRef(null);
  const focusedIndex = useRef(null);
  const lastClickedDir = useRef(null);
  const armedDirIndex = useRef(null);
  const containerRef = useRef(null);

  useEffect(() => {
    fetchFiles();
    setSelectedFiles([]);
    lastSelectedIndex.current = null;
    focusedIndex.current = null;
    lastClickedDir.current = null;
    armedDirIndex.current = null;
  }, [tab.path, tab.type, tab.connection?.id]);

  const handleEnterKey = () => {
    const selectedIndexes = selectedFiles
      .map(name => files.findIndex(f => f.name === name))
      .filter(i => i >= 0);
    const folderIndexes = selectedIndexes.filter(i => files[i].type === 'd');
    if (!folderIndexes.length) return;

    const topFolderIndex = Math.min(...folderIndexes);
    const topFolder = files[topFolderIndex];

    if (lastClickedDir.current === topFolder.name) {
      navigateDirectory(topFolder);
    } else {
      lastClickedDir.current = topFolder.name;
      armedDirIndex.current = topFolderIndex;
      setSelectedFiles([topFolder.name]);
    }
  };

  const focusAndScroll = (index, shiftKey, ctrlKey) => {
    focusedIndex.current = index;
    const file = files[index];

    if (shiftKey && lastSelectedIndex.current !== null) {
      const start = Math.min(lastSelectedIndex.current, index);
      const end = Math.max(lastSelectedIndex.current, index);
      const range = files.slice(start, end + 1).map(f => f.name);
      const newSelected = Array.from(new Set([...selectedFiles, ...range]));
      setSelectedFiles(newSelected);
    } else if (ctrlKey) {
      // Ctrl/Cmd does not change selection
    } else {
      setSelectedFiles([file.name]);
      lastSelectedIndex.current = index;
    }

    const container = containerRef.current;
    const child = container?.querySelectorAll('li')[index + (canGoUp ? 1 : 0)];
    child?.scrollIntoView({ block: 'nearest' });
  };

  const navigateDirectory = (file) => {
    try {
      if (tab.type === 'local') {
        onNavigate(file.path);
      } else {
        const newPath = file.path || `${tab.path}${tab.path.endsWith('/') ? '' : '/'}${file.name}`;
        onNavigate(newPath);
      }
      lastClickedDir.current = null;
      armedDirIndex.current = null;
    } catch (err) {
      console.error('Navigation failed:', err);
      showNotification(`Failed to navigate: ${err.message}`, 'error');
      onNavigate(tab.path); // fallback to original path
    }
  };

  async function fetchFiles() {
    const cacheKey = tab.type === "local" ? `local:${tab.path}` : `remote:${tab.connection?.id}:${tab.path}`;
    if (cache[cacheKey]) {
      setFiles(sortFiles(cache[cacheKey]));
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      let fileList;

      if (tab.type === "local") {
        if (window.electronAPI) {
          try {
            fileList = await window.electronAPI.readDirectory(tab.path);
          } catch (err) {
            console.error('Local directory read failed:', err);
            showNotification(`Permission denied or error reading ${tab.path}`, 'error');
            fileList = []; // fallback
          }
        } else {
          fileList = [
            { name: "Documents", type: "d", path: "/Documents" },
            { name: "Downloads", type: "d", path: "/Downloads" },
            { name: "file.txt", type: "f", path: "/file.txt" }
          ];
        }
      } else {
        if (window.electronAPI && tab.connection) {
          showNotification(`Connecting to ${tab.connection.name}...`, "info");
          try {
            const sftpFiles = await window.electronAPI.sftpListFiles(tab.connection, tab.path);
            fileList = sftpFiles.map(f => ({
              ...f,
              path: `${tab.path}${tab.path.endsWith('/') ? '' : '/'}${f.name}`
            }));
          } catch (err) {
            console.error(`SFTP error on ${tab.path}:`, err);
            showNotification(`Permission denied or error reading ${tab.path} on ${tab.connection.name}`, 'error');
            fileList = []; // fallback
          }
        } else {
          fileList = [];
        }
      }

      setFiles(sortFiles(fileList));
      setCache(prev => ({ ...prev, [cacheKey]: fileList }));
    } catch (err) {
      console.error('Fetch files failed:', err);
      setError(err.message);
      setFiles([]);
      onNavigate(tab.path); // fallback
    } finally {
      setLoading(false);
    }
  }

  // helper function: files first, directories second, alphabetically
  function sortFiles(fileArray) {
    return [...fileArray].sort((a, b) => {
      if (a.type === b.type) {
        return a.name.toLowerCase().localeCompare(b.name.toLowerCase());
      }
      return a.type === "f" ? -1 : 1; // files first
    });
  }

  const handleDragStart = (e, file, index) => {
    if (file.type !== 'd' || selectedFiles.length !== 1 || !selectedFiles.includes(file.name)) {
      e.preventDefault();
      return;
    }

    const directoryPath = tab.type === 'local' 
      ? file.path 
      : (file.path || `${tab.path}${tab.path.endsWith('/') ? '' : '/'}${file.name}`);

    const dragData = {
      type: 'directory',
      name: file.name,
      path: directoryPath,
      tabType: tab.type,
      connection: tab.connection
    };

    e.dataTransfer.setData('application/directory', JSON.stringify(dragData));
    e.dataTransfer.effectAllowed = 'copy';
  };

  const handleFileClick = (file, index, event) => {
    let newSelectedFiles = [];

    if (event.shiftKey && lastSelectedIndex.current !== null) {
      const start = Math.min(lastSelectedIndex.current, index);
      const end = Math.max(lastSelectedIndex.current, index);
      newSelectedFiles = Array.from(new Set([...selectedFiles, ...files.slice(start, end + 1).map(f => f.name)]));
    } else if (event.ctrlKey || event.metaKey) {
      if (selectedFiles.includes(file.name)) {
        newSelectedFiles = selectedFiles.filter(f => f !== file.name);
      } else {
        newSelectedFiles = [...selectedFiles, file.name];
      }
    } else {
      newSelectedFiles = [file.name];
    }

    setSelectedFiles(newSelectedFiles);
    lastSelectedIndex.current = index;
    focusedIndex.current = index;

    if (file.type === "d" && newSelectedFiles.length === 1 && newSelectedFiles[0] === file.name) {
      if (lastClickedDir.current === file.name) {
        navigateDirectory(file);
      } else {
        lastClickedDir.current = file.name;
        armedDirIndex.current = index;
      }
    } else {
      lastClickedDir.current = null;
      armedDirIndex.current = null;
    }
  };

  const handleGoUp = () => {
    try {
      if (tab.type === "local") {
        if (tab.path.match(/^[A-Z]:\\?$/i)) return;
        const pathParts = tab.path.split(/[/\\]/).filter(Boolean);
        pathParts.pop();
        let newPath;
        if (pathParts.length === 1 && pathParts[0].match(/^[A-Z]:$/i)) newPath = pathParts[0] + "\\";
        else if (pathParts.length === 0) newPath = "C:\\";
        else newPath = pathParts.join("\\") + "\\";
        onNavigate(newPath);
      } else {
        if (tab.path === "/") return;
        const pathParts = tab.path.split("/").filter(Boolean);
        const newPath = "/" + pathParts.slice(0, -1).join("/");
        onNavigate(newPath);
      }
      setSelectedFiles([]);
      lastSelectedIndex.current = null;
      focusedIndex.current = null;
      lastClickedDir.current = null;
      armedDirIndex.current = null;
    } catch (err) {
      console.error('Failed to go up:', err);
      showNotification('Cannot go up: ' + err.message, 'error');
      onNavigate(tab.path); // fallback
    }
  };

  const canGoUp = tab.type === "local" 
    ? !tab.path.match(/^[A-Z]:\\?$/i) 
    : tab.path !== "/";

  if (loading) return <div style={{ padding: 20, color: "#888", fontSize: "13px" }}>Loading files...</div>;
  if (error) return <div style={{ padding: 20, color: "#ff4a4a", fontSize: "13px" }}>Error: {error}</div>;

  return (
    <div 
      ref={containerRef} 
      tabIndex={0} 
      style={{ 
        padding: 12, 
        overflow: "auto", 
        flex: 1, 
        background: "#1f1f1f", 
        outline: "none",
        userSelect: "none",
        WebkitUserSelect: "none",
        MozUserSelect: "none",
        msUserSelect: "none"
      }}
    >
      <div style={{ 
        fontSize: "12px", 
        color: "#888", 
        marginBottom: "12px", 
        paddingBottom: "8px", 
        borderBottom: "1px solid #2a2a2a", 
        whiteSpace: "nowrap", 
        overflow: "hidden", 
        textOverflow: "ellipsis",
        userSelect: "none",
        WebkitUserSelect: "none",
        MozUserSelect: "none",
        msUserSelect: "none"
      }}>
        <span style={{ fontFamily: "monospace" }}>
          {armedDirIndex.current !== null ? '> ' : ''}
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
              display: "flex",
              alignItems: "center",
              fontWeight: "500",
              transition: "background 0.2s",
              userSelect: "none",
              WebkitUserSelect: "none",
              MozUserSelect: "none",
              msUserSelect: "none"
            }} 
            onMouseEnter={e => e.currentTarget.style.background = "#2a2a2a"} 
            onMouseLeave={e => e.currentTarget.style.background = "transparent"}
          >
            <span style={{ marginRight: "8px" }}>📁</span>
            ..
          </li>
        )}
        {files.map((f, idx) => {
          const isSelected = selectedFiles.includes(f.name);
          const isArmed = armedDirIndex.current === idx;
          const isDraggable = f.type === 'd' && selectedFiles.length === 1 && isSelected;
          
          return (
            <li 
              key={f.name}
              draggable={isDraggable}
              onDragStart={(e) => handleDragStart(e, f, idx)}
              onClick={(e) => handleFileClick(f, idx, e)}
              style={{ 
                whiteSpace: "nowrap", 
                overflow: "hidden", 
                textOverflow: "ellipsis", 
                padding: "6px 8px", 
                fontSize: "13px", 
                color: "#e0e0e0", 
                cursor: isDraggable ? "grab" : "pointer", 
                display: "flex",
                alignItems: "center",
                background: isSelected ? "#3a3a5c" : "transparent",
                transition: "background 0.2s",
                userSelect: "none",
                WebkitUserSelect: "none",
                MozUserSelect: "none",
                msUserSelect: "none"
              }} 
              onMouseEnter={e => e.currentTarget.style.background = isSelected ? "#3a3a5c" : "#2a2a2a"} 
              onMouseLeave={e => e.currentTarget.style.background = isSelected ? "#3a3a5c" : "transparent"}
            >
              <span style={{ marginRight: "8px" }}>{f.type === "d" ? "📁" : "📄"}</span>
              {isArmed ? '> ' : ''}
              {f.name}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
