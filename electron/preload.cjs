const { contextBridge, ipcRenderer } = require('electron')

contextBridge.exposeInMainWorld('yuanqiDesktop', {
  isDesktop: true,
  windowControl(action) {
    if (action === 'minimize' || action === 'maximize' || action === 'close') {
      ipcRenderer.send('window-control', action)
    }
  },
  persistence: {
    loadState() {
      return ipcRenderer.invoke('gala:load-state')
    },
    saveState(state, revision) {
      return ipcRenderer.invoke('gala:save-state', state, revision)
    },
    saveStateSync(state, revision) {
      return ipcRenderer.sendSync('gala:save-state-sync', state, revision)
    },
    pickMedia() {
      return ipcRenderer.invoke('gala:pick-media')
    },
  },
  audience: {
    getStatus() {
      return ipcRenderer.invoke('gala:audience-status')
    },
    ensure() {
      return ipcRenderer.invoke('gala:audience-ensure')
    },
    publish(payload) {
      ipcRenderer.send('gala:audience-publish', payload)
    },
    getState() {
      return ipcRenderer.invoke('gala:audience-get-state')
    },
    onState(callback) {
      const listener = (_event, payload) => callback(payload)
      ipcRenderer.on('gala:audience-state', listener)
      return () => ipcRenderer.removeListener('gala:audience-state', listener)
    },
    onStatus(callback) {
      const listener = (_event, status) => callback(status)
      ipcRenderer.on('gala:audience-status', listener)
      return () => ipcRenderer.removeListener('gala:audience-status', listener)
    },
  },
  netease: {
    open() {
      return ipcRenderer.invoke('gala:open-netease')
    },
  },
})
