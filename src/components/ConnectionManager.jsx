import React, { useState, useEffect } from 'react';

export default function ConnectionManager({ connections, onAddConnection, onDeleteConnection, onOpenConnection, showForm, setShowForm, showPills, setShowPills }) {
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
    if (!name || !host) return;
  
    let finalUsername = username; // react doesn't allow for destructuring var and directly reassigning
    let finalHost = host;
  
    if (!finalUsername) {
      if (host.includes('@')) {
        [finalUsername, finalHost] = host.split('@');
      } else {
        return;
      }
    }
  
    const newConnection = {
      name,
      host: finalHost,
      port,
      username: finalUsername,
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
      {/* Connection Pills Bar - Only show when there are connections and showPills is true */}
      {connections.length > 0 && showPills && (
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
          <button
            onClick={() => setShowPills(false)}
            style={{ 
              background: "transparent", 
              border: "1px solid #3a3a3a", 
              color: "#888", 
              padding: "6px 12px", 
              cursor: "pointer", 
              fontSize: "12px",
              borderRadius: "4px",
              marginLeft: "8px",
              whiteSpace: "nowrap"
            }}
            onMouseEnter={e => {
              e.target.style.background = "#2a2a2a";
              e.target.style.color = "#fff";
            }}
            onMouseLeave={e => {
              e.target.style.background = "transparent";
              e.target.style.color = "#888";
            }}
          >
            Hide
          </button>
        </div>
      )}

      {/* Add Connection Form */}
      {showForm && (
        <div style={{ 
          padding: "12px 16px", 
          background: "#1f1f1f", 
          borderBottom: "1px solid #2a2a2a"
        }}>
          <div style={{ 
            display: "grid", 
            gridTemplateColumns: "1fr 1fr 1fr 1fr auto auto", 
            gap: "8px",
            alignItems: "center"
          }}>
            <input 
              placeholder="Name" 
              value={name} 
              onChange={e => setName(e.target.value)} 
              style={{ 
                background: "#252525", 
                border: "1px solid #333", 
                color: "#fff", 
                padding: "8px 10px", 
                fontSize: "13px", 
                outline: "none",
                borderRadius: "4px",
                transition: "border-color 0.2s ease"
              }} 
              onFocus={e => e.target.style.borderColor = "#4a9eff"} 
              onBlur={e => e.target.style.borderColor = "#333"} 
            />
            <input 
              placeholder="Host" 
              value={host} 
              onChange={e => setHost(e.target.value)} 
              style={{ 
                background: "#252525", 
                border: "1px solid #333", 
                color: "#fff", 
                padding: "8px 10px", 
                fontSize: "13px", 
                outline: "none",
                borderRadius: "4px",
                transition: "border-color 0.2s ease"
              }} 
              onFocus={e => e.target.style.borderColor = "#4a9eff"} 
              onBlur={e => e.target.style.borderColor = "#333"} 
            />
            <input 
              placeholder="Username" 
              value={username} 
              onChange={e => setUsername(e.target.value)} 
              style={{ 
                background: "#252525", 
                border: "1px solid #333", 
                color: "#fff", 
                padding: "8px 10px", 
                fontSize: "13px", 
                outline: "none",
                borderRadius: "4px",
                transition: "border-color 0.2s ease"
              }} 
              onFocus={e => e.target.style.borderColor = "#4a9eff"} 
              onBlur={e => e.target.style.borderColor = "#333"} 
            />
            <input 
              placeholder="Password" 
              type="password" 
              value={password} 
              onChange={e => setPassword(e.target.value)} 
              onKeyDown={e => e.key === 'Enter' && handleAdd()} 
              style={{ 
                background: "#252525", 
                border: "1px solid #333", 
                color: "#fff", 
                padding: "8px 10px", 
                fontSize: "13px", 
                outline: "none",
                borderRadius: "4px",
                transition: "border-color 0.2s ease"
              }} 
              onFocus={e => e.target.style.borderColor = "#4a9eff"} 
              onBlur={e => e.target.style.borderColor = "#333"} 
            />
            <button 
              onClick={handleCancel} 
              style={{ 
                background: "transparent", 
                border: "1px solid #444", 
                color: "#999", 
                padding: "8px 12px", 
                cursor: "pointer", 
                fontSize: "12px",
                borderRadius: "4px",
                transition: "all 0.2s ease",
                whiteSpace: "nowrap"
              }} 
              onMouseEnter={e => {
                e.target.style.background = "#2a2a2a";
                e.target.style.color = "#fff";
              }} 
              onMouseLeave={e => {
                e.target.style.background = "transparent";
                e.target.style.color = "#999";
              }}
            >
              Cancel
            </button>
            <button 
              onClick={handleAdd} 
              style={{ 
                background: "#4a9eff", 
                border: "none", 
                color: "#fff", 
                padding: "8px 16px", 
                cursor: "pointer", 
                fontSize: "12px", 
                fontWeight: "500",
                borderRadius: "4px",
                transition: "all 0.2s ease",
                whiteSpace: "nowrap"
              }} 
              onMouseEnter={e => {
                e.target.style.background = "#3a8eef";
                e.target.style.transform = "translateY(-1px)";
              }} 
              onMouseLeave={e => {
                e.target.style.background = "#4a9eff";
                e.target.style.transform = "translateY(0)";
              }}
            >
              Save
            </button>
          </div>
        </div>
      )}
    </div>
  );
}