import React, { useState, useEffect, useRef } from 'react';
import ConnectionManager from './ConnectionManager';
import ConnectionTabs from './ConnectionTabs';
import FileExplorer from './FileExplorer';

export default function PaneContainer({ connections, addConnection, deleteConnection, showAddConnectionForm, setShowAddConnectionForm, openConnectionInTab, showConnectionPills, setShowConnectionPills }) {
  const [panes, setPanes] = useState([]);
  const tabIdCounter = useRef(30000);
  const paneIdCounter = useRef(40000);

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
      const initialPaneId = ++paneIdCounter.current;
      const initialTabId = ++tabIdCounter.current;
      setPanes([{ 
        id: initialPaneId, 
        tabs: [{ id: initialTabId, name: "Local Files", type: "local", path: initialPath }], 
        activeTabId: initialTabId, 
        width: null 
      }]);
    };
    initializePane();
  }, []);

  useEffect(() => {
    const handleOpenTab = (e) => {
      const conn = e.detail;
      const newTabId = ++tabIdCounter.current;
      const newTab = { id: newTabId, name: conn.name, type: "remote", connection: conn, path: "/" };
      setPanes(prev => prev.map((p, i) => i === 0 ? { ...p, tabs: [...p.tabs, newTab], activeTabId: newTab.id } : p));
    };
    window.addEventListener("open-connection-tab", handleOpenTab);
    return () => window.removeEventListener("open-connection-tab", handleOpenTab);
  }, []);

  const switchTab = (paneId, tabId) => setPanes(prev => prev.map(p => p.id === paneId ? { ...p, activeTabId: tabId } : p));

  const moveTab = (fromPaneId, tabId, toPaneId = null) => {
    setPanes(prev => {
      const fromPane = prev.find(p => p.id === fromPaneId);
      if (!fromPane) return prev;
      
      const tab = fromPane.tabs.find(t => t.id === tabId);
      if (!tab) return prev;
      
      // Remove tab from source pane
      const newFromTabs = fromPane.tabs.filter(t => t.id !== tabId);
      
      // If source pane becomes empty, remove it
      if (newFromTabs.length === 0 && prev.length > 1) {
        if (!toPaneId) {
          // Creating new pane
          const newPaneId = ++paneIdCounter.current;
          const newPane = { id: newPaneId, tabs: [tab], activeTabId: tab.id, width: null };
          return [...prev.filter(p => p.id !== fromPaneId), newPane];
        } else {
          // Moving to existing pane
          return prev.filter(p => p.id !== fromPaneId).map(p => {
            if (p.id === toPaneId) {
              return { ...p, tabs: [...p.tabs, tab], activeTabId: tab.id };
            }
            return p;
          });
        }
      }
      
      // Update source pane with remaining tabs
      const newFromPane = { 
        ...fromPane, 
        tabs: newFromTabs,
        activeTabId: newFromTabs.length > 0 ? newFromTabs[newFromTabs.length - 1].id : null
      };
      
      if (!toPaneId) {
        // Create new pane
        const newPaneId = ++paneIdCounter.current;
        const newPane = { id: newPaneId, tabs: [tab], activeTabId: tab.id, width: null };
        return prev.map(p => p.id === fromPaneId ? newFromPane : p).concat(newPane);
      } else {
        // Move to existing pane
        return prev.map(p => {
          if (p.id === fromPaneId) return newFromPane;
          if (p.id === toPaneId) return { ...p, tabs: [...p.tabs, tab], activeTabId: tab.id };
          return p;
        });
      }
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
        showPills={showConnectionPills}
        setShowPills={setShowConnectionPills}
      />

      <div style={{ display: "flex", flex: 1 }}>
        {panes.map((pane, index) => {
          const activeTab = pane.tabs.find(t => t.id === pane.activeTabId);
          return (
            <div key={pane.id} style={{ flex: pane.width ? "none" : 1, width: pane.width || "auto", minWidth: 300, display: "flex", flexDirection: "column", borderLeft: index > 0 ? "1px solid #2a2a2a" : "none" }}>
              <ConnectionTabs 
                paneId={pane.id}
                tabs={pane.tabs} 
                activeTabId={pane.activeTabId} 
                onSwitch={tabId => switchTab(pane.id, tabId)} 
                onMove={(tabId, targetPaneId) => moveTab(pane.id, tabId, targetPaneId)} 
              />
              {activeTab && <FileExplorer tab={activeTab} onNavigate={(path) => updateTabPath(activeTab.id, path)} />}
            </div>
          );
        })}
      </div>
    </div>
  );
}