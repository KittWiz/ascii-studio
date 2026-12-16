const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  isElectron: true,
  saveTextFile: (options) => ipcRenderer.invoke('save-text-file', options),
  saveBinaryFile: (options) => ipcRenderer.invoke('save-binary-file', options),
});
