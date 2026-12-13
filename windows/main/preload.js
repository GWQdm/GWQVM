'use strict';
const { contextBridge, ipcRenderer, webUtils } = require('electron');

const api = {
  // 运行平台（win32 / linux / darwin），渲染层据此切换加速器与安装说明文案
  platform: process.platform,
  // system
  sysInfo: () => ipcRenderer.invoke('sys:info'),
  // qemu
  qemuDetect: () => ipcRenderer.invoke('qemu:detect'),
  qemuBrowse: () => ipcRenderer.invoke('qemu:browse'),
  qemuScan: () => ipcRenderer.invoke('qemu:scan'),
  qemuScanCancel: () => ipcRenderer.send('qemu:scan-cancel'),
  qemuLaunch: (p) => ipcRenderer.invoke('qemu:launch', p),
  swtpmDetect: () => ipcRenderer.invoke('swtpm:detect'),
  swtpmDownload: () => ipcRenderer.invoke('swtpm:download'),
  swtpmDeploy: (p) => ipcRenderer.invoke('swtpm:deploy', p),
  downloadList: () => ipcRenderer.invoke('download:list'),
  downloadStart: (opts) => ipcRenderer.invoke('download:start', opts),
  downloadPause: (id) => ipcRenderer.invoke('download:pause', id),
  downloadResume: (id) => ipcRenderer.invoke('download:resume', id),
  downloadCancel: (id) => ipcRenderer.invoke('download:cancel', id),
  downloadClear: () => ipcRenderer.invoke('download:clear'),
  openExternal: (url) => ipcRenderer.invoke('app:openExternal', url),
  getLicense: () => ipcRenderer.invoke('app:license'),
  // store (VM library + settings)
  listVms: () => ipcRenderer.invoke('store:list'),
  getVm: (id) => ipcRenderer.invoke('store:get', id),
  saveVm: (vm) => ipcRenderer.invoke('store:save', vm),
  deleteVm: (id) => ipcRenderer.invoke('store:delete', id),
  duplicateVm: (id) => ipcRenderer.invoke('store:duplicate', id),
  getSettings: () => ipcRenderer.invoke('settings:get'),
  setSettings: (s) => ipcRenderer.invoke('settings:set', s),
  isFirstRun: () => ipcRenderer.invoke('settings:isFirstRun'),
  markConfigured: () => ipcRenderer.invoke('settings:markConfigured'),
  // vm lifecycle
  vmStart: (id) => ipcRenderer.invoke('vm:start', id),
  vmStop: (id) => ipcRenderer.invoke('vm:stop', id),
  vmKillLocks: (id) => ipcRenderer.invoke('vm:killLocks', id),
  vmReset: (id) => ipcRenderer.invoke('vm:reset', id),
  vmKill: (id) => ipcRenderer.invoke('vm:kill', id),
  vmForceRestart: (id) => ipcRenderer.invoke('vm:forceRestart', id),
  vmBootBios: (id) => ipcRenderer.invoke('vm:bootBios', id),
  vmPause: (id) => ipcRenderer.invoke('vm:pause', id),
  vmResume: (id) => ipcRenderer.invoke('vm:resume', id),
  vmSnapshot: (id, payload) => ipcRenderer.invoke('vm:snapshot', id, payload),
  vmStatus: (id) => ipcRenderer.invoke('vm:status', id),
  vmStats: (id) => ipcRenderer.invoke('vm:stats', id),
  sysPorts: () => ipcRenderer.invoke('sys:ports'),
  appScreenshot: (file) => ipcRenderer.invoke('app:screenshot', file),
  vmSendKeys: (id, keys) => ipcRenderer.invoke('vm:sendKeys', id, keys),
  vmBootDevice: (id, dev) => ipcRenderer.invoke('vm:bootDevice', id, dev),
  vmSnapshots: (id, action, name) => ipcRenderer.invoke('vm:snapshots', id, action, name),
  vmClone: (id) => ipcRenderer.invoke('vm:clone', id),
  vmExport: (id) => ipcRenderer.invoke('vm:export', id),
  isoScan: () => ipcRenderer.invoke('iso:scan'),
  vmOpenLog: (id) => ipcRenderer.invoke('vm:openLog', id),
  listRunning: () => ipcRenderer.invoke('vm:listRunning'),
  // vnc
  vncConnect: (id) => ipcRenderer.invoke('vnc:connect', id),
  vncDisconnect: (id) => ipcRenderer.invoke('vnc:disconnect', id),
  vncRefresh: (id) => ipcRenderer.send('vnc:refresh', id),
  vncPointer: (id, ev) => ipcRenderer.send('vnc:pointer', id, ev),
  vncKey: (id, ev) => ipcRenderer.send('vnc:key', id, ev),
  captureSet: (p) => ipcRenderer.send('capture:set', p),
  getPathForFile: (file) => webUtils.getPathForFile(file),
  vmUpload: (vmId, paths) => ipcRenderer.invoke('vm:upload', vmId, paths),
  // window controls
  winMinimize: () => ipcRenderer.invoke('win:minimize'),
  createOpen: () => ipcRenderer.invoke('create:open'),
  createFinish: (vm) => ipcRenderer.invoke('create:finish', vm),
  createCancel: () => ipcRenderer.send('create:cancel'),
  createMinimize: () => ipcRenderer.send('create:minimize'),
  createProbe: () => ipcRenderer.invoke('create:probe'),
  openSource: () => ipcRenderer.invoke('app:openSource'),
  // 安全芯片 2.0（TPM 2.0）独立自检
  tpmStatus: () => ipcRenderer.invoke('tpm:status'),
  tpmInstall: () => ipcRenderer.invoke('tpm:install'),
  tpmProbe: () => ipcRenderer.invoke('tpm:probe'),
  sysDiagnose: () => ipcRenderer.invoke('sys:diagnose'),
  vnetList: () => ipcRenderer.invoke('vnet:list'),
  vnetCreate: (p) => ipcRenderer.invoke('vnet:create', p),
  vnetDelete: (id) => ipcRenderer.invoke('vnet:delete', id),
  biosImport: (vmId) => ipcRenderer.invoke('bios:import', vmId),
  sysTpmStatus: () => ipcRenderer.invoke('sys:tpmStatus'),
  sysSecureBoot: () => ipcRenderer.invoke('sys:secureBoot'),
  sysRepair: () => ipcRenderer.invoke('sys:repair'),
  updateInfo: () => ipcRenderer.invoke('update:info'),
  updateCheck: () => ipcRenderer.invoke('update:check'),
  updateSkip: (v) => ipcRenderer.invoke('update:skip', v),
  updateOpen: (url) => ipcRenderer.invoke('update:open', url),
  updateDownload: (p) => ipcRenderer.invoke('update:download', p),
  updateInstall: (file) => ipcRenderer.invoke('update:install', file),
  updateCancel: (id) => ipcRenderer.invoke('update:cancel', id),
  winMaximize: () => ipcRenderer.invoke('win:maximize'),
  winClose: () => ipcRenderer.invoke('win:close'),
  winIsMaximized: () => ipcRenderer.invoke('win:isMaximized'),
  winSetFullscreen: (v) => ipcRenderer.invoke('win:setFullscreen', v),
  winIsFullscreen: () => ipcRenderer.invoke('win:isFullscreen'),
  // dialogs
  openFile: (filters) => ipcRenderer.invoke('dialog:openFile', filters),
  openDirectory: () => ipcRenderer.invoke('dialog:openDirectory'),
  // events
  on: (channel, cb) => {
    const allowed = ['vnc:frame', 'vnc:geometry', 'vm:event', 'qemu:log', 'vm:running', 'qemu:scan-progress', 'download:update', 'capture:winkey', 'capture:hookkey', 'swtpm:deployed', 'tpm:deployed', 'tpm:needfix', 'create:done', 'vm:escape'];
    if (allowed.includes(channel)) {
      const sub = (_e, data) => cb(data);
      ipcRenderer.on(channel, sub);
      return () => ipcRenderer.removeListener(channel, sub);
    }
    return () => {};
  },
};

contextBridge.exposeInMainWorld('gwq', api);
