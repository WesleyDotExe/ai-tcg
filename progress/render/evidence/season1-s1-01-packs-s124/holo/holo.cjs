// Before/after of the sheen's strength over S1-01's full art: the large Aegis pack at holo 0.30 and 0.16, still light.
// Reports the art area's RMS contrast (standard deviation of luminance, 0-1) under the print-free lower half.
const { chromium } = require('playwright');
(async () => {
  const out = process.argv[2];
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 1 });
  await p.goto('file:///home/user/ai-tcg/render/season1/output/pack-wrappers.html?light=still'); await p.waitForTimeout(800);
  await p.addStyleTag({ content: '.cur{animation:none!important}' });
  const rows = [];
  for (const cover of ['Cortex', 'Aegis', 'Swarm', 'Null']) {
    for (const [name, a] of [['0.30', '.3'], ['0.16', '.16']]) {
      await p.evaluate(([c, a]) => { document.querySelectorAll(`[data-cover-card="${c}"] .pw[data-hero] .holo`).forEach((e) => { e.style.opacity = a; }); }, [cover, a]);
      const el = await p.$(`[data-cover-card="${cover}"] .pw[data-hero]`);
      const buf = await el.screenshot({ path: `${out}/holo-${cover.toLowerCase()}-${name}.png` });
      const sd = await p.evaluate(async (src) => {
        const img = new Image(); img.src = 'data:image/png;base64,' + src; await img.decode();
        const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const g = c.getContext('2d'); g.drawImage(img, 0, 0);
        const d = g.getImageData(Math.round(img.width * 0.1), Math.round(img.height * 0.5), Math.round(img.width * 0.8), Math.round(img.height * 0.4)).data;
        const lin = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
        let s = 0, s2 = 0, n = 0;
        for (let i = 0; i < d.length; i += 4) { const L = 0.2126 * lin(d[i]) + 0.7152 * lin(d[i + 1]) + 0.0722 * lin(d[i + 2]); s += L; s2 += L * L; n++; }
        const m = s / n; return { mean: m, sd: Math.sqrt(s2 / n - m * m) };
      }, buf.toString('base64'));
      rows.push(`${cover} holo ${name}: art (lower half) mean luminance ${sd.mean.toFixed(3)}, RMS contrast ${sd.sd.toFixed(3)}`);
    }
  }
  require('fs').writeFileSync(`${out}/holo.txt`, 'The sheen over S1-01\'s full art, the large pack at the still light (render session 124)\n\n' + rows.join('\n') + '\n');
  console.log(rows.join('\n'));
  await b.close();
})();
