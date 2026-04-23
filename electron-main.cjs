const { app, BrowserWindow } = require('electron');
const path = require('path');
const { fork } = require('child_process');
const fs = require('fs');

let mainWindow;
let serverProcess;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 1024,
    minHeight: 768,
    webPreferences: {
      nodeIntegration: true,
      contextIsolation: false
    },
    autoHideMenuBar: true,
    title: "Unified Desktop Productivity Suite"
  });

  const isDev = process.env.NODE_ENV === 'development';
  
  // Handle file passed via process.argv (Windows)
  let filePathToOpen = null;
  const args = process.argv;
  if (args.length >= (isDev ? 3 : 2)) {
    const potentialPath = args[isDev ? 2 : 1];
    if (potentialPath && fs.existsSync(potentialPath) && fs.lstatSync(potentialPath).isFile()) {
       filePathToOpen = potentialPath;
    }
  }

  if (isDev) {
    mainWindow.loadURL('http://localhost:5173' + (filePathToOpen ? `?open=${encodeURIComponent(filePathToOpen)}` : ''));
  } else {
    mainWindow.loadFile(path.join(__dirname, 'dist', 'index.html'), {
      query: filePathToOpen ? { open: filePathToOpen } : {}
    });
  }

  // devtools off by default now
  // mainWindow.webContents.openDevTools();

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

function startBackendServer() {
  const serverPath = path.join(__dirname, 'server.js');
  const docsDir = path.join(app.getPath('userData'), 'documents');
  
  if (!fs.existsSync(docsDir)) {
    fs.mkdirSync(docsDir, { recursive: true });
  }

  // Fork the Express backend
  serverProcess = fork(serverPath, [], { 
    stdio: 'inherit',
    env: { ...process.env, DOCS_DIR: docsDir }
  });
  
  serverProcess.on('error', (err) => {
    console.error('Failed to start backend process:', err);
  });
}

app.whenReady().then(() => {
  // In dev mode, the backend is already running via "npm run dev:backend"
  const isDev = process.env.NODE_ENV === 'development';
  if (!isDev) {
    startBackendServer();
  }
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

// Ensure backend exits cleanly when Electron stops
app.on('will-quit', () => {
  if (serverProcess) {
    serverProcess.kill();
  }
});
