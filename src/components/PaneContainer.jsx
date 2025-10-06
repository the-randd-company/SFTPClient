import React, { useState, useEffect } from 'react';
import ConnectionManager from './ConnectionManager';
import ConnectionTabs from './ConnectionTabs';
import FileExplorer from './FileExplorer';

export default function PaneContainer({ connections, addConnection, deleteConnection, showAddConnectionForm, setShowAddConnectionForm, openConnectionInTab }) {
  const [panes, setPanes] = useState([]);

  // Initialize with local files tab pointing to C:\ (or home directory)
  useEffect(() => {
    const initializePane = async () => {
      let initialPath = "/";
      if (window.electronAPI) {
        try {
          initialPath = await window.electronAPI.getHomeDir();
        } catch (err) {
          console.error("Failed to get home directory:", err);
        }
      }
      setPanes([{ 
        id: 1, 
        tabs: [{ id: 101, name: "Local Files", type: "local", path: initialPath }], 
        activeTabId: 101, 
        width: null 
      }]);
    };
    initializePane();
  }, []);

  useEffect(() => {
    const handleOpenTab = (e) => {
      const conn = e.detail;
      const newTab = { id: Date.now(), name: conn.name, type: "remote", connection: conn, path: "/" };
      setPanes(prev => prev.map((p, i) => i === 0 ? { ...p, tabs: [...p.tabs, newTab], activeTabId: newTab.id } : p));
    };
    window.addEventListener("open-connection-tab", handleOpenTab);
    return () => window.removeEventListener("open-connection-tab", handleOpenTab);
  }, []);

  const switchTab = (paneId, tabId) => setPanes(prev => prev.map(p => p.id === paneId ? { ...p, activeTabId: tabId } : p));

  const moveTab = (fromPaneId, tabId, toPaneId = null) => {
    setPanes(prev => {
      const fromPane = prev.find(p => p.id === fromPaneId);
      const tab = fromPane.tabs.find(t => t.id === tabId);
      const newFromPane = { ...fromPane, tabs: fromPane.tabs.filter(t => t.id !== tabId) };
      if (!toPaneId) {
        const newPane = { id: Date.now(), tabs: [tab], activeTabId: tab.id };
        return [...prev.filter(p => p.id !== fromPaneId), newFromPane, newPane];
      }
      return prev.map(p => {
        if (p.id === fromPaneId) return newFromPane;
        if (p.id === toPaneId) return { ...p, tabs: [...p.tabs, tab], activeTabId: tab.id };
        return p;
      });
    });
  };

  const updateTabPath = (tabId, newPath) => {
    setPanes(prev => prev.map(pane => ({
      ...pane,
      tabs: pane.tabs.map(tab => tab.id === tabId ? { ...tab, path: newPath } : tab)
    })));
  };

  const handleOpenConnection = (conn) => openConnectionInTab(conn);

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "100vh", background: "#1a1a1a" }}>
      <ConnectionManager
        connections={connections}
        onAddConnection={addConnection}
        onDeleteConnection={deleteConnection}
        onOpenConnection={handleOpenConnection}
        showForm={showAddConnectionForm}
        setShowForm={setShowAddConnectionForm}
      />

      <div style={{ display: "flex", flex: 1 }}>
        {panes.map((pane, index) => {
          const activeTab = pane.tabs.find(t => t.id === pane.activeTabId);
          return (
            <div key={pane.id} style={{ flex: pane.width ? "none" : 1, width: pane.width || "auto", minWidth: 300, display: "flex", flexDirection: "column", borderLeft: index > 0 ? "1px solid #2a2a2a" : "none" }}>
              <ConnectionTabs tabs={pane.tabs} activeTabId={pane.activeTabId} onSwitch={tabId => switchTab(pane.id, tabId)} onMove={tabId => moveTab(pane.id, tabId)} />
              {activeTab && <FileExplorer tab={activeTab} onNavigate={(path) => updateTabPath(activeTab.id, path)} />}
            </div>
          );
        })}
      </div>
    </div>
  );
}