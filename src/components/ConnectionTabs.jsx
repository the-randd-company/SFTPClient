import React from 'react';

export default function ConnectionTabs({ tabs, activeTabId, onSwitch, onMove }) {
  const handleDragStart = (e, tabId) => e.dataTransfer.setData("tabId", tabId);
  const handleDrop = e => { onMove(Number(e.dataTransfer.getData("tabId"))); e.preventDefault(); };
  const handleDragOver = e => e.preventDefault();

  return (
    <div style={{ display: "flex", borderBottom: "1px solid #2a2a2a", background: "#1a1a1a" }} onDrop={handleDrop} onDragOver={handleDragOver}>
      {tabs.map(tab => (
        <div
          key={tab.id}
          draggable
          onDragStart={e => handleDragStart(e, tab.id)}
          onClick={() => onSwitch(tab.id)}
          style={{
            padding: "8px 16px",
            cursor: "pointer",
            backgroundColor: tab.id === activeTabId ? "#2a2a2a" : "#1a1a1a",
            borderRight: "1px solid #2a2a2a",
            whiteSpace: "nowrap",
            overflow: "hidden",
            textOverflow: "ellipsis",
            fontSize: "13px",
            color: tab.id === activeTabId ? "#e0e0e0" : "#888",
            fontWeight: tab.id === activeTabId ? "500" : "400",
            transition: "all 0.2s"
          }}
          onMouseEnter={e => { if (tab.id !== activeTabId) e.target.style.backgroundColor = "#232323"; }}
          onMouseLeave={e => { if (tab.id !== activeTabId) e.target.style.backgroundColor = "#1a1a1a"; }}
        >
          {tab.name}
        </div>
      ))}
    </div>
  );
}
