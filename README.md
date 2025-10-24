# SFTP Manager (Pre-Beta)

A modern, Electron-based SFTP client built with React. This application allows users to manage multiple SFTP connections, add/remove connections, and open them in dynamic tabs. It supports persistent storage of connections and integrates with Electron's menu events for a desktop-native experience :)

---

## Features

- Add and remove SFTP connections
- Persistent connection storage (via Electron IPC API)
- Dynamic tab-based UI for managing sessions
- Electron integration with menu-triggered events
- Fallback logic for development environments without Electron
- Clean React architecture using functional components and hooks

---

## Tech Stack

- **Frontend**: React, JavaScript (ES6+)
- **Backend/Platform**: Electron
- **State Management**: React Hooks (`useState`, `useEffect`, `useRef`)
- **Custom Communication**: Electron IPC (via `window.electronAPI`)

---

## Screenshots (Soon?)

> _(Add screenshots here showing UI, connection pills, add form, etc.)_

---

##  Setup & Installation (Soon?)

### 1. Clone the repository (Soon? 😓)

```bash
git clone https://github.com/the-randd-company/sftp_beta.git
cd sftp_beta
