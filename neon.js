'use strict';

// The waterfront shader uses fixed layer numbers for vertical lettering,
// still artwork and scrolling marquees. Only six layers are needed here.
const harborSigns = Object.freeze({
  neon: 11, bar: 12, cat: 16, saigon: 17, nightRibbon: 28, riverRibbon: 29
});

function neonArtwork(gl) {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  const target = gl.TEXTURE_2D_ARRAY;
  gl.texStorage3D(target, 1 + Math.log2(size), gl.RGBA8, size, size,
    1 + Math.max(...Object.values(harborSigns)));

  function draw(layer, width, height, background, paint) {
    ctx.save();
    ctx.scale(size / width, size / height);
    ctx.fillStyle = background;
    ctx.fillRect(0, 0, width, height);
    ctx.lineJoin = ctx.lineCap = 'round';
    paint();
    ctx.restore();
    gl.texSubImage3D(target, 0, 0, 0, layer, size, size, 1, gl.RGBA,
      gl.UNSIGNED_BYTE, ctx.getImageData(0, 0, size, size).data);
  }
  function title(text, x, y, width, height, color, italic = false) {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.font = (italic ? 'italic ' : '') + '900 100px Arial, sans-serif';
    const m = ctx.measureText(text);
    ctx.translate(x, y);
    ctx.scale(width / m.width, height / (m.actualBoundingBoxAscent + m.actualBoundingBoxDescent || 75));
    ctx.fillStyle = color;
    ctx.fillText(text, 0, (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2);
    ctx.restore();
  }
  function tube(d, color, width) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.shadowColor = color;
    ctx.shadowBlur = 10;
    ctx.stroke(new Path2D(d));
    ctx.shadowBlur = 0;
  }
  draw(harborSigns.cat, 200, 176, '#090a2c', () => {
    tube('M39 78 L36 20 L77 40 Q100 34 123 40 L164 20 L161 78 C169 142 31 142 39 78 Z', '#37dcff', 6);
    tube('M60 67 L81 74 M140 67 L119 74 M83 94 Q92 107 100 94 Q108 107 117 94', '#ff418d', 7);
    tube('M18 77 L48 83 M18 102 L48 94 M182 77 L152 83 M182 102 L152 94', '#f8d4ff', 4);
    title('NEKO', 100, 150, 126, 26, '#ecdfff', true);
  });
  draw(harborSigns.saigon, 240, 170, '#180d36', () => {
    const dusk = ctx.createLinearGradient(0, 10, 0, 126);
    dusk.addColorStop(0, '#ffc457');
    dusk.addColorStop(1, '#f22a77');
    ctx.fillStyle = dusk;
    ctx.beginPath();
    ctx.arc(120, 82, 67, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#180d36';
    for (let i = 0; i < 7; i++) ctx.fillRect(0, 58 + 10 * i, 240, 2 + i);
    ctx.fillRect(0, 113, 240, 57);
    title('SÀI GÒN', 119, 130, 206, 55, '#ffead9', true);
  });
  function vertical(layer, text, color) {
    draw(layer, 70, 256, '#0a0828', () => {
      const step = 232 / text.length;
      [...text].forEach((letter, i) =>
        title(letter, 35, 12 + step * (i + .5), 42, step * .68, color));
    });
  }
  vertical(harborSigns.neon, 'NEON', '#5deaff');
  vertical(harborSigns.bar, 'BAR', '#ff75b9');
  // The three curved hotel bands use the existing UV animation in city.js.
  draw(harborSigns.nightRibbon, 256, 52, '#19082c', () =>
    title('NIGHT CITY', 128, 26, 206, 31, '#ea77ba'));
  draw(harborSigns.riverRibbon, 256, 52, '#071229', () =>
    title('SÀI GÒN', 128, 26, 193, 37, '#73e1ff'));
  gl.texParameteri(target, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(target, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.generateMipmap(target);
}

function waterfrontAds({quad, beam}) {
  // Keep the riverfront, bridge and the view between the pylons clear.
  // Dark frames and a restrained halo retain the silhouettes of the towers.
  const cyan = [.07, .63, .91], rose = [.93, .12, .44], trim = [.012, .018, .05];
  function sign(x, y, z, width, height, slope, layer, color) {
    function corners(pad, depth) {
      const edge = width / 2 + pad;
      const point = (u, v) => [x + u, y + v, z + slope * u + depth];
      return [point(-edge, -pad), point(edge, -pad),
        point(edge, height + pad), point(-edge, height + pad)];
    }
    const face = corners(0, 0);
    quad(...corners(.7, .2), trim);
    quad(...face, color, -(layer + 1), 128, 64);
    for (let i = 0; i < 4; i++) {
      const p = face[i], q = face[(i + 1) % 4];
      beam(p, q, color, .58, .53);
      beam(p, q, color, 3.6, .08);
    }
  }
  sign(-212, 48, 409, 29, 25, -.19, harborSigns.cat, cyan);
  sign( 194, 50, 411, 31, 22, .14, harborSigns.saigon, rose);
  sign( -76, 49, 443, 7, 25, -.17, harborSigns.neon, cyan);
  sign( 116, 52, 442, 7, 21, .12, harborSigns.bar, rose);
}
