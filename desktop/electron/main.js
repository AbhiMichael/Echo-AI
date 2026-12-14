const { app, BrowserWindow, ipcMain, globalShortcut } = require('electron');
const path = require('path');

// Disable all background throttling so microphone & WebSockets run 24/7 even when minimized
app.commandLine.appendSwitch('disable-renderer-backgrounding');
app.commandLine.appendSwitch('disable-background-timer-throttling');
app.commandLine.appendSwitch('disable-backgrounding-occluded-windows');
app.commandLine.appendSwitch('enable-speech-dispatcher');
app.commandLine.appendSwitch('ignore-certificate-errors');
app.commandLine.appendSwitch('use-fake-ui-for-media-stream'); // Auto-grant mic permission
app.commandLine.appendSwitch('enable-features', 'WebSpeechAPI,SpeechSynthesis');

let mainWindow;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 840,
    minWidth: 900,
    minHeight: 600,
    titleBarStyle: 'hiddenInset',
    backgroundColor: '#030712',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      nodeIntegration: false,
      contextIsolation: true,
      webSecurity: false,
      backgroundThrottling: false // Keep active when minimized!
    },
  });

  const startUrl = process.env.VITE_DEV_SERVER_URL || `http://localhost:5173`;

  if (process.env.NODE_ENV === 'development' || !app.isPackaged) {
    mainWindow.loadURL(startUrl);
  } else {
    mainWindow.loadFile(path.join(__dirname, '../dist/index.html'));
  }

  // Register Global Shortcut (Alt + E) to wake ECHO instantly
  try {
    globalShortcut.register('Alt+E', () => {
      wakeWindow();
    });
  } catch (e) {}
}

function wakeWindow() {
  if (mainWindow) {
    if (mainWindow.isMinimized()) {
      mainWindow.restore();
    }
    mainWindow.show();
    mainWindow.setAlwaysOnTop(true);
    mainWindow.focus();
    setTimeout(() => {
      if (mainWindow) mainWindow.setAlwaysOnTop(false);
    }, 600);
  }
}

// IPC listener when wake word "Echo" is called in background
ipcMain.on('wake-word-detected', () => {
  wakeWindow();
});

app.whenReady().then(() => {
  createWindow();

  app.on('activate', function () {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('will-quit', () => {
  globalShortcut.unregisterAll();
});

app.on('window-all-closed', function () {
  if (process.platform !== 'darwin') app.quit();
});
