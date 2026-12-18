const { app, BrowserWindow, session } = require('electron');
const path = require('node:path');

// Enable full Metal / GPU acceleration on macOS for 60-120 FPS
app.commandLine.appendSwitch('enable-gpu-rasterization');
app.commandLine.appendSwitch('ignore-gpu-blocklist');

function createWindow() {
  const win = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 960,
    minHeight: 600,
    title: 'Counter-Strike 1.6 — de_dust2',
    backgroundColor: '#141812',
    titleBarStyle: 'hiddenInset',
    autoHideMenuBar: true,
    fullscreenable: true,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      backgroundThrottling: false
    }
  });

  // Automatically grant pointerLock so mouse aiming works seamlessly
  session.defaultSession.setPermissionRequestHandler((_webContents, permission, callback) => {
    if (permission === 'pointerLock' || permission === 'fullscreen') {
      callback(true);
    } else {
      callback(false);
    }
  });

  win.loadFile(path.join(__dirname, '..', 'dist', 'index.html'));
}

app.whenReady().then(() => {
  createWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
