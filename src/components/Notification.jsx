import React, { useState, useEffect, useRef } from 'react';

export default function Notification() {
  const [notifications, setNotifications] = useState([]);
  const notificationIdCounter = useRef(20000);
  const timeoutsRef = useRef(new Map());

  useEffect(() => {
    const handleNotification = (e) => {
      const { message, type } = e.detail;
      const id = ++notificationIdCounter.current;
      setNotifications(prev => [...prev, { id, message, type }]);
      
      // Auto remove after 4 seconds
      const timeoutId = setTimeout(() => {
        setNotifications(prev => prev.filter(n => n.id !== id));
        timeoutsRef.current.delete(id);
      }, 4000);
      
      timeoutsRef.current.set(id, timeoutId);
    };

    window.addEventListener("show-notification", handleNotification);
    return () => {
      window.removeEventListener("show-notification", handleNotification);
      // Clean up any pending timeouts
      timeoutsRef.current.forEach(timeoutId => clearTimeout(timeoutId));
      timeoutsRef.current.clear();
    };
  }, []);

  return (
    <div style={{ 
      position: "fixed", 
      bottom: "20px", 
      right: "20px", 
      zIndex: 9999,
      display: "flex",
      flexDirection: "column",
      gap: "10px"
    }}>
      {notifications.map(n => (
        <div
          key={n.id}
          style={{
            background: n.type === "success" ? "#2d4a2d" : n.type === "error" ? "#4a2d2d" : "#2d3a4a",
            border: `1px solid ${n.type === "success" ? "#4a9e4a" : n.type === "error" ? "#ff4a4a" : "#4a9eff"}`,
            color: "#e0e0e0",
            padding: "12px 16px",
            borderRadius: "6px",
            fontSize: "13px",
            minWidth: "250px",
            maxWidth: "400px",
            boxShadow: "0 4px 12px rgba(0,0,0,0.4)",
            animation: "slideIn 0.3s ease-out"
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            <span style={{ fontSize: "16px" }}>
              {n.type === "success" ? "✓" : n.type === "error" ? "✕" : "ℹ"}
            </span>
            <span>{n.message}</span>
          </div>
        </div>
      ))}
      <style>{`
        @keyframes slideIn {
          from {
            transform: translateX(100%);
            opacity: 0;
          }
          to {
            transform: translateX(0);
            opacity: 1;
          }
        }
      `}</style>
    </div>
  );
}

// Helper function to show notifications from anywhere
export function showNotification(message, type = "info") {
  const event = new CustomEvent("show-notification", { 
    detail: { message, type } 
  });
  window.dispatchEvent(event);
}