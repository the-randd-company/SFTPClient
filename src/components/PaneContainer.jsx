import React, { useState, useEffect, useRef } from 'react';
import ConnectionManager from './ConnectionManager';
import ConnectionTabs from './ConnectionTabs';
import FileExplorer from './FileExplorer';

export default function PaneContainer({
  connections,
  addConnection,
  deleteConnection,
  showAddConnectionForm,
  setShowAddConnectionForm,
  openConnectionInTab,
  showConnectionPills,
  setShowConnectionPills
}) {
  const [panes, setPanes] = useState([]);
  const tabIdCounter = useRef(30000);
  const paneIdCounter = useRef(40000);

  // Initialize with one Local Files pane
  useEffect(() => {
    const init = async () => {
      let initialPath = '/';
      if (window.electronAPI) {
        try {
          initialPath = await window.electronAPI.getHomeDir();
        } catch (err) {
          console.error('Failed to get home directory:', err);
        }
      }
      const initialPaneId = ++paneIdCounter.current;
      const initialTabId = ++tabIdCounter.current;
      setPanes([
        {
          id: initialPaneId,
          tabs: [{ id: initialTabId, name: 'Local Files', type: 'local', path: initialPath }],
          activeTabId: initialTabId,
        },
      ]);
    };
    init();
  }, []);

  // Handle opening connection tabs
  useEffect(() => {
    const handleOpenTab = (e) => {
      const conn = e.detail;
      const newTabId = ++tabIdCounter.current;
      const newTab = { id: newTabId, name: conn.name, type: 'remote', connection: conn, path: '/' };

      setPanes((prev) => {
        if (!prev.length) {
          const newPaneId = ++paneIdCounter.current;
          return [{ id: newPaneId, tabs: [newTab], activeTabId: newTabId }];
        }
        // Always open in first pane
        return prev.map((p, i) =>
          i === 0 ? { ...p, tabs: [...p.tabs, newTab], activeTabId: newTabId } : p
        );
      });
    };

    window.addEventListener('open-connection-tab', handleOpenTab);
    return () => window.removeEventListener('open-connection-tab', handleOpenTab);
  }, []);

  // Helper to find a tab’s location
  const findTabLocation = (tabId) => {
    for (const pane of panes) {
      const idx = pane.tabs.findIndex((t) => String(t.id) === String(tabId));
      if (idx !== -1) return { paneId: pane.id, index: idx };
    }
    return null;
  };

  // ✅ Unified move tab logic (with full cleanup)
  const moveTab = (fromPaneId, tabId, toPaneId = null) => {
    setPanes((prev) => {
      const fromPane = prev.find((p) => p.id === Number(fromPaneId));
      if (!fromPane) return prev;

      const tab = fromPane.tabs.find((t) => t.id === Number(tabId));
      if (!tab) return prev;

      let updated = prev.map((p) => ({ ...p }));

      // Remove from old pane
      updated = updated.map((p) => {
        if (p.id === fromPaneId) {
          const newTabs = p.tabs.filter((t) => t.id !== tab.id);
          return {
            ...p,
            tabs: newTabs,
            activeTabId: newTabs.length > 0 ? newTabs[newTabs.length - 1].id : null,
          };
        }
        return p;
      });

      if (toPaneId) {
        // Move into existing pane
        updated = updated.map((p) =>
          p.id === Number(toPaneId)
            ? { ...p, tabs: [...p.tabs, tab], activeTabId: tab.id }
            : p
        );
      } else {
        // Create new pane
        const newPaneId = ++paneIdCounter.current;
        updated.push({ id: newPaneId, tabs: [tab], activeTabId: tab.id });
      }

      // 🔥 Clean up empty panes (don’t keep empty index 0 anymore)
      let cleaned = updated.filter((p) => p.tabs.length > 0);

      // Always ensure at least one pane exists
      if (cleaned.length === 0) {
        const newPaneId = ++paneIdCounter.current;
        const newTabId = ++tabIdCounter.current;
        cleaned.push({
          id: newPaneId,
          tabs: [{ id: newTabId, name: 'Local Files', type: 'local', path: '/' }],
          activeTabId: newTabId,
        });
      }

      return cleaned;
    });
  };

  const updateTabPath = (tabId, newPath) => {
    setPanes((prev) =>
      prev.map((pane) => ({
        ...pane,
        tabs: pane.tabs.map((tab) =>
          tab.id === tabId ? { ...tab, path: newPath } : tab
        ),
      }))
    );
  };

  const setActiveTab = (paneId, tabId) => {
    setPanes((prev) =>
      prev.map((p) => (p.id === paneId ? { ...p, activeTabId: tabId } : p))
    );
  };

  const parseDragData = (e) => {
    const raw =
      e.dataTransfer.getData('application/tab') ||
      e.dataTransfer.getData('text/plain');
    if (!raw) return null;
    try {
      const parsed = JSON.parse(raw);
      return parsed.tabId ? parsed : null;
    } catch {
      const [tabId, fromPaneId] = raw.split(',').map(Number);
      return tabId ? { tabId, fromPaneId } : null;
    }
  };

  const handlePaneDrop = (e, targetPaneId) => {
    e.preventDefault();
    const parsed = parseDragData(e);
    if (!parsed) return;
    let { tabId, fromPaneId } = parsed;
    if (!fromPaneId) {
      const loc = findTabLocation(tabId);
      if (!loc) return;
      fromPaneId = loc.paneId;
    }
    moveTab(fromPaneId, tabId, targetPaneId);
  };

  const handleContainerDrop = (e) => {
    e.preventDefault();
    const parsed = parseDragData(e);
    if (!parsed) return;
    let { tabId, fromPaneId } = parsed;
    if (!fromPaneId) {
      const loc = findTabLocation(tabId);
      if (!loc) return;
      fromPaneId = loc.paneId;
    }
    moveTab(fromPaneId, tabId, null);
  };

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        height: '100vh',
        background: '#1a1a1a',
      }}
    >
      <ConnectionManager
        connections={connections}
        onAddConnection={addConnection}
        onDeleteConnection={deleteConnection}
        onOpenConnection={openConnectionInTab}
        showForm={showAddConnectionForm}
        setShowForm={setShowAddConnectionForm}
        showPills={showConnectionPills}
        setShowPills={setShowConnectionPills}
      />

      <div
        style={{ display: 'flex', flex: 1, overflow: 'hidden' }}
        onDragOver={(e) => e.preventDefault()}
        onDrop={handleContainerDrop}
      >
        {panes.map((pane, index) => {
          const activeTab = pane.tabs.find((t) => t.id === pane.activeTabId);
          return (
            <div
              key={pane.id}
              style={{
                flex: 1,
                minWidth: 300,
                display: 'flex',
                flexDirection: 'column',
                borderLeft: index > 0 ? '1px solid #2a2a2a' : 'none',
              }}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => handlePaneDrop(e, pane.id)}
            >
              <ConnectionTabs
                paneId={pane.id}
                tabs={pane.tabs}
                activeTabId={pane.activeTabId}
                onSwitch={(tabId) => setActiveTab(pane.id, tabId)}
                onMove={(tabId, targetPaneId) => moveTab(pane.id, tabId, targetPaneId)}
              />
              {activeTab && (
                <FileExplorer
                  tab={activeTab}
                  onNavigate={(path) => updateTabPath(activeTab.id, path)}
                />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
