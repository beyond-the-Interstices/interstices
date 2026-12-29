// Sharpness for the live 3D and water: draw a little less sharply where that makes the picture smoother, and only there.
// Some devices simply run at 30 pictures a second (an iPhone in Low Power Mode does); drawing less sharply gains nothing
// there, so if two steps down bring no more speed the full sharpness comes back and that speed counts as normal.
// pacer(min, set) returns a function to call with the time of every frame; set(q) gets the new sharpness, 1 = full.
export function pacer(min, set) {
  let q = 1, last = 0, skip = 8, from = 1, before = 0, tries = 0, normal = 26, d = [], sum = 0;
  const to = v => { q = v; set(v); skip = 4; };
  return now => {
    const dt = now - last; last = now;
    if (dt > 1500 || skip-- > 0) { d = []; sum = 0; return; }
    d.push(dt); sum += dt;
    if (d.length < 6 || (d.length < 30 && sum < 700)) return;
    const m = d.sort((a, b) => a - b)[d.length >> 1]; d = []; sum = 0;   // the middle one, so a single hiccup never counts
    if (before) {
      if (m < before * .85) { before = 0; tries = 0; if (m <= normal) return; }          // it helped: keep it
      else if (tries < 2 && q > min) { tries++; return to(Math.max(min, q * .8)); }      // one more step before deciding
      else { normal = before * 1.35; before = 0; tries = 0; return to(from); }           // no gain: sharp again
    }
    if (m > normal && q > min) { from = q; before = m; tries = 1; to(Math.max(min, q * .8)); }
  };
}
