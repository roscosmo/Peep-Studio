const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { app, BrowserWindow } = require("electron");
app.disableHardwareAcceleration();
const output = fs.mkdtempSync(path.join(os.tmpdir(), "studio-selectors-"));
app.setPath("userData", path.join(output, "profile"));
let server;
app.whenReady().then(async () => {
  const { createServer } = await import("vite");
  server = await createServer({ root: path.resolve(__dirname, ".."), server: { host: "127.0.0.1", port: 0, fs: { allow: [require('./backend-paths.cjs').firmwareRoot] } } });
  await server.listen();
  const win = new BrowserWindow({ show: false, width: 1200, height: 850, webPreferences: { sandbox: true } });
  win.webContents.session.webRequest.onBeforeRequest({ urls: ["http://*/*", "https://*/*", "ws://*/*", "wss://*/*"] }, (details, callback) => {
    callback({ cancel: new URL(details.url).hostname !== "127.0.0.1" });
  });
  await win.loadURL(`${server.resolvedUrls.local[0]}tests/presentation-selectors.html`);
  await win.webContents.executeJavaScript(`new Promise((resolve, reject) => {
    let count = 0; const timer = setInterval(() => {
      if (document.querySelectorAll('.selector-rule').length === 4) { clearInterval(timer); resolve(); }
      else if (++count > 100) { clearInterval(timer); reject(new Error('Editor did not render')); }
    }, 50);
  })`);
  for (const [theme, width, height] of [["light", 1200, 850], ["dark", 760, 980]]) {
    win.setSize(width, height);
    await win.webContents.executeJavaScript(`document.querySelector('.studio-shell').dataset.theme = '${theme}'; document.fonts.ready`);
    await new Promise(resolve => setTimeout(resolve, 100));
    const clipped = await win.webContents.executeJavaScript(`Array.from(document.querySelectorAll('.presentation-selectors select, .presentation-selectors button')).some(el => {
      const r = el.getBoundingClientRect(); return r.left < 0 || r.right > innerWidth;
    })`);
    assert.equal(clipped, false, `${theme}: controls clipped`);
    fs.writeFileSync(path.join(output, `${theme}.png`), (await win.webContents.capturePage()).toPNG());
  }
  await win.webContents.executeJavaScript(`document.querySelector('button[title="Move rule down"]').click()`);
  await new Promise(resolve => setTimeout(resolve, 50));
  await win.webContents.executeJavaScript(`document.querySelector('.presentation-selectors .button.primary').click()`);
  await new Promise(resolve => setTimeout(resolve, 50));
  const applied = await win.webContents.executeJavaScript("window.applied");
  assert.equal(applied[0].rules[0].animation_ref, "pet.hungry");
  assert.equal(applied[0].rules.at(-1).when, undefined);
  assert.equal(applied[0].rules.at(-1).animation_ref, "pet.happy");
  console.log(`Appearance UI checks passed; screenshots: ${output}`);
  for (const mode of ["supported", "unsupported"]) {
    await win.loadURL(`${server.resolvedUrls.local[0]}tests/presentation-selectors.html?animation=${mode}`);
    await win.webContents.executeJavaScript(`new Promise((resolve, reject) => {
      let count = 0; const timer = setInterval(() => {
        if (document.querySelector('input[aria-label="Animation name"]')) { clearInterval(timer); resolve(); }
        else if (++count > 100) { clearInterval(timer); reject(new Error('Animation editor did not render')); }
      }, 50);
    })`);
    const disabled = await win.webContents.executeJavaScript(`document.querySelector('input[aria-label="Animation name"]').disabled`);
    assert.equal(disabled, mode === "unsupported");
    if (mode === "supported") {
      for (const name of ["  Name with spaces  ", ""]) {
        await win.webContents.executeJavaScript(`(() => {
          const input = document.querySelector('input[aria-label="Animation name"]');
          Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(input, ${JSON.stringify(name)});
          input.dispatchEvent(new Event('input', { bubbles: true }));
        })()`);
        await new Promise(resolve => setTimeout(resolve, 50));
        await win.webContents.executeJavaScript(`document.querySelector('.clip-editor-actions .button.primary').click()`);
        await new Promise(resolve => setTimeout(resolve, 50));
        const result = await win.webContents.executeJavaScript('window.applied[0].animation');
        assert.equal(result.display_name, name || undefined);
        assert.equal(result.animation_id, 'pet.happy');
        assert.deepEqual(result.frame_refs, ['pet.happy.open', 'pet.happy.blink']);
        assert.deepEqual(result.frame_duration_ms, [1200, 300]);
      }
    }
  }
  console.log('Animation name capability, verbatim editing, clearing and mixed-cadence preservation checks passed');
  win.destroy();
}).then(async () => { await server?.close(); app.quit(); }).catch(async error => {
  console.error(error); await server?.close(); app.exit(1);
});
