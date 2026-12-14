// Orbit Maps for Windows: an Electron window around the live site (GitHub Pages), like the Android app.
// Updates to the site reach the EXE without a new build. window.OrbitApp (preload.js) gives the page
// the same small host API as Android: open links outside, save files (defaulting to Google Drive for desktop).
const { app, BrowserWindow, ipcMain, dialog, nativeTheme, shell } = require('electron');
const path = require('path');
const fs = require('fs');

const SITE = 'https://connorstickler.github.io/Orbit-Maps/';
const ours = url => url.startsWith(SITE) || url.startsWith('https://connorstickler.github.io/Orbit-Maps');

const settingsFile = () => path.join(app.getPath('userData'), 'settings.json');
const readSettings = () => { try { return JSON.parse(fs.readFileSync(settingsFile(), 'utf8')); } catch { return {}; } };
const writeSettings = s => { try { fs.writeFileSync(settingsFile(), JSON.stringify(s)); } catch {} };

// Google Drive for desktop mounts a drive letter with "My Drive" (or "Mon Drive") inside.
function driveFolder() {
  const names = ['My Drive', 'Mon Drive', 'Mon disque'];
  for (const L of 'GHIJKLMNOPQRSTUVWXYZDEF') for (const n of names) {
    const p = `${L}:\\${n}`;
    try { if (fs.statSync(p).isDirectory()) return p; } catch {}
  }
  const legacy = path.join(app.getPath('home'), 'Google Drive');
  try { if (fs.statSync(legacy).isDirectory()) return legacy; } catch {}
  return null;
}

function createWindow() {
  const s = readSettings();
  const win = new BrowserWindow({
    width: s.w || 1280, height: s.h || 820, minWidth: 380, minHeight: 560,
    title: 'Orbit Maps',
    backgroundColor: nativeTheme.shouldUseDarkColors ? '#0e1220' : '#f5f6fa',
    autoHideMenuBar: true,
    icon: path.join(__dirname, 'build', 'icon.png'),
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, sandbox: true },
  });
  if (s.max) win.maximize();
  win.on('close', () => { const b = win.getNormalBounds(); writeSettings({ ...readSettings(), w: b.width, h: b.height, max: win.isMaximized() }); });
  win.webContents.setWindowOpenHandler(({ url }) => { if (/^https?:\/\//.test(url)) shell.openExternal(url); return { action: 'deny' }; });
  win.webContents.on('will-navigate', (e, url) => { if (!ours(url) && !url.startsWith('file:')) { e.preventDefault(); if (/^https?:\/\//.test(url)) shell.openExternal(url); } });
  win.webContents.on('did-fail-load', (e, code, desc, url, isMain) => { if (isMain && code !== -3) win.loadFile(path.join(__dirname, 'offline.html')); });
  win.loadURL(SITE);
}

app.whenReady().then(() => {
  ipcMain.on('open-url', (e, url) => { if (/^https?:\/\//.test(String(url))) shell.openExternal(String(url)); });
  ipcMain.on('retry', e => BrowserWindow.fromWebContents(e.sender).loadURL(SITE));
  // shareFile = save, starting in Google Drive for desktop when it is installed; saveFile = save, starting in Downloads.
  ipcMain.handle('save-file', async (e, { base64, name, mime, toDrive }) => {
    const s = readSettings();
    const drive = toDrive ? driveFolder() : null;
    const dir = (toDrive && (s.driveDir || drive)) || s.lastDir || app.getPath('downloads');
    const ext = path.extname(name).slice(1).toLowerCase() || 'bin';
    const r = await dialog.showSaveDialog(BrowserWindow.fromWebContents(e.sender), {
      title: toDrive ? (drive ? 'Save to Google Drive' : 'Save (Google Drive for desktop not found)') : 'Save',
      defaultPath: path.join(dir, name),
      filters: [{ name: ext.toUpperCase(), extensions: [ext] }],
    });
    if (r.canceled || !r.filePath) return false;
    await fs.promises.writeFile(r.filePath, Buffer.from(String(base64), 'base64'));
    const d = path.dirname(r.filePath);
    if (toDrive && drive && d.startsWith(drive)) s.driveDir = d; else s.lastDir = d;
    writeSettings(s);
    return true;
  });
  createWindow();
  app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
});

app.on('window-all-closed', () => app.quit());
