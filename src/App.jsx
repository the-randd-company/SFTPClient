import React, { useState, useEffect } from 'react';
import PaneContainer from './components/PaneContainer';
import Notification from './components/Notification';

export default function App() {
  const [connections, setConnections] = useState([]);
  const [showAddConnectionForm, setShowAddConnectionForm] = useState(false);
  const [showConnectionPills, setShowConnectionPills] = useState(false);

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
    setConnections(prev => [...prev, conn]);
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