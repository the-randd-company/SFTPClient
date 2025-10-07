import React, { useState } from 'react';

export default function ConnectionTabs({ paneId, tabs, activeTabId, onSwitch, onMove }) {
  const [isDraggingOver, setIsDraggingOver] = useState(false);
  const [dragging, setDragging] = useState(false);

  const handleDragStart = (e, tabId) => {
    setDragging(true);
    const payload = JSON.stringify({ tabId, fromPaneId: paneId });
    e.dataTransfer.setData('application/tab', payload);
    e.dataTransfer.setData('text/plain', `${tabId},${paneId}`);
  };

  const handleDragEnd = () => setDragging(false);

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDraggingOver(false);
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
        const [tabId, fromPaneId] = parts.map(Number);
        if (!isNaN(tabId) && !isNaN(fromPaneId)) onMove(tabId, paneId);
      }
    }
  };

  const handleDragOver = (e) => e.preventDefault();

  const handleDropNewPane = (e) => {
    e.preventDefault();
    setIsDraggingOver(false);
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
        const [tabId, fromPaneId] = parts.map(Number);
        if (!isNaN(tabId) && !isNaN(fromPaneId)) onMove(tabId, null);
      }
    }
  };

  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        borderBottom: '1px solid #2a2a2a',
        background: '#1a1a1a',
        position: 'relative',
      }}
      onDrop={handleDrop}
      onDragOver={handleDragOver}
      onDragEnter={() => setIsDraggingOver(true)}
      onDragLeave={() => setIsDraggingOver(false)}
    >
      {tabs.map((tab) => (
        <div
          key={tab.id}
          draggable
          onDragStart={(e) => handleDragStart(e, tab.id)}
          onDragEnd={handleDragEnd}
          onClick={() => onSwitch(tab.id)}
          style={{
            padding: '8px 16px',
            cursor: 'pointer',
            backgroundColor: tab.id === activeTabId ? '#2a2a2a' : '#1a1a1a',
            borderRight: '1px solid #2a2a2a',
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            fontSize: '13px',
            color: tab.id === activeTabId ? '#e0e0e0' : '#888',
            fontWeight: tab.id === activeTabId ? '500' : '400',
            transition: 'all 0.2s',
          }}
          onMouseEnter={(e) => {
            if (tab.id !== activeTabId) e.target.style.backgroundColor = '#232323';
          }}
          onMouseLeave={(e) => {
            if (tab.id !== activeTabId) e.target.style.backgroundColor = '#1a1a1a';
          }}
        >
          {tab.name}
        </div>
      ))}

      {/* + Square (always visible, highlights on drag) */}
      <div
        onDragOver={(e) => e.preventDefault()}
        onDrop={handleDropNewPane}
        style={{
          width: 28,
          height: 28,
          margin: '0 8px',
          border: isDraggingOver ? '2px solid #4a9eff' : '1px solid #333',
          borderRadius: 4,
          color: isDraggingOver ? '#4a9eff' : '#555',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: 18,
          cursor: 'copy',
          opacity: dragging ? 1 : 0.4,
          transition: 'all 0.2s ease',
          userSelect: 'none',
        }}
      >
        +
      </div>
    </div>
  );
}
