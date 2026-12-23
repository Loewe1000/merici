// PDF aus Bildern, ohne Bibliothek: je Zettel eine A4-Seite, oben das Bild (JPEG), darunter Linien für Notizen.
//   machePdf(seiten) → Blob; Seite: { titel, jpeg: Uint8Array, w, h } oder { titel, jpeg, w, h, ganz: true } für ein seitenfüllendes Blatt
const enc = s => Uint8Array.from(s, c => c.charCodeAt(0) & 255), WIN = { '„': '\x84', '“': '\x93', '”': '\x94', '…': '\x85', '–': '\x96', '’': '\x92' };
const text = s => '(' + [...s].map(c => WIN[c] || (c.charCodeAt(0) < 256 ? c : ' ')).join('').replace(/[\\()]/g, '\\$&') + ')', mm = v => v * 72 / 25.4, z = v => v.toFixed(2);
export function machePdf(seiten, kopf = 'Mein Notizbuch') {
  const T = [], xref = []; let pos = 0; const raus = x => { const b = typeof x === 'string' ? enc(x) : x; T.push(b); pos += b.length; }, obj = (n, ...x) => { xref[n] = pos; raus(`${n} 0 obj\n`); x.forEach(raus); raus('\nendobj\n'); };
  const N = seiten.length, B = 595.28, H = 841.89, nr = i => 5 + i * 3; raus('%PDF-1.4\n%\xe2\xe3\xcf\xd3\n');
  obj(1, '<</Type/Catalog/Pages 2 0 R>>'); obj(2, `<</Type/Pages/Count ${N}/Kids[${seiten.map((_, i) => nr(i) + ' 0 R').join(' ')}]>>`); obj(3, '<</Type/Font/Subtype/Type1/BaseFont/Times-Italic/Encoding/WinAnsiEncoding>>'); obj(4, `<</Title${text(kopf)}/Creator(Crypto-Castle)>>`);
  seiten.forEach((s, i) => { let c = '', w, h, x, y;
    if (s.ganz) { w = B; h = B * s.h / s.w; x = 0; y = H - h; }
    else { const k = Math.min(mm(170) / s.w, mm(150) / s.h); w = s.w * k; h = s.h * k; x = (B - w) / 2; y = H - mm(22) - h; c = `BT /F 13 Tf .25 .16 .06 rg ${z(mm(20))} ${z(H - mm(15))} Td ${text(s.titel)} Tj ET\nBT /F 11 Tf ${z(B - mm(30))} ${z(H - mm(15))} Td ${text(`${i + 1} / ${N}`)} Tj ET\nBT /F 11 Tf .45 .35 .2 rg ${z(mm(20))} ${z(y - mm(9))} Td ${text('Platz für Notizen')} Tj ET\n.72 .66 .54 RG .6 w\n`; for (let l = y - mm(19); l > mm(14); l -= mm(9)) c += `${z(mm(20))} ${z(l)} m ${z(B - mm(20))} ${z(l)} l S\n`; }
    c += `q ${z(w)} 0 0 ${z(h)} ${z(x)} ${z(y)} cm /B Do Q`; const n = nr(i);
    obj(n, `<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${B} ${H}]/Resources<</Font<</F 3 0 R>>/XObject<</B ${n + 2} 0 R>>>>/Contents ${n + 1} 0 R>>`); obj(n + 1, `<</Length ${c.length}>>stream\n${c}\nendstream`);
    obj(n + 2, `<</Type/XObject/Subtype/Image/Width ${s.w}/Height ${s.h}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${s.jpeg.length}>>stream\n`, s.jpeg, '\nendstream'); });
  const start = pos, n = xref.length; raus(`xref\n0 ${n}\n0000000000 65535 f \n${xref.slice(1).map(p => String(p).padStart(10, '0') + ' 00000 n \n').join('')}trailer<</Size ${n}/Root 1 0 R/Info 4 0 R>>\nstartxref\n${start}\n%%EOF`);
  return new Blob(T, { type: 'application/pdf' });
}
