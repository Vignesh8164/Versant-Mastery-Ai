// Minimal, locked-down preload. contextIsolation is on and nodeIntegration off;
// the web app needs no privileged bridge, so we expose only a version marker.
const { contextBridge } = require("electron");

contextBridge.exposeInMainWorld("versantDesktop", {
  isDesktop: true,
  platform: process.platform,
});
