import React, { useState, useEffect, useRef } from 'react';
import PaneContainer from './components/PaneContainer';
import Notification from './components/Notification';

export default function App() {
  const [connections, setConnections] = useState([]);
  const [showAddConnectionForm, setShowAddConnectionForm] = useState(false);
  const [showConnectionPills, setShowConnectionPills] = useState(false);
  const connectionIdCounter = useRef(10000);

  // Listen for menu events from Electron
  useEffect(() => {
    if (window.electronAPI) {
      const cleanupAddConnection = window.electronAPI.onAddConnectionMenu(() => {
        setShowAddConnectionForm(true);
      });
      
      const cleanupTogglePills = window.electronAPI.onToggleConnectionPills(() => {
        setShowConnectionPills(prev => !prev);
      });
      
      return () => {
        cleanupAddConnection();
        cleanupTogglePills();
      };
    }
  }, []);

  const addConnection = (conn) => {
    // Generate a unique ID using a counter to ensure no duplicates
    const uniqueId = ++connectionIdCounter.current;
    const connectionWithId = { ...conn, id: uniqueId };
    setConnections(prev => [...prev, connectionWithId]);
    setShowConnectionPills(true); // Auto-show pills bar after creating connection
  };

  const deleteConnection = (id) => {
    setConnections(prev => prev.filter(c => c.id !== id));
  };

  const openConnectionInTab = (conn) => {
    const event = new CustomEvent("open-connection-tab", { detail: conn });
    window.dispatchEvent(event);
  };

  return (
    <div style={{ height: "100vh", width: "100vw", overflow: "hidden" }}>
      <PaneContainer
        connections={connections}
        addConnection={addConnection}
        deleteConnection={deleteConnection}
        showAddConnectionForm={showAddConnectionForm}
        setShowAddConnectionForm={setShowAddConnectionForm}
        openConnectionInTab={openConnectionInTab}
        showConnectionPills={showConnectionPills}
        setShowConnectionPills={setShowConnectionPills}
      />
      <Notification />
    </div>
  );
}