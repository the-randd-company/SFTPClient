import React, { useState, useEffect, useRef } from 'react';
import PaneContainer from './components/PaneContainer';
import Notification from './components/Notification';

export default function App() {
  const [connections, setConnections] = useState([]);
  const [showAddConnectionForm, setShowAddConnectionForm] = useState(false);
  const [showConnectionPills, setShowConnectionPills] = useState(false);
  const connectionIdCounter = useRef(10000);

  // Load connections from persistent storage on app start
  useEffect(() => {
    const loadConnections = async () => {
      if (window.electronAPI) {
        try {
          const result = await window.electronAPI.loadConnections();
          if (result.success) {
            setConnections(result.connections);
            // Set the counter to avoid ID conflicts
            if (result.connections.length > 0) {
              const maxId = Math.max(...result.connections.map(c => parseInt(c.id) || 0));
              connectionIdCounter.current = maxId;
            }
          }
        } catch (error) {
          console.error('Failed to load connections:', error);
        }
      }
    };
    
    loadConnections();
  }, []);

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

  const addConnection = async (conn) => {
    try {
      if (window.electronAPI) {
        const result = await window.electronAPI.addConnection(conn);
        if (result.success) {
          setConnections(prev => [...prev, result.connection]);
          setShowConnectionPills(true); // Auto-show pills bar after creating connection
        } else {
          console.error('Failed to add connection:', result.message);
        }
      } else {
        // Fallback for development
        const uniqueId = ++connectionIdCounter.current;
        const connectionWithId = { ...conn, id: uniqueId };
        setConnections(prev => [...prev, connectionWithId]);
        setShowConnectionPills(true);
      }
    } catch (error) {
      console.error('Error adding connection:', error);
    }
  };

  const deleteConnection = async (id) => {
    try {
      if (window.electronAPI) {
        const result = await window.electronAPI.deleteConnection(id);
        if (result.success) {
          setConnections(prev => prev.filter(c => c.id !== id));
        } else {
          console.error('Failed to delete connection:', result.message);
        }
      } else {
        // Fallback for development
        setConnections(prev => prev.filter(c => c.id !== id));
      }
    } catch (error) {
      console.error('Error deleting connection:', error);
    }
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