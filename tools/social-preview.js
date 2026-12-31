// "Ink drawings that come alive: a ginger cat watches a painted bird lift off a dip pen's line."
// The card people see when a link to the repo is shared. GitHub takes it by hand: Settings, General, Social preview.
//   node skills/inkmation/scripts/render.mjs tools/social-preview.js --still 0 --out out/social-preview
//   ffmpeg -y -i out/social-preview.png -q:v 2 gallery/social-preview.jpg     GitHub takes 1 MB at most and the PNG is over
export const meta = {
  seconds: 1,
  size: [1280, 640],
  view: [320, 160],
  paper: 'cream',
  still: 0,
  alt: 'Ink drawings that come alive. A ginger tabby cat on a shelf looks up at a small blue bird lifting off a curving line drawn by a dip pen, beside a potted plant',
};

const HEADLINE = ['Ink drawings', 'that come', 'alive.'];
const SWATCHES = ['ochre', 'rose', 'sage', 'sky', 'plum', 'grey'];

function tabby(p, { oval }) {
  // Tail curves playfully down over the edge of the sill.
  p.part('tail', () => {
    const c = [[194, 126], [186, 130], [184, 138], [187, 146], [183, 152]];
    const thick = [4.6, 4.3, 3.8, 3.2, 1.5];
    const left = [];
    const right = [];
    c.forEach(([x, y], index) => {
      const prev = c[Math.max(0, index - 1)];
      const next = c[Math.min(c.length - 1, index + 1)];
      const dist = Math.hypot(next[0] - prev[0], next[1] - prev[1]);
      const nx = -(next[1] - prev[1]) / dist;
      const ny = (next[0] - prev[0]) / dist;
      left.push([x + nx * thick[index], y + ny * thick[index]]);
      right.push([x - nx * thick[index], y - ny * thick[index]]);
    });
    p.shape([...left, ...right.reverse()], { wash: '#d9813a', washing: { strength: 1.5, loose: 0.45 }, w: 1.6 });
    for (const [x, y] of [[185, 136], [186, 143]]) {
      p.line([x - 3, y], [x + 3.2, y - 0.8], { tone: '#8a4a1c', w: 1.5 });
    }
  });

  p.part('body', () => {
    p.shape(
      [[190, 126], [188, 114], [195, 101], [208, 93], [224, 91], [239, 95], [249, 105], [252, 118], [249, 126], [220, 128]],
      { wash: '#d9813a', washing: { strength: 1.5 }, w: 1.8 }
    );
    p.curve([[212, 126], [204, 121], [203, 111], [211, 103], [221, 105]], { w: 1.4 });
    for (const [x, y, depth] of [[200, 99, 7.5], [208, 94.5, 9], [217, 92.5, 9.5], [226, 93, 8.5]]) {
      p.curve([[x, y], [x + 2, y + depth * 0.5], [x + 1.2, y + depth]], { tone: '#8a4a1c', w: 1.7 });
    }
  });

  p.part('head', () => {
    // Tilted slightly up toward the bird in the upper right.
    p.at(238, 94, { rot: -0.14 }, () => {
      p.shape(
        [[-15, 7], [-14, -3], [-15, -14], [-6, -7], [5, -7], [14, -14], [14, -3], [16, 7], [11, 15], [0, 18], [-11, 15]],
        { wash: '#d9813a', washing: { strength: 1.5, loose: 0.45 }, w: 1.7 }
      );
      p.curve([[-12, -9], [-10, -4.5], [-7, -5.5]], { tone: 'rose', w: 1.2 });
      p.curve([[12, -9], [9.5, -4.5], [7, -5.5]], { tone: 'rose', w: 1.2 });
      for (const x of [-3, 0.5, 4]) {
        p.line([x, -6.5], [x + 0.2, -2.5], { tone: '#8a4a1c', w: 1.4 });
      }
      // Awake eyes looking up-right toward the bird.
      p.dot(-4.5, 2.5, 1.9, 'ink');
      p.dot(6.5, 2.5, 1.9, 'ink');
      p.blot([[-1.5, 6.2], [2.5, 6.2], [0.5, 8.2]], { tone: '#b5524a', wobble: 0.25 });
      p.curve([[-3.2, 9.8], [-1.2, 10.9], [0.5, 8.8], [2.3, 10.9], [4.3, 9.8]], { w: 1 });
      for (const [side, y0, y1] of [[-1, 6.2, 4.5], [-1, 8.8, 9.6], [1, 6.2, 4.5], [1, 8.8, 9.6]]) {
        p.line([0.5 + side * 10.5, y0], [0.5 + side * 21, y1], { tone: 'graphite', w: 0.65 });
      }
    });
  });

  p.part('paws', () => {
    for (const x of [231, 243]) {
      p.shape(oval(x, 127, 6.8, 3.6), { wash: '#e9b27a', washing: { loose: 0.3, shift: [0.3, 0.3] }, w: 1.4 });
      p.line([x + 1.5, 125.6], [x + 1.9, 128.4], { w: 0.7 });
      p.line([x + 3.8, 125.6], [x + 4, 128], { w: 0.7 });
    }
  });
}

function plant(p) {
  p.part('plant', () => {
    const leaves = [
      [-11, -17],
      [-5, -26],
      [2, -29],
      [9, -22],
      [13, -14],
    ];
    for (const [dx, dy] of leaves) {
      p.shape(
        [[284, 108], [283 + dx * 0.52 - 3.2, 108 + dy * 0.55], [284 + dx, 108 + dy], [285 + dx * 0.52 + 3.2, 108 + dy * 0.5]],
        { wash: '#5f8a4a', washing: { strength: 1.55, loose: 0.3, shift: [0.4, 0.4] }, w: 1.25 }
      );
    }
    p.shape([[273, 109], [295, 109], [292, 126], [276, 126]], { smooth: false, wash: '#c0633f', washing: { strength: 1.35 }, w: 1.5 });
    p.box(271, 105, 26, 5.2, { wash: '#c0633f', washing: { strength: 1.35 }, w: 1.45 });
  });
}

function bird(p) {
  p.part('bird', () => {
    p.at(244, 52, { rot: -0.2 }, () => {
      // Back wing lifting upward.
      p.shape([[-3, -3], [-10, -14], [-1, -10], [3, -2]], { wash: 'sky', washing: { strength: 1.5, loose: 0.3 }, w: 1.25 });
      // Tail feathers fanning out.
      p.shape([[-11, 2], [-21, -2], [-18, 6], [-9, 5]], { wash: 'sky', washing: { strength: 1.45, loose: 0.25 }, w: 1.2 });
      // Plump little body.
      p.shape([[-12, 1], [-5, -6.5], [6, -6.5], [12.5, -1], [10.5, 6.5], [1, 9.5], [-8, 7]], { wash: 'sky', washing: { strength: 1.85, loose: 0.35 }, w: 1.5 });
      // Front wing mid-beat.
      p.shape([[-1, -1], [-8, -16], [3, -11], [6.5, -1]], { wash: 'sky', washing: { strength: 1.9, loose: 0.25 }, w: 1.35 });
      // Beak and eye.
      p.shape([[12, -2.5], [17.5, -0.7], [12, 1.5]], { smooth: false, wash: 'ochre', washing: { strength: 2.1 }, w: 1.1 });
      p.dot(7.5, -1.8, 1.3, 'ink');
    });
    // Small flutter ticks behind the raised wing.
    p.curve([[229, 37], [231, 32]], { tone: 'soft', w: 0.9 });
    p.curve([[225, 41], [226, 37]], { tone: 'soft', w: 0.9 });
  });
}

export function draw(p, t, { kit }) {
  p.part('headline', () => {
    HEADLINE.forEach((line, index) => {
      p.write(line, 14, 46 + index * 27, { size: 21.5, w: 2.8, tone: index === 2 ? 'mark' : 'ink' });
    });
  });
  p.part('caption', () => {
    p.write('inkmation, open source', 15, 126, { size: 8.5, w: 1.05, tone: 'graphite' });
  });
  p.part('swatches', () => {
    SWATCHES.forEach((hue, index) => {
      p.part(hue, () => {
        p.wash(kit.oval(21 + index * 18, 143, 7, 4.4), hue, { strength: 1.9, loose: 0.7 });
      });
    });
  });

  // Curving ink path still being drawn by the dip pen, sweeping under the bird.
  p.part('trail', () => {
    p.curve([[198, 49], [202, 60], [218, 69], [240, 70], [260, 65], [272, 57]], { tone: 'graphite', w: 1.1, taper: 0.25 });
    p.dipPen(272, 57, { rot: 0.62, scale: 0.62 });
  });

  bird(p);

  p.part('sill', () => {
    p.box(176, 126, 128, 8.5, { w: 1.65, wash: 'ochre', washing: { strength: 0.95 } });
  });
  plant(p);
  tabby(p, kit);
}
