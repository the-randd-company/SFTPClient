import React, { useState } from 'react';

export default function SftpClient() {
  const [files, setFiles] = useState([]);
  const [remotePath, setRemotePath] = useState('/');

  const config = {
    host: 'example.com',
    port: 22,
    username: 'user',
    password: 'password' // or use privateKey
  };

  const fetchFiles = async () => {
    try {
      const fileList = await window.sftp.listFiles(config, remotePath);
      setFiles(fileList);
    } catch (err) {
      console.error(err);
      alert('Failed to fetch files');
    }
  };

  return (
    <div style={{ padding: 20 }}>
      <h2>SFTP Client</h2>
      <input value={remotePath} onChange={e => setRemotePath(e.target.value)} />
      <button onClick={fetchFiles}>List Files</button>
      <ul>
        {files.map(f => <li key={f.name}>{f.name} ({f.type})</li>)}
      </ul>
    </div>
  );
}
