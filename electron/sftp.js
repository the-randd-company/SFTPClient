import SftpClient from 'ssh2-sftp-client';

export async function listFiles(config, remotePath) {
  const client = new SftpClient();
  try {
    await client.connect(config);
    const files = await client.list(remotePath);
    return files;
  } catch (err) {
    console.error('SFTP error:', err);
    throw err;
  } finally {
    client.end();
  }
}

export async function downloadFile(config, remotePath, localPath) {
  const client = new SftpClient();
  try {
    await client.connect(config);
    await client.fastGet(remotePath, localPath);
  } finally {
    client.end();
  }
}

export async function uploadFile(config, localPath, remotePath) {
  const client = new SftpClient();
  try {
    await client.connect(config);
    await client.fastPut(localPath, remotePath);
  } finally {
    client.end();
  }
}
