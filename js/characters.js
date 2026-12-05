// Each character is drawn around its own center (0,0) inside a square of size `s`.
// To add a new character: push another object to CHARACTERS with an id, name and draw().
const CHARACTERS = [
  {
    id: "blaze",
    name: "Blaze",
    draw(ctx, s) {
      const h = s / 2;
      ctx.fillStyle = "#ff3d81";
      ctx.fillRect(-h, -h, s, s);
      ctx.fillStyle = "#ffc857";
      ctx.fillRect(-h, -h, s, s * 0.18);
      eyes(ctx, s, "#fff", "#120f2b");
    },
  },
  {
    id: "nova",
    name: "Nova",
    draw(ctx, s) {
      const h = s / 2;
      ctx.fillStyle = "#2ee6d6";
      ctx.beginPath();
      ctx.arc(0, 0, h, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#120f2b";
      ctx.lineWidth = s * 0.08;
      ctx.beginPath();
      ctx.arc(0, 0, h * 0.78, Math.PI * 1.1, Math.PI * 1.9);
      ctx.stroke();
      eyes(ctx, s, "#fff", "#120f2b");
    },
  },
  {
    id: "volt",
    name: "Volt",
    draw(ctx, s) {
      const h = s / 2;
      ctx.fillStyle = "#ffc857";
      ctx.beginPath();
      ctx.moveTo(0, -h);
      ctx.lineTo(h, 0);
      ctx.lineTo(0, h);
      ctx.lineTo(-h, 0);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#120f2b";
      ctx.beginPath();
      ctx.moveTo(s * 0.06, -s * 0.34);
      ctx.lineTo(-s * 0.14, s * 0.04);
      ctx.lineTo(0, s * 0.04);
      ctx.lineTo(-s * 0.06, s * 0.34);
      ctx.lineTo(s * 0.14, -s * 0.04);
      ctx.lineTo(0, -s * 0.04);
      ctx.closePath();
      ctx.fill();
    },
  },
  {
    id: "pixel",
    name: "Pixel",
    draw(ctx, s) {
      const h = s / 2;
      ctx.fillStyle = "#8f7bff";
      ctx.fillRect(-h, -h * 0.85, s, s * 0.85);
      ctx.fillRect(-h * 0.5, -h, s * 0.5, s * 0.15); // antenna base
      ctx.fillStyle = "#2ee6d6";
      ctx.fillRect(-h * 0.1, -h * 1.1, s * 0.1, s * 0.15);
      ctx.fillStyle = "#fff";
      ctx.fillRect(-h * 0.65, -h * 0.4, s * 0.28, s * 0.28);
      ctx.fillRect(h * 0.1, -h * 0.4, s * 0.28, s * 0.28);
      ctx.fillStyle = "#120f2b";
      ctx.fillRect(-h * 0.55, -h * 0.3, s * 0.12, s * 0.12);
      ctx.fillRect(h * 0.2, -h * 0.3, s * 0.12, s * 0.12);
    },
  },
];

function eyes(ctx, s, white, pupil) {
  const r = s * 0.12;
  for (const dx of [-s * 0.18, s * 0.18]) {
    ctx.fillStyle = white;
    ctx.beginPath();
    ctx.arc(dx, -s * 0.05, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = pupil;
    ctx.beginPath();
    ctx.arc(dx + r * 0.3, -s * 0.05, r * 0.5, 0, Math.PI * 2);
    ctx.fill();
  }
}
