// The same host API as the Android app (window.OrbitApp), so the page needs no Windows-specific code.
const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('OrbitApp', {
  openUrl: url => ipcRenderer.send('open-url', url),
  shareFile: (base64, name, mime) => ipcRenderer.invoke('save-file', { base64, name, mime, toDrive: true }),
  saveFile: (base64, name, mime) => ipcRenderer.invoke('save-file', { base64, name, mime, toDrive: false }),
  retry: () => ipcRenderer.send('retry'),
});
