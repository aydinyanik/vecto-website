// The Vecto wordmark as point outlines, shared by the tutorial demos.
// Copied from the home page's modifier stack demo (index.html): WORD holds the
// letter paths, flatten() turns each into closed point lists, densified so
// deformers bend straight edges smoothly. Coordinates span about 0..430 x 0..80.

(() => {
  const WORD = [
    "M 12 0 C 9.227 0 6.652 1.436 5.195 3.794 C 3.737 6.153 3.604 9.098 4.844 11.578 L 36.844 75.578 C 38.199 78.289 40.969 80.001 44 80.001 C 47.031 80.001 49.801 78.289 51.156 75.578 L 83.156 11.578 C 84.396 9.098 84.263 6.153 82.805 3.794 C 81.348 1.436 78.773 0 76 0 L 12 0 Z",
    "M 113 0 C 104.69 0 98 6.69 98 15 C 98 23.31 104.69 30 113 30 L 149 30 C 157.31 30 164 23.31 164 15 C 164 6.69 157.31 0 149 0 L 113 0 Z M 113 50 C 104.69 50 98 56.69 98 65 C 98 73.31 104.69 80 113 80 L 149 80 C 157.31 80 164 73.31 164 65 C 164 56.69 157.31 50 149 50 L 113 50 Z",
    "M 206.486 2.245 C 205.402 2.211 204.321 2.399 203.311 2.796 C 181.966 11.2 172.017 36.131 181.712 56.921 C 191.407 77.712 216.9 86.116 237.058 75.167 C 240.001 73.567 241.636 70.304 241.155 66.989 C 240.675 63.674 238.18 61.01 234.904 60.312 C 213.897 55.842 203.227 32.96 213.306 13.994 C 214.602 11.553 214.547 8.616 213.159 6.225 C 211.772 3.835 209.249 2.33 206.486 2.245 Z",
    "M 264 0 C 259.582 0 256 3.582 256 8 L 256 22 C 256 26.418 259.582 30 264 30 L 273 30 C 276.314 30 279 32.686 279 36 L 279 72 C 279 76.418 282.582 80 287 80 L 301 80 C 305.418 80 309 76.418 309 72 L 309 36 C 309 32.686 311.686 30 315 30 L 324 30 C 328.418 30 332 26.418 332 22 L 332 8 C 332 3.582 328.418 0 324 0 L 264 0 Z",
    "M 386 0 C 363.909 0 346 17.909 346 40 C 346 62.091 363.909 80 386 80 C 408.091 80 426 62.091 426 40 C 426 17.909 408.091 0 386 0 Z"
  ];
  function flatten(d) {
    const tk = d.match(/[A-Za-z]|-?\d*\.?\d+/g); const polys = []; let cur = null, x = 0, y = 0, i = 0;
    const lineTo = (nx, ny) => { const n = Math.max(1, Math.ceil(Math.hypot(nx - x, ny - y) / 3)); for (let k = 1; k <= n; k++) cur.push([x + (nx - x) * k / n, y + (ny - y) * k / n]); x = nx; y = ny; };
    while (i < tk.length) {
      const c = tk[i++]; const num = () => parseFloat(tk[i++]);
      if (c === 'M') { x = num(); y = num(); cur = [[x, y]]; polys.push(cur); }
      else if (c === 'H') lineTo(num(), y);
      else if (c === 'V') lineTo(x, num());
      else if (c === 'L') { const a = num(), b = num(); lineTo(a, b); }
      else if (c === 'C') { const x1 = num(), y1 = num(), x2 = num(), y2 = num(), ex = num(), ey = num(), sx = x, sy = y;
        for (let k = 1; k <= 8; k++) { const t = k / 8, u = 1 - t; cur.push([u*u*u*sx + 3*u*u*t*x1 + 3*u*t*t*x2 + t*t*t*ex, u*u*u*sy + 3*u*u*t*y1 + 3*u*t*t*y2 + t*t*t*ey]); } x = ex; y = ey; }
      else if (c === 'Q') { const qx = num(), qy = num(), ex = num(), ey = num(), sx = x, sy = y;
        for (let k = 1; k <= 6; k++) { const t = k / 6, u = 1 - t; cur.push([u*u*sx + 2*u*t*qx + t*t*ex, u*u*sy + 2*u*t*qy + t*t*ey]); } x = ex; y = ey; }
    }
    return polys;
  }
  const POLYS = WORD.flatMap(flatten);

  window.VECTO_WORDMARK_POLYS = POLYS;
})();
