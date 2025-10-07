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

  useEffect(() => {
    const init = async () => {
      let initialPath = '/';
      if (window.electronAPI) {
        try { initialPath = await window.electronAPI.getHomeDir(); } 
        catch (err) { console.error('Failed to get home directory:', err); }
      }
      const initialPaneId = ++paneIdCounter.current;
      const initialTabId = ++tabIdCounter.current;
      setPanes([
        { id: initialPaneId, tabs: [{ id: initialTabId, name: 'Local Files', type: 'local', path: initialPath }], activeTabId: initialTabId },
      ]);
    };
    init();
  }, []);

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
        return prev.map((p, i) => i === 0 ? { ...p, tabs: [...p.tabs, newTab], activeTabId: newTabId } : p);
      });
    };
    window.addEventListener('open-connection-tab', handleOpenTab);
    return () => window.removeEventListener('open-connection-tab', handleOpenTab);
  }, []);

  const findTabLocation = (tabId) => {
    for (const pane of panes) {
      const idx = pane.tabs.findIndex((t) => String(t.id) === String(tabId));
      if (idx !== -1) return { paneId: pane.id, index: idx };
    }
    return null;
  };

  const createTabFromDirectory = (targetPaneId, dirInfo) => {
    setPanes((prev) => {
      const allTabs = prev.flatMap(p => p.tabs);
      const existingTab = allTabs.find(t => {
        const samePathAndType = t.path === dirInfo.path && t.type === dirInfo.tabType;
        const sameConnection = JSON.stringify(t.connection) === JSON.stringify(dirInfo.connection);
        return samePathAndType && sameConnection;
      });

      if (existingTab) {
        const existingPane = prev.find(p => p.tabs.some(t => t.id === existingTab.id));
        if (existingPane) {
          return prev.map(p => p.id === existingPane.id ? { ...p, activeTabId: existingTab.id } : p);
        }
        return prev;
      }

      const newTabId = ++tabIdCounter.current;
      const newTab = {
        id: newTabId,
        name: dirInfo.name,
        type: dirInfo.tabType,
        path: dirInfo.path,
        connection: dirInfo.connection
      };

      let updated = [...prev];

      if (targetPaneId === null) {
        const newPaneId = ++paneIdCounter.current;
        updated.push({ id: newPaneId, tabs: [newTab], activeTabId: newTabId });
      } else {
        updated = updated.map(p => 
          p.id === targetPaneId 
            ? { ...p, tabs: [...p.tabs, newTab], activeTabId: newTabId }
            : p
        );
      }

      return updated;
    });
  };

  const moveTab = (fromPaneId, tabId, toPaneId = null) => {
    setPanes((prev) => {
      const fromPane = prev.find((p) => p.id === Number(fromPaneId));
      if (!fromPane) return prev;
      const tab = fromPane.tabs.find((t) => t.id === Number(tabId));
      if (!tab) return prev;

      let updated = prev.map((p) => ({ ...p }));

      updated = updated.map((p) =>
        p.id === fromPaneId
          ? { ...p, tabs: p.tabs.filter(t => t.id !== tab.id), activeTabId: p.tabs.filter(t => t.id !== tab.id).slice(-1)[0]?.id || null }
          : p
      );

      if (toPaneId) {
        updated = updated.map((p) => p.id === Number(toPaneId) ? { ...p, tabs: [...p.tabs, tab], activeTabId: tab.id } : p);
      } else {
        updated.push({ id: ++paneIdCounter.current, tabs: [tab], activeTabId: tab.id });
      }

      updated = updated.filter(p => p.tabs.length > 0);

      if (updated.length === 0) {
        const newPaneId = ++paneIdCounter.current;
        const newTabId = ++tabIdCounter.current;
        updated.push({ id: newPaneId, tabs: [{ id: newTabId, name: 'Local Files', type: 'local', path: '/' }], activeTabId: newTabId });
      }

      return updated;
    });
  };

  const updateTabPath = (tabId, newPath) => {
    setPanes(prev => prev.map(p => ({ ...p, tabs: p.tabs.map(t => t.id === tabId ? { ...t, path: newPath } : t) })));
  };

  const setActiveTab = (paneId, tabId) => {
    setPanes(prev => prev.map(p => p.id === paneId ? { ...p, activeTabId: tabId } : p));
  };

  const deleteTab = (paneId, tabId) => {
    setPanes(prev => {
      let updated = prev.map(p => p.id === paneId ? { ...p, tabs: p.tabs.filter(t => t.id !== tabId), activeTabId: p.tabs.filter(t => t.id !== tabId).slice(-1)[0]?.id || null } : p);
      updated = updated.filter(p => p.tabs.length > 0);
      if (updated.length === 0) {
        const newPaneId = ++paneIdCounter.current;
        const newTabId = ++tabIdCounter.current;
        updated.push({ id: newPaneId, tabs: [{ id: newTabId, name: 'Local Files', type: 'local', path: '/' }], activeTabId: newTabId });
      }
      return updated;
    });
  };

  const renameTab = (paneId, tabId, newName) => {
    setPanes(prev => prev.map(p => p.id === paneId ? { ...p, tabs: p.tabs.map(t => t.id === tabId ? { ...t, name: newName } : t) } : p));
  };

  const closePane = (paneId) => {
    setPanes(prev => {
      let updated = prev.filter(p => p.id !== paneId);
      if (updated.length === 0) {
        const newPaneId = ++paneIdCounter.current;
        const newTabId = ++tabIdCounter.current;
        updated.push({ id: newPaneId, tabs: [{ id: newTabId, name: 'Local Files', type: 'local', path: '/' }], activeTabId: newTabId });
      }
      return updated;
    });
  };

  const parseDragData = (e) => {
    const raw = e.dataTransfer.getData('application/tab') || e.dataTransfer.getData('text/plain');
    if (!raw) return null;
    try { const parsed = JSON.parse(raw); return parsed.tabId ? parsed : null; } catch { const [tabId, fromPaneId] = raw.split(',').map(Number); return tabId ? { tabId, fromPaneId } : null; }
  };

  const handlePaneDrop = (e, targetPaneId) => {
    e.preventDefault();
    const parsed = parseDragData(e);
    if (!parsed) return;
    let { tabId, fromPaneId } = parsed;
    if (!fromPaneId) { const loc = findTabLocation(tabId); if (!loc) return; fromPaneId = loc.paneId; }
    moveTab(fromPaneId, tabId, targetPaneId);
  };

  const handleContainerDrop = (e) => {
    e.preventDefault();
    const parsed = parseDragData(e);
    if (!parsed) return;
    let { tabId, fromPaneId } = parsed;
    if (!fromPaneId) { const loc = findTabLocation(tabId); if (!loc) return; fromPaneId = loc.paneId; }
    moveTab(fromPaneId, tabId, null);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100vh', background: '#1a1a1a' }}>
      <ConnectionManager
        connections={connections} onAddConnection={addConnection} onDeleteConnection={deleteConnection}
        onOpenConnection={openConnectionInTab} showForm={showAddConnectionForm} setShowForm={setShowAddConnectionForm}
        showPills={showConnectionPills} setShowPills={setShowConnectionPills}
      />

      <div style={{ display: 'flex', flex: 1, overflow: 'hidden' }} onDragOver={e => e.preventDefault()} onDrop={handleContainerDrop}>
        {panes.map((pane, index) => {
          const activeTab = pane.tabs.find(t => t.id === pane.activeTabId);
          return (
            <div
              key={pane.id}
              style={{ flex: 1, minWidth: 300, display: 'flex', flexDirection: 'column', borderLeft: index > 0 ? '1px solid #2a2a2a' : 'none' }}
              onDragOver={e => e.preventDefault()}
              onDrop={e => handlePaneDrop(e, pane.id)}
            >
              <ConnectionTabs
                paneId={pane.id} tabs={pane.tabs} activeTabId={pane.activeTabId}
                onSwitch={tabId => setActiveTab(pane.id, tabId)}
                onMove={(tabId, targetPaneId) => moveTab(pane.id, tabId, targetPaneId)}
                onDelete={tabId => deleteTab(pane.id, tabId)}
                onClosePane={() => closePane(pane.id)}
                onRenameTab={(tabId, newName) => renameTab(pane.id, tabId, newName)}
                onCreateTabFromDirectory={createTabFromDirectory}
              />
              {activeTab && (
                <FileExplorer 
                  tab={activeTab} 
                  onNavigate={path => updateTabPath(activeTab.id, path)}
                  onCreateTabFromDirectory={createTabFromDirectory}
                />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}