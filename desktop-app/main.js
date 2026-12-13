// KHUMTONE Teams — Windows desktop app (wraps the live web app in its own window)
const { app, BrowserWindow, Menu, Tray, shell, nativeImage } = require('electron');
const path = require('path');
const APP_URL = 'https://teams-hris.onrender.com/';
let win = null, tray = null, quitting = false;

// One copy only — opening it again just brings the window to the front
if (!app.requestSingleInstanceLock()) { app.quit(); }
app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.show(); win.focus(); } });

function createWindow() {
  win = new BrowserWindow({
    width: 1360, height: 860, minWidth: 380, minHeight: 600,
    title: 'KHUMTONE Teams', icon: path.join(__dirname, 'icon.png'), backgroundColor: '#F5F6F8', autoHideMenuBar: true,
    webPreferences: { partition: 'persist:khumtone', contextIsolation: true, nodeIntegration: false, spellcheck: false }
  });
  win.loadURL(APP_URL);
  // Links to other sites (Google, LINE, files…) open in the normal browser
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith(APP_URL) || url.startsWith('https://accounts.google.com')) return { action: 'allow' };
    shell.openExternal(url); return { action: 'deny' };
  });
  // Server waking up / offline → simple retry page instead of a blank window
  win.webContents.on('did-fail-load', (_e, code, desc, url, isMain) => {
    if (!isMain || code === -3) return;
    win.loadURL('data:text/html;charset=utf-8,' + encodeURIComponent(`<body style="font-family:sans-serif;display:grid;place-items:center;height:100vh;margin:0;background:#F5F6F8;color:#111"><div style="text-align:center"><h2>เชื่อมต่อไม่ได้</h2><p style="color:#6B7280">ตรวจสอบอินเทอร์เน็ต แล้วลองใหม่</p><button onclick="location.href='${APP_URL}'" style="background:#111;color:#fff;border:none;border-radius:10px;padding:10px 20px;font-size:15px;cursor:pointer">ลองใหม่</button></div></body>`));
  });
  // Closing the window keeps the app in the tray (so it can keep reminding); quit from the tray menu
  win.on('close', e => { if (!quitting && tray) { e.preventDefault(); win.hide(); } });
}

function createTray() {
  tray = new Tray(nativeImage.createFromPath(path.join(__dirname, 'icon.png')).resize({ width: 16, height: 16 }));
  const openAtLogin = () => app.getLoginItemSettings().openAtLogin;
  const build = () => Menu.buildFromTemplate([
    { label: 'เปิด KHUMTONE Teams', click: () => { win.show(); win.focus(); } },
    { label: 'โหลดใหม่', click: () => win.loadURL(APP_URL) },
    { type: 'separator' },
    { label: 'เปิดอัตโนมัติเมื่อเปิดเครื่อง', type: 'checkbox', checked: openAtLogin(),
      click: m => { app.setLoginItemSettings({ openAtLogin: m.checked }); tray.setContextMenu(build()); } },
    { type: 'separator' },
    { label: 'ออกจากโปรแกรม', click: () => { quitting = true; app.quit(); } }
  ]);
  tray.setToolTip('KHUMTONE Teams'); tray.setContextMenu(build());
  tray.on('click', () => { win.isVisible() ? win.focus() : win.show(); });
}

app.whenReady().then(() => {
  app.setAppUserModelId('com.khumtone.teams');
  // First run: start with Windows so staff remember to check in (can be turned off from the tray menu)
  const flag = path.join(app.getPath('userData'), 'first-run-done');
  if (!require('fs').existsSync(flag)) { app.setLoginItemSettings({ openAtLogin: true }); try { require('fs').writeFileSync(flag, '1'); } catch (e) {} }
  createWindow(); createTray();
});
app.on('before-quit', () => { quitting = true; });
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
