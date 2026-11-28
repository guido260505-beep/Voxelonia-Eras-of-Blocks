/*
 * Flow download capture: run in the Google Flow tab (javascript_tool), with `npm run dev` running.
 *
 * Flow's own "Download > 1K original size" builds the full-quality file as a blob: URL and
 * clicks a hidden <a download>. This hook catches that file (byte-identical to a normal
 * download) and POSTs it to the dev server's /__flow-download receiver, which saves it in
 * art/downloads/. No "Save as" dialog, no Windows Downloads folder.
 *
 * It is ARMED FOR ONE DOWNLOAD only; afterwards downloads behave normally again.
 * The hook lives in the tab until the page reloads (then paste it again).
 *
 * Usage, before each download:
 *   1. paste this file's code, then run:  __vox.arm('building-hut-stone')
 *   2. click ⋮ → Download → 1K original size
 *   3. check:  __vox.results   →  [{ saved: 'art/downloads/building-hut-stone.jpg', bytes }]
 *
 * Never use the <img> shown in the page: it is a re-compressed preview, not the original.
 */
if (!window.__vox) {
  const vox = (window.__vox = {
    armed: false,
    name: '',
    results: [],
    blobs: new Map(),
    arm(name) {
      vox.name = name;
      vox.armed = true;
      vox.results.length = 0;
      return `armed: ${name}`;
    },
  });
  // Keep every blob the page creates, because pages often revoke the URL right after the click.
  const origCreate = URL.createObjectURL.bind(URL);
  URL.createObjectURL = (obj) => {
    const url = origCreate(obj);
    if (obj instanceof Blob) vox.blobs.set(url, obj);
    return url;
  };
  const sniff = async (b) => {
    const h = new Uint8Array(await b.slice(0, 12).arrayBuffer());
    if (h[0] === 0xff && h[1] === 0xd8) return 'image/jpeg';
    if (h[0] === 0x89 && h[1] === 0x50) return 'image/png';
    if (h[8] === 0x57 && h[9] === 0x45) return 'image/webp';
    return b.type;
  };
  const send = async (blob) => {
    const type = blob.type.startsWith('image/') ? blob.type : await sniff(blob);
    const r = await fetch('http://localhost:3000/__flow-download?name=' + encodeURIComponent(vox.name), {
      method: 'POST',
      headers: { 'content-type': type },
      body: blob,
    });
    vox.results.push(await r.json());
  };
  const origClick = HTMLAnchorElement.prototype.click;
  HTMLAnchorElement.prototype.click = function () {
    const blob = vox.blobs.get(this.href);
    if (vox.armed && blob && this.hasAttribute('download')) {
      vox.armed = false;
      send(blob).catch((e) => vox.results.push({ error: String(e) }));
      return;
    }
    return origClick.call(this);
  };
}
