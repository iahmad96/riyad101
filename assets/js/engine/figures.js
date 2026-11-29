// رسومات SVG بسيطة للأشكال الهندسية (تستخدم ألوان الثيم)
const W = (body, vb = '0 0 220 150') => `<svg class="fig" viewBox="${vb}" role="img" xmlns="http://www.w3.org/2000/svg">${body}</svg>`;
const T = (x, y, s, cls = 'lbl') => `<text x="${x}" y="${y}" class="${cls}" text-anchor="middle" dir="ltr">${s}</text>`;

export const FIG = {
  square: (s = 'x') => W(`<rect x="70" y="25" width="90" height="90" class="shape"/>${T(115, 135, s)}${T(55, 74, s)}`),
  rect: (L = 'L', Wd = 'W') => W(`<rect x="40" y="35" width="140" height="75" class="shape"/>${T(110, 132, L)}${T(25, 77, Wd)}`),
  parallelogram: (b = 'b', h = 'h') => W(`<polygon points="40,115 150,115 185,35 75,35" class="shape"/><line x1="75" y1="35" x2="75" y2="115" class="dash"/>${T(95, 136, b)}${T(64, 80, h)}`),
  rhombus: (d1 = 'd₁', d2 = 'd₂') => W(`<polygon points="110,15 175,75 110,135 45,75" class="shape"/><line x1="110" y1="15" x2="110" y2="135" class="dash"/><line x1="45" y1="75" x2="175" y2="75" class="dash"/>${T(122, 50, d1)}${T(78, 68, d2)}`),
  trapezoid: (b1 = 'b₁', b2 = 'b₂', h = 'h') => W(`<polygon points="35,120 185,120 150,35 70,35" class="shape"/><line x1="70" y1="35" x2="70" y2="120" class="dash"/>${T(110, 140, b1)}${T(110, 28, b2)}${T(58, 82, h)}`),
  triangle: (b = 'b', h = 'h') => W(`<polygon points="35,120 185,120 120,25" class="shape"/><line x1="120" y1="25" x2="120" y2="120" class="dash"/>${T(110, 140, b)}${T(131, 78, h)}`),
  circle: (r = 'r') => W(`<circle cx="110" cy="75" r="58" class="shape"/><line x1="110" y1="75" x2="168" y2="75" class="edge"/><circle cx="110" cy="75" r="2.5" class="dot"/>${T(139, 68, r)}`),
  cube: (l = 'l') => W(`<polygon points="55,55 135,55 135,135 55,135" class="shape"/><polygon points="55,55 85,25 165,25 135,55" class="shape s2"/><polygon points="135,55 165,25 165,105 135,135" class="shape s3"/>${T(95, 148, l)}${T(42, 99, l)}${T(160, 128, l)}`, '0 0 220 155'),
  cuboid: (l = 'l', w = 'w', h = 'h') => W(`<polygon points="40,60 140,60 140,130 40,130" class="shape"/><polygon points="40,60 75,30 175,30 140,60" class="shape s2"/><polygon points="140,60 175,30 175,100 140,130" class="shape s3"/>${T(90, 147, l)}${T(170, 125, w)}${T(28, 99, h)}`, '0 0 220 155'),
  cylinder: (r = 'r', h = 'h') => W(`<path d="M60 30 v95 a50 14 0 0 0 100 0 v-95" class="shape"/><ellipse cx="110" cy="30" rx="50" ry="14" class="shape s2"/><path d="M60 125 a50 14 0 0 1 100 0" class="dash"/><line x1="110" y1="125" x2="160" y2="125" class="edge"/>${T(135, 119, r)}${T(176, 82, h)}`, '0 0 220 155'),
  cone: (r = 'r', h = 'h', l = 'l') => W(`<path d="M110 18 L58 118 a52 14 0 0 0 104 0 Z" class="shape"/><path d="M58 118 a52 14 0 0 1 104 0" class="dash"/><line x1="110" y1="18" x2="110" y2="118" class="dash"/><line x1="110" y1="118" x2="162" y2="118" class="edge"/>${T(137, 112, r)}${T(100, 72, h)}${T(149, 62, l)}`, '0 0 220 150'),
  sphere: (r = 'r') => W(`<circle cx="110" cy="75" r="58" class="shape"/><ellipse cx="110" cy="75" rx="58" ry="15" class="dash"/><line x1="110" y1="75" x2="168" y2="75" class="edge"/><circle cx="110" cy="75" r="2.5" class="dot"/>${T(139, 68, r)}`),
  ellipsoid: (a = 'a', b = 'b', c = 'c') => W(`<ellipse cx="110" cy="75" rx="85" ry="48" class="shape"/><ellipse cx="110" cy="75" rx="85" ry="14" class="dash"/><line x1="110" y1="75" x2="195" y2="75" class="edge"/><line x1="110" y1="75" x2="110" y2="27" class="edge"/><line x1="110" y1="75" x2="75" y2="88" class="edge"/>${T(152, 69, a)}${T(120, 50, b)}${T(88, 102, c)}`)
};
