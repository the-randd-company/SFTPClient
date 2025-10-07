import React, { useState } from 'react';

export default function ConnectionTabs({ paneId, tabs, activeTabId, onSwitch, onMove, onDelete, onClosePane, onRenameTab, onCreateTabFromDirectory }) {
  const [dragging, setDragging] = useState(false);
  const [menu, setMenu] = useState({ visible: false, x: 0, y: 0, tabId: null });

  const handleDragStart = (e, tabId) => {
    setDragging(true);
    const payload = JSON.stringify({ tabId, fromPaneId: paneId });
    e.dataTransfer.setData('application/tab', payload);
    e.dataTransfer.setData('text/plain', `${tabId},${paneId}`);
  };
  const handleDragEnd = () => setDragging(false);

  const handleDrop = (e) => {
    e.preventDefault();
    
    // Check if it's a directory being dropped
    const directoryData = e.dataTransfer.getData('application/directory');
    if (directoryData) {
      try {
        const dirInfo = JSON.parse(directoryData);
        onCreateTabFromDirectory(paneId, dirInfo);
        return;
      } catch (err) {
        console.error('Failed to parse directory data:', err);
      }
    }

    // Otherwise handle tab drop
    try {
      const raw = e.dataTransfer.getData('application/tab') || e.dataTransfer.getData('text/plain');
      const parsed = JSON.parse(raw);
      if (parsed && parsed.tabId != null && parsed.fromPaneId != null) { 
        onMove(parsed.tabId, paneId); 
        return; 
      }
    } catch {
      const parts = (e.dataTransfer.getData('text/plain') || '').split(',');
      if (parts.length >= 2) { 
        const [tabId] = parts.map(Number); 
        if (!isNaN(tabId)) onMove(tabId, paneId); 
      }
    }
  };

  const handleDropNewPane = (e) => {
    e.preventDefault();
    
    // Check if it's a directory being dropped
    const directoryData = e.dataTransfer.getData('application/directory');
    if (directoryData) {
      try {
        const dirInfo = JSON.parse(directoryData);
        onCreateTabFromDirectory(null, dirInfo);
        return;
      } catch (err) {
        console.error('Failed to parse directory data:', err);
      }
    }

    // Otherwise handle tab drop to new pane
    try {
      const raw = e.dataTransfer.getData('application/tab') || e.dataTransfer.getData('text/plain');
      const parsed = JSON.parse(raw);
      if (parsed && parsed.tabId != null && parsed.fromPaneId != null) { 
        onMove(parsed.tabId, null); 
        return; 
      }
    } catch {
      const parts = (e.dataTransfer.getData('text/plain') || '').split(',');
      if (parts.length >= 2) { 
        const [tabId] = parts.map(Number); 
        if (!isNaN(tabId)) onMove(tabId, null); 
      }
    }
  };

  const openMenu = (e, tabId) => {
    if (e.target.dataset.plus) return;
    e.preventDefault();
    setMenu({ visible: true, x: e.clientX, y: e.clientY, tabId });
  };
  const closeMenu = () => setMenu({ visible: false, x: 0, y: 0, tabId: null });
  const handleDelete = () => { if (menu.tabId != null) onDelete(menu.tabId); closeMenu(); };
  const handleClosePane = () => { onClosePane(); closeMenu(); };
  const handleRename = () => {
    const newName = prompt('Enter new tab name:');
    if (newName && menu.tabId != null) onRenameTab(menu.tabId, newName);
    closeMenu();
  };

  return (
    <div style={{ display: 'flex', alignItems: 'center', borderBottom: '1px solid #2a2a2a', background: '#1a1a1a', position: 'relative' }}
      onDrop={handleDrop} onDragOver={e => e.preventDefault()}
    >
      {tabs.map(tab => (
        <div
          key={tab.id}
          draggable onDragStart={e => handleDragStart(e, tab.id)} onDragEnd={handleDragEnd}
          onClick={() => onSwitch(tab.id)}
          onContextMenu={e => openMenu(e, tab.id)}
          style={{
            padding: '8px 16px', cursor: 'pointer', backgroundColor: tab.id === activeTabId ? '#2a2a2a' : '#1a1a1a',
            borderRight: '1px solid #2a2a2a', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
            fontSize: '13px', color: tab.id === activeTabId ? '#e0e0e0' : '#888', fontWeight: tab.id === activeTabId ? '500' : '400', transition: 'all 0.2s',
          }}
          onMouseEnter={e => { if (tab.id !== activeTabId) e.target.style.backgroundColor = '#232323'; }}
          onMouseLeave={e => { if (tab.id !== activeTabId) e.target.style.backgroundColor = '#1a1a1a'; }}
        >
          {tab.name}
        </div>
      ))}

      {/* + Square */}
      <div
        data-plus
        onDragOver={e => e.preventDefault()} 
        onDrop={handleDropNewPane}
        style={{
          width: 28, height: 28, margin: '0 8px', border: '1px solid #333', borderRadius: 4,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: 18, cursor: 'copy', opacity: dragging ? 1 : 0.4,
          transition: 'all 0.2s ease', userSelect: 'none',
        }}
      >
        +
      </div>

      {/* Context menu */}
      {menu.visible && (
        <div
          onMouseLeave={closeMenu}
          style={{
            position: 'fixed', top: menu.y, left: menu.x, background: '#2a2a2a', color: '#e0e0e0',
            borderRadius: 4, boxShadow: '0 2px 10px rgba(0,0,0,0.5)', zIndex: 1000, cursor: 'pointer',
          }}
        >
          {['Rename Tab', 'Delete Tab', 'Close Pane'].map((item, idx) => (
            <div
              key={idx}
              onClick={item === 'Rename Tab' ? handleRename : item === 'Delete Tab' ? handleDelete : handleClosePane}
              style={{ padding: '6px 12px', transition: 'all 0.1s', whiteSpace: 'nowrap' }}
              onMouseEnter={e => e.currentTarget.style.backgroundColor = '#4a9eff'}
              onMouseLeave={e => e.currentTarget.style.backgroundColor = 'transparent'}
            >
              {item}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}