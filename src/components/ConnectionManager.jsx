import React, { useState, useEffect } from 'react';

export default function ConnectionManager({ connections, onAddConnection, onDeleteConnection, onOpenConnection, showForm, setShowForm }) {
  const [name, setName] = useState("");
  const [host, setHost] = useState("");
  const [port, setPort] = useState(22);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");

  // Reset form when it's shown
  useEffect(() => {
    if (showForm) {
      setName("");
      setHost("");
      setPort(22);
      setUsername("");
      setPassword("");
    }
  }, [showForm]);

  const handleAdd = () => {
    if (!name || !host || !username) return;

    const newConnection = {
      id: Date.now(),
      name,
      host,
      port,
      username,
      password
    };

    onAddConnection(newConnection);
    setShowForm(false);
  };

  const handleCancel = () => {
    setShowForm(false);
    setName("");
    setHost("");
    setPort(22);
    setUsername("");
    setPassword("");
  };

  return (
    <div style={{ borderBottom: "1px solid #2a2a2a", background: "#1a1a1a" }}>
      {/* Connection Pills Bar - Only show when there are connections */}
      {connections.length > 0 && (
        <div style={{ display: "flex", padding: "8px 12px", alignItems: "center", gap: "12px", overflowX: "auto", borderBottom: "1px solid #2a2a2a" }}>
          {connections.map(conn => (
            <div
              key={conn.id}
              style={{ 
                display: "flex", 
                alignItems: "center", 
                gap: "8px", 
                background: "#252525", 
                padding: "6px 12px", 
                border: "1px solid #3a3a3a", 
                fontSize: "13px", 
                color: "#e0e0e0", 
                whiteSpace: "nowrap",
                borderRadius: "4px"
              }}
            >
              <span style={{ fontWeight: "500" }}>{conn.name}</span>
              <span style={{ color: "#888", fontSize: "12px" }}>({conn.host})</span>
              <button
                onClick={() => onOpenConnection(conn)}
                style={{ 
                  background: "transparent", 
                  border: "1px solid #3a3a3a", 
                  color: "#4a9eff", 
                  padding: "2px 8px", 
                  cursor: "pointer", 
                  fontSize: "11px", 
                  marginLeft: "4px",
                  borderRadius: "3px"
                }}
                onMouseEnter={e => e.target.style.background = "#2a2a2a"}
                onMouseLeave={e => e.target.style.background = "transparent"}
              >Open</button>
              <button
                onClick={() => onDeleteConnection(conn.id)}
                style={{ 
                  background: "transparent", 
                  border: "1px solid #3a3a3a", 
                  color: "#ff4a4a", 
                  padding: "2px 8px", 
                  cursor: "pointer", 
                  fontSize: "11px",
                  borderRadius: "3px"
                }}
                onMouseEnter={e => e.target.style.background = "#2a2a2a"}
                onMouseLeave={e => e.target.style.background = "transparent"}
              >✕</button>
            </div>
          ))}
        </div>
      )}

      {/* Add Connection Form */}
      {showForm && (
        <div style={{ padding: "16px", background: "#1f1f1f", borderBottom: "1px solid #2a2a2a" }}>
          <div style={{ marginBottom: "12px", fontSize: "14px", color: "#e0e0e0", fontWeight: "500" }}>
            New Connection
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: "12px" }}>
            <input 
              placeholder="Name" 
              value={name} 
              onChange={e => setName(e.target.value)} 
              style={{ 
                background: "#2a2a2a", 
                border: "1px solid #3a3a3a", 
                color: "#e0e0e0", 
                padding: "8px 12px", 
                fontSize: "13px", 
                outline: "none",
                borderRadius: "4px"
              }} 
              onFocus={e => e.target.style.borderColor = "#4a9eff"} 
              onBlur={e => e.target.style.borderColor = "#3a3a3a"} 
            />
            <input 
              placeholder="Host" 
              value={host} 
              onChange={e => setHost(e.target.value)} 
              style={{ 
                background: "#2a2a2a", 
                border: "1px solid #3a3a3a", 
                color: "#e0e0e0", 
                padding: "8px 12px", 
                fontSize: "13px", 
                outline: "none",
                borderRadius: "4px"
              }} 
              onFocus={e => e.target.style.borderColor = "#4a9eff"} 
              onBlur={e => e.target.style.borderColor = "#3a3a3a"} 
            />
            <input 
              placeholder="Port" 
              type="number" 
              value={port} 
              onChange={e => setPort(Number(e.target.value))} 
              style={{ 
                background: "#2a2a2a", 
                border: "1px solid #3a3a3a", 
                color: "#e0e0e0", 
                padding: "8px 12px", 
                fontSize: "13px", 
                outline: "none", 
                width: "100px",
                borderRadius: "4px"
              }} 
              onFocus={e => e.target.style.borderColor = "#4a9eff"} 
              onBlur={e => e.target.style.borderColor = "#3a3a3a"} 
            />
            <input 
              placeholder="Username" 
              value={username} 
              onChange={e => setUsername(e.target.value)} 
              style={{ 
                background: "#2a2a2a", 
                border: "1px solid #3a3a3a", 
                color: "#e0e0e0", 
                padding: "8px 12px", 
                fontSize: "13px", 
                outline: "none",
                borderRadius: "4px"
              }} 
              onFocus={e => e.target.style.borderColor = "#4a9eff"} 
              onBlur={e => e.target.style.borderColor = "#3a3a3a"} 
            />
            <input 
              placeholder="Password" 
              type="password" 
              value={password} 
              onChange={e => setPassword(e.target.value)} 
              onKeyDown={e => e.key === 'Enter' && handleAdd()} 
              style={{ 
                background: "#2a2a2a", 
                border: "1px solid #3a3a3a", 
                color: "#e0e0e0", 
                padding: "8px 12px", 
                fontSize: "13px", 
                outline: "none",
                borderRadius: "4px"
              }} 
              onFocus={e => e.target.style.borderColor = "#4a9eff"} 
              onBlur={e => e.target.style.borderColor = "#3a3a3a"} 
            />
          </div>
          <div style={{ display: "flex", gap: "8px", marginTop: "12px" }}>
            <button 
              onClick={handleAdd} 
              style={{ 
                background: "#4a9eff", 
                border: "1px solid #4a9eff", 
                color: "#fff", 
                padding: "8px 16px", 
                cursor: "pointer", 
                fontSize: "13px", 
                fontWeight: "500",
                borderRadius: "4px"
              }} 
              onMouseEnter={e => e.target.style.background = "#3a8eef"} 
              onMouseLeave={e => e.target.style.background = "#4a9eff"}
            >
              Save Connection
            </button>
            <button 
              onClick={handleCancel} 
              style={{ 
                background: "transparent", 
                border: "1px solid #3a3a3a", 
                color: "#e0e0e0", 
                padding: "8px 16px", 
                cursor: "pointer", 
                fontSize: "13px",
                borderRadius: "4px"
              }} 
              onMouseEnter={e => e.target.style.background = "#2a2a2a"} 
              onMouseLeave={e => e.target.style.background = "transparent"}
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
}