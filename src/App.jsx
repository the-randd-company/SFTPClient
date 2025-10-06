import React, { useState, useEffect } from 'react';
import PaneContainer from './components/PaneContainer';
import Notification from './components/Notification';

export default function App() {
  const [connections, setConnections] = useState([]);
  const [showAddConnectionForm, setShowAddConnectionForm] = useState(false);

  // Listen for menu events from Electron
  useEffect(() => {
    if (window.electronAPI) {
      const cleanup = window.electronAPI.onAddConnectionMenu(() => {
        setShowAddConnectionForm(true);
      });
      return cleanup;
    }
  }, []);

  const addConnection = (conn) => {
    setConnections(prev => [...prev, conn]);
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
      />
      <Notification />
    </div>
  );
}