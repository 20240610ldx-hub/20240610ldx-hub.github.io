// @ts-nocheck
/**
 * "山海寻讯", a landscape in characters: mountains by how thick the strokes lie, a river that has the
 * page left open, a boat, an ox and its rider, the hours of the day and the seasons of the year.
 *
 * Asked for, steered and picked over by Dongxu Lee; the drawing code is mostly Claude Fable's work. It
 * began as the first screen of something else and is kept here nearly as it was written, comments and
 * all, with the site's own seal and typeface. The still part (mountains, banks, title) takes seconds to
 * work out, so it is drawn once and kept (src/assets/ascii); without that file it is worked out here.
 */
export function shanhai(canvas, { family, base, river, scene: sceneNow }) {
  const context = canvas.getContext('2d');
  const face = (weight, px) => `${weight} ${px}px ${family}`;
  const cellWidth = 5, cellHeight = 6;
  const cols = canvas.width / cellWidth, rows = canvas.height / cellHeight;
  const sceneHeight = 720, sceneTop = (canvas.height - sceneHeight) / 2;
  const unitX = canvas.width / 110, unitY = sceneHeight / 104;
  const paper = '#e7e8dc', ink = '#242522', signal = '#aa8c61';
  const terrain = document.createElement('canvas');
  terrain.width = canvas.width; terrain.height = canvas.height;
  const land = terrain.getContext('2d');
  const riverCells = new Uint8Array(cols * rows);
  // 墨层只存深浅,纸色与墨色在这里给:换一套配色不必重新烘焙。默认值就是作画时用的那一套。
  const paperTone = [231,232,220], inkTone = [36,37,34];
  const rgb = (color, alpha = 1) => `rgba(${color[0]},${color[1]},${color[2]},${alpha})`;
  const mix = (from, to, t) => from.map((value, i) => Math.round(value + (to[i] - value) * t));
  const light = color => .3*color[0] + .59*color[1] + .11*color[2];
  const paperLight = light(paperTone), inkSpan = paperLight - light(inkTone);
  // 晨昏只换纸墨的冷暖并在天际染一层霞光;夜里反过来,深纸浅墨。
  const twilight = {
    dawn: {paper: [239,227,214], ink: [59,53,49], glow: [241,176,146], sun: [217,116,74]},
    dusk: {paper: [233,211,177], ink: [58,42,36], glow: [214,127,75], sun: [196,79,44]}
  };
  // 四季:纸墨略偏一点冷暖,再加一种点缀色(桃花、荷叶、红叶、雪)。构图和笔触不动。
  const seasons = {
    spring: {paper: [233,235,221], ink: [38,50,38], accent: [212,122,134]},
    summer: {paper: [229,234,219], ink: [26,42,34], accent: [88,134,98]},
    autumn: {paper: [236,230,215], ink: [50,39,30], accent: [188,82,44]},
    winter: {paper: [231,235,235], ink: [40,45,53], accent: [249,250,247], nightAccent: [206,215,228]}
  };
  const horizon = 392;
  let scene = {phase: 'day', elevation: 50, day: .4, night: 0, moon: .5};
  let palette = {paper: paperTone, ink: inkTone, seal: '#a34335', signal: '#aa8c61', low: 0};
  let inkSource = null;
  const tints = new Map();
  function applyScene() {
    scene = sceneNow();
    tints.clear();
    const season = seasons[scene.season], power = season ? scene.strength || 0 : 0;
    const tag = {season: scene.season, power, accent: season && (scene.phase === 'night' && season.nightAccent || season.accent)};
    if (scene.phase === 'night') {
      palette = {paper: [20,24,27], ink: [198,203,188], seal: '#cd5c4a', signal: '#f7ca80', low: 0, night: true, ...tag};
      return;
    }
    // 当季的纸墨:power 为 0 时就是作画时那一套。
    const basePaper = power ? mix(paperTone, season.paper, power) : paperTone, baseInk = power ? mix(inkTone, season.ink, power) : inkTone;
    // low:太阳越低越接近晨昏那套配色,高过约 12 度就是纯白天。
    const low = 1 - Math.max(0, Math.min(1, (scene.elevation - 2) / 10));
    const tone = twilight[scene.day < .5 ? 'dawn' : 'dusk'];
    palette = low === 0 ? {paper: basePaper, ink: baseInk, seal: '#a34335', signal: '#aa8c61', low, ...tag}
      : {paper: mix(basePaper, tone.paper, low), ink: mix(baseInk, tone.ink, low), seal: '#a34335', signal: '#aa8c61', low, tone, dawn: scene.day < .5, ...tag};
  }
  // 动画层的颜色都是照默认纸墨配的:按它的深浅换算到当前配色。
  function tint(hex) {
    if (palette.ink === inkTone) return hex;
    let value = tints.get(hex);
    if (!value) {
      const depth = Math.max(0, Math.min(1, (paperLight - light([1,3,5].map(i => parseInt(hex.slice(i, i+2), 16)))) / inkSpan));
      tints.set(hex, value = rgb(mix(palette.paper, palette.ink, depth)));
    }
    return value;
  }
  const sealX = canvas.width-40, sealY = 142;
  const backdrop = document.createElement('canvas');
  backdrop.width = canvas.width; backdrop.height = canvas.height;
  const stage = backdrop.getContext('2d');
  let paused = true, elapsed = 0, previousTime = null, frame = null;
  let lastPaint = -100, sceneChecked = performance.now();
  // 换景时旧画面淡出:先把当时的画面存一张。
  const before = document.createElement('canvas');
  before.width = canvas.width; before.height = canvas.height;
  let turned = -1e9, lanterns = [];
  function noise(x, y) {
    const value = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
    return value - Math.floor(value);
  }
  function reliefNoise(x, y) {
    const ix = Math.floor(x), iy = Math.floor(y);
    const dx = x - ix, dy = y - iy;
    const sx = dx * dx * (3 - 2 * dx), sy = dy * dy * (3 - 2 * dy);
    const top = noise(ix, iy) * (1 - sx) + noise(ix + 1, iy) * sx;
    const bottom = noise(ix, iy + 1) * (1 - sx) + noise(ix + 1, iy + 1) * sx;
    return top * (1 - sy) + bottom * sy;
  }
  const riverCurves = [
    [[46,45],[46,51],[31,56],[35,63]],
    [[35,63],[39,70],[58,74],[61,80]],
    [[61,80],[70,91],[47,103],[-16,100]]
  ];
  const bankCurves = [
    [
      [[45.85,45],[46,50],[40,54.2],[34,56]],
      [[34,56],[28,57.8],[24.7,60.1],[28.3,63.1]],
      [[28.3,63.1],[31.9,66.1],[37,69.4],[43.2,74.9]],
      [[43.2,74.9],[49.4,80.4],[51,83.9],[42.5,85.6]],
      [[42.5,85.6],[30.5,88],[9,94],[-16,96]]
    ],
    [
      [[46.15,45],[46,53],[40.5,55],[42.5,62]],
      [[42.5,62],[44.5,68],[58,70],[68.8,74.4]],
      [[68.8,74.4],[81,78],[83.2,85],[82,89.6]],
      [[82,89.6],[80,93],[71,99],[61.8,100.3]],
      [[61.8,100.3],[43.4,102.9],[15,107],[-16,106]]
    ]
  ];
  const banks = bankCurves.map(curves => {
    const points = [];
    curves.forEach((curve, segment) => {
      for (let step = segment ? 1 : 0; step <= 16; step++) {
        const t = step / 16, s = 1-t;
        points.push([s*s*s*curve[0][0]+3*s*s*t*curve[1][0]+3*s*t*t*curve[2][0]+t*t*t*curve[3][0], s*s*s*curve[0][1]+3*s*s*t*curve[1][1]+3*s*t*t*curve[2][1]+t*t*t*curve[3][1]]);
      }
    });
    return points;
  });
  const riverOutline = [...banks[0], ...banks[1].slice().reverse()];
  const riverPath = [];
  for (let segment = 0; segment < riverCurves.length; segment++) {
    const points = riverCurves[segment];
    for (let step = segment ? 1 : 0; step <= 24; step++) {
      const t = step / 24, s = 1 - t;
      const x = s*s*s*points[0][0] + 3*s*s*t*points[1][0] + 3*s*t*t*points[2][0] + t*t*t*points[3][0];
      const y = s*s*s*points[0][1] + 3*s*s*t*points[1][1] + 3*s*t*t*points[2][1] + t*t*t*points[3][1];
      const width = segment === 0 ? .15 + t*t*3.85 : segment === 1 ? 4 + (1 - Math.cos(t * Math.PI)) * 4.5 : 13 + Math.sin(t * Math.PI) * 3 - t * 7.2;
      const previous = riverPath[riverPath.length - 1];
      const length = previous ? previous.length + Math.hypot((x-previous.x)*unitX, (y-previous.y)*unitY) : 0;
      riverPath.push({x, y, width, length, progress:(segment + t) / 3});
    }
  }
  const flowLength = riverPath[riverPath.length - 1].length;
  function riverAt(x, y) {
    let closest = {distance:Infinity, side:0, progress:0};
    for (let side = 0; side < banks.length; side++) {
      const bank = banks[side];
      for (let i = 1; i < bank.length; i++) {
        const [ax, ay] = bank[i - 1], [bx, by] = bank[i];
        const dx = bx-ax, dy = by-ay;
        const t = Math.max(0, Math.min(1, ((x-ax)*dx + (y-ay)*dy) / (dx*dx + dy*dy)));
        const distance = Math.hypot(x-ax-dx*t, y-ay-dy*t);
        if (distance < closest.distance) closest = {distance, side:side === 0 ? 1 : -1, progress:(i-1+t)/(bank.length-1)};
      }
    }
    if (insidePeak(x, y, riverOutline)) closest.distance *= -1;
    return closest;
  }
  const distantPeaks = [[0,36],[2,28],[4,26],[6,20],[9,18],[12,19],[15,24],[18,21],[20,16],[23,14],[25,18],[28,22],[30,17],[32,14],[34,5],[36,3],[39,7],[40,13],[43,16],[46,13],[48,17],[51,19],[53,12],[56,10],[59,11],[62,15],[64,19],[68,16],[72,10],[75,9],[79,14],[82,18],[84,14],[86,12],[89,17],[91,20],[95,15],[96,8],[99,13],[104,10],[108,9],[110,10],[110,50],[0,50]].map(([x,y]) => [x,28+y*.48]);
  const distantRanges = [
    [[0,14],[4,9],[6,2],[9,0],[12,4],[14,11],[17,8],[19,1],[22,-1],[24,3],[26,7],[29,4],[31,-5],[33,-7],[36,-5],[38,2],[40,6],[43,0],[45,-2],[48,1],[49,6],[52,9],[55,4],[57,-4],[60,-7],[62,-3],[64,3],[68,6],[71,2],[74,-3],[76,-1],[79,5],[81,8],[84,3],[86,0],[89,4],[91,7],[94,2],[96,-2],[99,1],[101,7],[104,3],[107,1],[110,6],[110,38],[0,38]],
    [[0,0],[3,-4],[6,-7],[8,-5],[10,-1],[13,-5],[15,-11],[18,-13],[20,-10],[22,-3],[25,-6],[27,-8],[29,-5],[32,-1],[35,-5],[37,-10],[40,-12],[42,-8],[44,-2],[47,-5],[50,-14],[53,-17],[56,-13],[58,-6],[60,-3],[63,-7],[66,-12],[69,-10],[71,-5],[74,-2],[77,-6],[79,-11],[82,-13],[84,-9],[87,-4],[90,-6],[93,-11],[96,-14],[98,-10],[101,-5],[104,-8],[106,-12],[110,-9],[110,24],[0,24]]
  ].map((points, range) => points.map(([x,y]) => [x,range ? 23+y*.33 : 26+y*.42]));
  // 云:几团椭圆并成一朵,平底。puffs 每项是 [列, 行, 横半径, 纵半径],以字符格计。
  const clouds = [
    {x:5,y:-20,base:9,puffs:[[8,7,7,3.2],[17,5,8,4.6],[27,6,8,3.8],[35,7.5,6,2.6]]},
    {x:42,y:-33,base:14,puffs:[[8,11.5,7,3.2],[16,8,8,6],[25,9.5,8,5],[31,12,5,2.6]]},
    {x:66,y:-25,base:7,puffs:[[6,5,5,2.6],[12,3.8,5,3.4],[16,5.5,3.6,2]]},
    {x:80,y:-18,base:7,puffs:[[7,5.5,6,2.4],[16,4,8,3.6],[26,5,7,3],[32,6,4,1.8]]}
  ];
  function cloudMarks(cloud) {
    // 不勾轮廓:越靠云心横向笔触越密,往外散成点,边界淡出。
    const width = Math.max(...cloud.puffs.map(([cx,,rx]) => cx+rx))+3, marks = [];
    for (let row = -2; row <= cloud.base; row++) for (let col = -3; col < width; col++) {
      const core = Math.max(...cloud.puffs.map(([cx,cy,rx,ry]) => 1 - Math.pow((col-cx)/(rx+1.5),2) - Math.pow((row-cy)/(ry+1),2)));
      if (core <= 0) continue;
      const body = core * (.55 + .45*(row+2)/(cloud.base+2));
      if (noise(col+cloud.x,row+cloud.y+50) > body * .62) continue;
      const pick = noise(col+7,row+cloud.x);
      marks.push([col,row,body < .28 ? '.' : pick < .5 ? '-' : pick < .72 ? '~' : pick < .88 ? '_' : ':',body < .45]);
    }
    return marks;
  }
  const middlePeaks = [
    [[0,42],[1,32],[3,29],[3,24],[5,20],[7,20],[9,24],[11,25],[12,31],[13,38],[13,43],[6,45]],
    [[16,40],[17,34],[18,27],[20,25],[21,22],[24,21],[25,26],[27,29],[28,37],[29,43],[23,46],[17,44]],
    [[44,44],[45,33],[48,29],[48,22],[50,19],[52,19],[54,23],[55,29],[58,32],[59,41],[57,48],[48,49]],
    [[86,45],[87,34],[89,31],[90,22],[92,18],[94,20],[96,28],[98,27],[100,32],[101,41],[102,47],[95,48]],
    [[102,43],[103,29],[105,26],[106,21],[108,19],[110,22],[112,31],[113,42],[108,48]]
  ].map((points, group) => points.map(([x,y]) => [x,25+(y-[15,12,16,14,18][group])*.65]));
  const leftPeaks = [
    [[3,55],[4,48],[5,38],[6,34],[8,28],[10,26],[13,29],[15,30],[17,34],[17,40],[19,43],[19,48],[20,52],[18,55],[12,57],[7,56]],
    [[23,52],[23,43],[25,39],[26,33],[28,30],[29,25],[32,21],[35,20],[38,23],[39,28],[39,34],[41,34],[43,38],[44,43],[45,48],[44,53],[40,54],[34,54],[30,53]]
  ];
  const rightPeak = [[57,65],[56,60],[58,57],[59,51],[61,49],[61,44],[64,40],[64,33],[66,30],[70,29],[70,25],[73,22],[77,21],[79,24],[80,30],[82,31],[82,36],[85,40],[85,45],[86,47],[86,55],[87,58],[89,59],[89,63],[92,64],[90,67],[83,67],[79,65],[74,66],[70,65],[64,67],[60,66]];
  // Curved terraces and buildings sit on the same receding ground plane.
  const villageSlant = .006;
  function villageProject(x, depth, height=0) {
    const perspective=1/(1+depth);
    return [46+(x-46)*perspective,45+(55-height)*perspective];
  }
  function fieldPoint(u,depth) {
    return villageProject(-15+u*17,.5+depth*.2+u*17*villageSlant+.025*Math.sin(u*Math.PI));
  }
  const fieldBeds = [[0,.46],[.54,1]].flatMap(([u0,u1]) =>
    [[0,.7],[.84,1.65]].map(([d0,d1]) => ({u0,u1,d0,d1}))
  );
  const fieldRow = (u0,u1,depth) => Array.from({length:9},(_,i) => fieldPoint(u0+(u1-u0)*i/8,depth));
  const farmPlots = fieldBeds.map(({u0,u1,d0,d1}) => [
    ...fieldRow(u0,u1,d0),...fieldRow(u0,u1,d1).reverse()
  ]);
  // Raised timber floor, open posts, an overhanging pitched roof and gable.
  function drawFarmhouse(x, depth, color) {
    const project=([u,v,h]) => {
      const size=.55;
      const [px,py]=villageProject(x+u*size,depth+(v+u*villageSlant)*size,h*size);
      return [px*unitX,sceneTop+py*unitY];
    };
    const line=(a,b,mark) => {
      const [ax,ay]=project(a),[bx,by]=project(b),dx=bx-ax,dy=by-ay;
      const steps=Math.ceil(Math.max(Math.abs(dx)/3,Math.abs(dy)/4));
      const char=mark || (Math.abs(dx)<2 ? '|' : Math.abs(dy)<2 ? '_' : dx*dy>0 ? '\\' : '/');
      for(let i=0;i<=steps;i++) land.fillText(char,Math.round((ax+dx*i/steps)/3)*3,Math.round((ay+dy*i/steps)/4)*4);
    };
    land.save();land.font=face(600, 5);
    const silhouette=[[-1,-.04,9],[-1,.135,14],[9,.135,14],[9,.3,9],[8,.25,4],[8,0,4],[0,0,4]];
    land.fillStyle=paper;land.beginPath();
    silhouette.forEach((point,i)=>{const [px,py]=project(point);if(i) land.lineTo(px,py);else land.moveTo(px,py);});
    land.closePath();land.fill();land.fillStyle=color;
    line([-1,-.04,9],[-1,.135,14]);line([-1,.135,14],[9,.135,14]);
    line([9,.135,14],[9,.3,9]);line([9,.3,9],[9,-.04,9]);
    line([9,-.04,9],[-1,-.04,9]);line([9,.135,14],[9,-.04,9]);
    for(let u=1;u<9;u+=2) line([u,.135,14],[u,-.04,9],'/');
    line([0,0,9],[0,0,4]);line([8,0,9],[8,0,4]);line([8,.25,9],[8,.25,4]);
    line([0,0,4],[8,0,4]);line([8,0,4],[8,.25,4]);
    line([3,0,7],[5,0,7]);line([3,0,7],[3,0,4]);line([5,0,7],[5,0,4]);
    line([1,0,7],[2,0,7]);line([1,0,7],[1,0,6]);
    line([8,.09,7],[8,.18,7]);line([8,.09,7],[8,.09,6]);
    line([0,-.04,5],[8,-.04,5]);
    [0,3,8].forEach(u=>line([u,0,4],[u,0,0],'|'));
    line([8,.25,4],[8,.25,0],'|');line([0,0,0],[3,0,4],'/');
    for(let step=0;step<3;step++) line([3,-.06-step*.03,3-step],[5,-.06-step*.03,3-step],'_');
    land.restore();
  }
  const oxRider = [
    '          /\\             ',
    '         /__\\            ',
    '          o              ',
    '         /|__            ',
    '   \\_/ __/| _\\____        ',
    '   (o )HH#H#H#H#H#H\\     ',
    '    \\_/H#H#H#H#H#H# )    ',
    '       \\H#H#H#H#H_/ /    ',
    '        ||     ||   \'    ',
    '        ||     ||        '
  ];
  function drawVillageFigure(ctx, lines, x, y, scale, color) {
    ctx.font = face(600, 8*scale);
    ctx.fillStyle = rgb(palette.paper);
    lines.forEach((line,row) => {
      const first = line.search(/\S/), last = line.trimEnd().length;
      if (first < 0) return;
      ctx.fillRect(Math.round(x+(first*4-1)*scale),Math.round(y+(row*5-1)*scale),(last-first)*4*scale+2,7*scale);
    });
    ctx.fillStyle = color;
    lines.forEach((line,row) => [...line].forEach((char,col) => {
      if (char === ' ') return;
      const px = Math.round(x+col*4*scale), py = Math.round(y+row*5*scale);
      ctx.fillText(char,px,py);
    }));
  }
  function insidePeak(x, y, points) {
    let inside = false;
    for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
      const [xi, yi] = points[i], [xj, yj] = points[j];
      if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) inside = !inside;
    }
    return inside;
  }
  function mountainLayer(x, y) {
    const edge = (reliefNoise(x * .6, y * .5) - .5) * 1.2;
    if (insidePeak(x + edge, y, rightPeak)) return 3;
    if (leftPeaks.some(points => insidePeak(x + edge, y, points))) return 2;
    if (middlePeaks.some(points => insidePeak(x + edge, y, points))) return 1.5;
    if (insidePeak(x, y, distantPeaks)) return 1;
    if (insidePeak(x, y, distantRanges[0])) return .65;
    return insidePeak(x, y, distantRanges[1]) ? .3 : 0;
  }
  function glyph(ctx, char, x, y, color) {
    ctx.fillStyle = color;
    ctx.fillText(char, Math.round(x * cellWidth), Math.round(y * cellHeight));
  }
  function drawGridLetter(ctx, pattern, x, y, step, color) {
    ctx.font = face(700, step*2);
    ctx.fillStyle = color;
    pattern.forEach((row,iy) => [...row].forEach((cell,ix) => {
      if (cell === '1') ctx.fillText('#',Math.round(x+ix*step),Math.round(y+iy*step));
    }));
  }
  function drawSeal(ctx, color) {
    const sealFrame = Array.from({length:20},(_,row) => row === 0 || row === 19 ? '1'.repeat(20) : '1'+'0'.repeat(18)+'1');
    ctx.save();
    ctx.textBaseline = 'top';
    ctx.translate(sealX,sealY);
    ctx.scale(26/60,26/60);
    drawGridLetter(ctx,sealFrame,0,0,3,color);
    drawGridLetter(ctx,sealLetters.D,6,6,3,color);
    drawGridLetter(ctx,sealLetters.L,33,6,3,color);
    ctx.restore();
  }
  // 把画在纸色上的山水换算成透明底的墨层:透明度是墨的深浅,颜色反推到叠回纸上与原画一致。
  function toInkLayer() {
    const image = land.getImageData(0, 0, terrain.width, terrain.height), data = image.data;
    for (let p = 0; p < data.length; p += 4) {
      const depth = Math.max(0, Math.min(1, (paperLight - light([data[p],data[p+1],data[p+2]])) / inkSpan));
      if (depth < .01) { data[p+3] = 0; continue; }
      for (let k = 0; k < 3; k++) data[p+k] = Math.max(0, Math.min(255, Math.round((data[p+k] - paperTone[k]*(1-depth)) / depth)));
      data[p+3] = Math.round(depth*255);
    }
    land.putImageData(image, 0, 0);
  }
  // 墨层叠到纸色上,得到每帧要先铺的底图。配色不是默认那套时,墨迹统一染成新墨色,印章单独重盖。
  function composeBackdrop(inkLayer) {
    const width = backdrop.width, height = backdrop.height;
    inkSource = inkLayer;
    stage.globalCompositeOperation = 'source-over';
    stage.clearRect(0, 0, width, height);
    stage.drawImage(inkLayer, 0, 0);
    if (palette.ink !== inkTone) {
      stage.globalCompositeOperation = 'source-in';
      stage.fillStyle = rgb(palette.ink); stage.fillRect(0, 0, width, height);
      stage.globalCompositeOperation = 'source-over';
      stage.clearRect(sealX-1, sealY-1, 28, 28);
      drawSeal(stage, palette.seal);
    }
    drawSeason(stage);
    if (palette.night) {
      // 夜里墨是亮的,近岸那片浓墨会反成一大块亮面压过山和渔火:越靠下越压暗。
      const fade = stage.createLinearGradient(0, 840, 0, 1060);
      fade.addColorStop(0, 'rgba(0,0,0,0)'); fade.addColorStop(1, 'rgba(0,0,0,.72)');
      stage.globalCompositeOperation = 'destination-out';
      stage.fillStyle = fade; stage.fillRect(0, 840, width, height - 840);
      stage.globalCompositeOperation = 'source-over';
    }
    if (palette.dawn) {
      // 晨雾:山脚再淡一层。
      const mist = stage.createLinearGradient(0, 520, 0, 660);
      mist.addColorStop(0, rgb(palette.paper, 0)); mist.addColorStop(.5, rgb(palette.paper, .6 * palette.low)); mist.addColorStop(1, rgb(palette.paper, 0));
      stage.fillStyle = mist; stage.fillRect(0, 520, width, 140);
    }
    // 以下都垫在墨层之下,后画的在更底下:日月星 → 光晕 → 霞光 → 纸。山和云会挡住日月。
    stage.globalCompositeOperation = 'destination-over';
    drawSky(stage);
    if (palette.low) {
      // 钟形过渡:直线升降会在最亮处折出一道硬边。
      const glow = stage.createLinearGradient(0, 120, 0, 560);
      for (let k = 0; k <= 24; k++) {
        const u = k / 24;
        glow.addColorStop(u, rgb(palette.tone.glow, .62 * palette.low * Math.exp(-Math.pow((u - .6) / .23, 2)) * Math.min(1, u / .12, (1 - u) / .1)));
      }
      stage.fillStyle = glow; stage.fillRect(0, 120, width, 440);
    }
    stage.fillStyle = rgb(palette.paper); stage.fillRect(0, 0, width, height);
    stage.globalCompositeOperation = 'source-over';
  }
  // 当季点缀落在哪:只按山形和河岸取点,每季算一次。每项是 [x, y, 两个 0..1 的随机数],冬天的 x、y 是字符格。
  const spotCache = {};
  function seasonSpots(name) {
    if (spotCache[name]) return spotCache[name];
    const spots = spotCache[name] = [];
    if (name === 'winter') {
      // 雪只积在峰顶:离山脊越远越稀,山腰以下不落,免得沿着山形围出一圈边。
      for (let i = 0; i < 9000; i++) {
        const x = Math.floor(noise(i, 301) * cols), y = Math.floor((sceneTop + (16 + noise(i, 307) * 26) * unitY) / cellHeight);
        const sx = x * cellWidth / unitX, sy = (y * cellHeight - sceneTop) / unitY, layer = mountainLayer(sx, sy);
        if (layer < 1.5 || sy > (layer === 3 ? 41 : layer === 2 ? 39 : 37)) continue;
        const cap = mountainLayer(sx, sy - 1.3) < layer ? 1 : mountainLayer(sx, sy - 2.8) < layer ? .6 : mountainLayer(sx, sy - 4.6) < layer ? .28 : 0;
        if (cap) spots.push([x, y, cap, noise(i, 313)]);
      }
    } else if (name === 'summer') {
      // 荷叶贴着近处的水边。
      for (let i = 0; i < 900; i++) {
        const sx = noise(i, 321) * 72, sy = 78 + noise(i, 323) * 26, reach = riverAt(sx, sy).distance;
        if (reach > -.5 || reach < -3.4 || Math.pow((sx - 44) / 9, 2) + Math.pow((sy - 88) / 11, 2) < 1) continue;
        spots.push([sx * unitX, sceneTop + sy * unitY, noise(i, 327), noise(i, 329)]);
      }
    } else {
      // 花和红叶成丛地长在近山的坡上,岸边零星几株。
      const shift = name === 'autumn' ? 40 : 0;
      for (let i = 0; i < 2600; i++) {
        const sx = noise(i, 331) * 110, sy = 24 + noise(i, 333) * 44;
        if (reliefNoise(sx * .3 + shift, sy * .3) < .54 || mountainLayer(sx, sy) < 1.5) continue;
        spots.push([sx * unitX, sceneTop + sy * unitY, noise(i, 337), noise(i, 339)]);
      }
      for (let i = 0; i < 500; i++) {
        const sx = noise(i, 341) * 110, sy = 66 + noise(i, 343) * 30, reach = riverAt(sx, sy).distance;
        if (reach < 2.5 || reach > 9 || reliefNoise(sx * .4 + shift, sy * .4) < .58 || mountainLayer(sx, sy) > 1) continue;
        spots.push([sx * unitX, sceneTop + sy * unitY, noise(i, 347), .4 + .6 * noise(i, 349)]);
      }
    }
    return spots;
  }
  function drawSeason(ctx) {
    const name = palette.season, power = palette.power;
    if (!power) return;
    ctx.font = face(700, 8); ctx.textBaseline = 'top';
    for (const [x, y, a, b] of seasonSpots(name)) {
      if (name === 'winter') {
        if (b > power * a) continue;
        ctx.fillStyle = rgb(palette.accent, palette.night ? .34 : .92);
        ctx.fillRect(x * cellWidth, y * cellHeight, cellWidth, cellHeight);
        continue;
      }
      if (b > power * (name === 'summer' ? .5 : .8)) continue;
      const bloom = name === 'summer' && a < .1;
      ctx.fillStyle = rgb(bloom ? seasons.spring.accent : palette.accent, bloom ? 1 : .55 + .45 * a);
      ctx.fillText(name === 'summer' ? (bloom ? '*' : a < .6 ? 'o' : '@') : a < .45 ? '*' : a < .75 ? '+' : ':', Math.round(x / cellWidth) * cellWidth, Math.round(y / cellHeight) * cellHeight);
    }
  }
  // 星星只落在没有云和题字的天空里。
  function clearSky(x, y) {
    return y < 356 && !(x > 895 && y < 190) && !(x > 20 && x < 265 && y > 90 && y < 180) && !(x > 355 && x < 565 && y < 120)
      && !(x > 565 && x < 695 && y > 65 && y < 130) && !(x > 690 && x < 895 && y > 110 && y < 180);
  }
  function drawHalo(ctx, x, y, radius, color, alpha) {
    const halo = ctx.createRadialGradient(x, y, 0, x, y, radius);
    halo.addColorStop(0, rgb(color, alpha)); halo.addColorStop(1, rgb(color, 0));
    ctx.fillStyle = halo; ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  }
  // 日月都是一团字符,不勾圈:pick 按离圆心的远近(0 圆心,1 边缘)给出字符,不画就返回空。
  function drawDisc(ctx, cx, cy, radius, color, pick) {
    ctx.font = face(700, 9); ctx.textBaseline = 'top'; ctx.fillStyle = color;
    for (let y = Math.round((cy - radius) / cellHeight) * cellHeight; y <= cy + radius && y < horizon; y += cellHeight) {
      for (let x = Math.round((cx - radius) / cellWidth) * cellWidth; x <= cx + radius; x += cellWidth) {
        const reach = Math.hypot(x - cx, y - cy) / radius;
        const char = reach <= 1 ? pick(reach, x, y) : null;
        if (char) ctx.fillText(char, x, y);
      }
    }
  }
  function drawSky(ctx) {
    if (palette.night) {
      const radius = 31, mx = 150 + 640 * scene.night, my = horizon - 24 - Math.sin(Math.PI * scene.night) * 230;
      const cream = [239,232,198], edge = Math.cos(2 * Math.PI * scene.moon);
      // 明暗界线是个椭圆:上半月亮右边,下半月亮左边。
      drawDisc(ctx, mx, my, radius, rgb(cream), (reach, x, y) => {
        const u = (x - mx) / radius, limit = edge * Math.sqrt(Math.max(0, 1 - Math.pow((y - my) / radius, 2)));
        if (scene.moon < .5 ? u <= limit : u >= -limit) return null;
        return noise(x, y) < .22 ? '+' : '#';
      });
      const bright = 1 - Math.abs(edge + 1) / 2;
      drawHalo(ctx, mx, my, 120, cream, .08 + .18 * bright);
      ctx.font = face(700, 9);
      for (let i = 0; i < 130 - 70 * bright; i++) {
        const x = Math.round(noise(i, 3) * canvas.width / cellWidth) * cellWidth, y = Math.round(noise(i, 5) * 356 / cellHeight) * cellHeight;
        if (!clearSky(x, y) || Math.hypot(x - mx, y - my) < 76) continue;
        const kind = noise(i, 9);
        ctx.fillStyle = rgb(palette.ink, .28 + noise(i, 13) * .6);
        ctx.fillText(kind < .7 ? '.' : kind < .92 ? '+' : '*', x, y);
      }
      return;
    }
    const low = palette.low, sx = 150 + 640 * scene.day, sy = horizon - Math.sin(Math.PI * scene.day) * 250;
    const color = low ? mix([201,158,84], palette.tone.sun, low) : [201,158,84];
    // 高处是一团淡点,越近地平线越实,落日带横纹。
    drawDisc(ctx, sx, sy, 30 + 16 * low, rgb(color), (reach, x, y) => {
      if (low > .5) {
        const row = Math.round((y - sy) / cellHeight);
        return palette.dawn ? (reach > .82 ? '*' : '+') : row > 1 && row % 3 === 0 ? null : reach > .86 ? '=' : '#';
      }
      return noise(x, y) < (1 - reach) * 1.5 + .12 + low * .5 ? (reach < .5 ? '+' : '.') : null;
    });
    if (low) drawHalo(ctx, sx, sy, 170, palette.tone.glow, .5 * low);
  }
  const titleLetters = {
    '山':['0000001000000','0000001000000','0100001000010','0100001000010','0100001000010','0100001000010','0100001000010','0100001000010','0100001000010','0100001000010','0100001000010','0111111111110','0000000000000'],
    '海':['1000001000000','0100011111111','0000100000000','1000011111100','0100010000100','0000010100100','0001111111111','0000010100100','0010010000100','0100011111100','1000010000100','1000001111110','0000000000100'],
    '寻':['0111111111100','0000000000100','0011111111100','0000000000100','0111111111100','0000000010000','1111111111111','0000000010000','0010000010000','0001000010000','0000000010000','0000000010000','0000001110000'],
    '讯':['0100011111100','0010000000100','0000000100100','1110000100100','0010000100100','0010011111100','0010000100100','0010000100100','0010000100100','0010000100100','0011000100110','0010100100011','0000000100000']
  };
  const sealLetters = {
    D: ['11111100','11111110','11000111',...Array(10).fill('11000011'),'11000111','11111110','11111100'],
    L: [...Array(14).fill('11000000'),'11111111','11111111']
  };
  function buildTerrain() {
    land.fillStyle = paper; land.fillRect(0, 0, terrain.width, terrain.height);
    land.font = face(500, 8); land.textBaseline = 'top';
    // 先把每格属于哪层山算好:勾山脊轮廓要看邻格,现算会多出几倍的多边形判断。
    // Float64:下面用 layer === .3 这类比较,单精度存不准 .3 和 .65。
    const layers = new Float64Array(cols * rows);
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) layers[y * cols + x] = mountainLayer(x * cellWidth / unitX, (y * cellHeight - sceneTop) / unitY);
    // 每格在所属山体这一行里的横向位置(0 靠左缘,1 靠右缘),用来分受光面与背光面。
    const across = new Float32Array(cols * rows);
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols;) {
      let end = x;
      while (end + 1 < cols && layers[y * cols + end + 1] === layers[y * cols + x]) end++;
      for (let k = x; k <= end; k++) across[y * cols + k] = end > x ? (k - x) / (end - x) : .5;
      x = end + 1;
    }
    const reliefAt = (sx, sy) => reliefNoise(sx * .14, sy * .18) * .68 + reliefNoise(sx * .39 + 21, sy * .43) * .32;
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const sx = x * cellWidth / unitX, sy = (y * cellHeight - sceneTop) / unitY;
        const random = noise(x, y), layer = layers[y * cols + x];
        const near = Math.max(0, Math.min(1, (sy - 24) / 120));
        const relief = reliefAt(sx, sy);
        // 光从左上来:山体右半背光,笔触更密更重;再叠一点起伏,免得明暗交界是一条直线。
        const turn = Math.max(0, Math.min(1, (across[y * cols + x] - .15) / .7));
        const shadeSide = Math.max(0, Math.min(1, turn * turn * (3 - 2 * turn) * .85 + .1 - (reliefAt(sx + 1.2, sy + .6) - reliefAt(sx - 1.2, sy - .6)) * 2.2));
        const depth = layer === .3 ? .26 : layer === .65 ? .43 : layer === 1 ? .56 : layer === 1.5 ? .67 : layer === 2 ? .83 : 1;
        const baseY = layer === .3 ? 32 : layer === .65 ? 43 : layer === 1 ? 53 : layer === 1.5 ? 47 : layer === 2 ? 56 : 68;
        const mistHeight = (reliefNoise(sx*.06+layer*7,sy*.025)-.5)*(layer <= 1 ? 8 : 4);
        const footHeight = layer >= 2 ? 22 : layer === 1.5 ? 15 : layer === 1 ? 16 : 11;
        const footPosition = Math.max(0, Math.min(1, (baseY-sy+mistHeight)/footHeight));
        const foot = footPosition*footPosition*(3-2*footPosition);
        const valleyMist = layer <= 1 ? Math.max(0, 1-Math.abs(sy-31-reliefNoise(sx*.055,7)*10)/7)*.6 : 0;
        const footGround = layer < 2 && sy > 45 && sy < 85 ? Math.max(...[4,8,12,16].map(offset => mountainLayer(sx,sy-offset) >= 2 ? 1-offset/20 : 0)) : 0;
        const tone = Math.min(1, depth * (.82 + relief*.18) * foot * (1-valleyMist*.4) * (layer > 1 ? .7 + .4*shadeSide : .82 + .3*shadeSide));
        const mountainColor = `rgb(${Math.round(231-207*tone)},${Math.round(232-205*tone)},${Math.round(220-193*tone)})`;
        const river = riverAt(sx, sy);
        const shore = .8;
        const edge = (reliefNoise(sx * .5, sy * .35) - .5) * .8;
        const distance = edge - river.distance;
        const water = layer > 1 || sy <= 45 ? 0 : Math.max(0, Math.min(1, (distance + shore) / (2 * shore)));
        const floodWidth = 3 + near * 4 + (river.side > 0 && river.progress > .55 ? 4 : 1.5);
        const bankFade = layer > 1 ? 1 : Math.max(0, Math.min(1, -distance / (floodWidth + 10)));
        const flood = layer > 1 || sy <= 51 ? 0 : Math.max(0, Math.min(1, (distance + floodWidth) / floodWidth)) * (1 - water);
        const isWater = noise(x + 137, y + 67) < water;
        const isFlood = !isWater && noise(x + 79, y + 191) < flood;
        riverCells[y * cols + x] = isWater ? 1 : 0;
        if (isWater) {
          const rippleX = sx + (reliefNoise(sx * .8, sy * .6) - .5) * 1.8;
          const reflectedPeak = sy > 67 && sy < 103 && insidePeak(rippleX, 134 - sy, rightPeak) || sy > 57 && sy < 80 && leftPeaks.some(points => insidePeak(rippleX, 114 - sy, points));
          const cluster = reliefNoise(sx * .45, sy * .22);
          const density = (.025 + near * .025 + (reflectedPeak ? .04 : 0)) * (.3 + cluster);
          const boatSpace = Math.pow((sx - 44) / 8, 2) + Math.pow((sy - 88) / 10, 2) < 1;
          if (!boatSpace && noise(y + 41, x + 23) < density) {
            const mark = noise(y,x) < .8 ? '.:,\''[Math.floor(noise(x+9,y+11)*4)] : '|/\\'[Math.floor(noise(x+23,y+7)*3)];
            glyph(land, reflectedPeak && noise(x+5,y+3) < .6 ? '|' : mark, x, y, reflectedPeak ? '#7d8672' : '#a0a68f');
          }
          continue;
        }
        if (layer < 2 && sy > 55 && river.distance >= 0 && river.distance < 2.3) {
          if (noise(y + 41, x + 23) < .6) glyph(land, ':/\\,'[Math.floor(noise(y, x)*4)], x, y, '#8d9a82');
          continue;
        }
        if (isFlood) {
          if (noise(y + 41, x + 23) < .18 + bankFade * .3) glyph(land, ':.,/\\'[Math.floor(noise(y, x) * 5)], x, y, bankFade > .65 ? '#858e78' : '#a1a890');
          continue;
        }
        if (farmPlots.some(points => insidePeak(sx,sy,points))) {
          if (random < .1) glyph(land, ',', x, y, '#a4ab95');
          continue;
        }
        if (!layer && sy < 54 && !water) continue;
        let char;
        const texture = reliefNoise(sx*.52 + sy*.09,sy*.16);
        if (layer && layer <= 1) {
          char = random < .2 ? ':' : layer === 1 && shadeSide > .72 ? '|' : texture > .5 ? '/' : '\\';
        }
        else if (layer > 1) {
          const seam = reliefNoise(sx*.8 + sy*.08,sy*.08);
          char = shadeSide > .7 ? (layer > 1.5 && noise(x+3,y+11) < .22 ? '#' : seam < .55 ? '|' : '\\')
            : shadeSide > .38 ? (seam < .4 ? '|' : texture > .5 ? '/' : '\\')
            : noise(x+3,y+11) < .3 ? ':' : texture > .45 ? '/' : '.';
        }
        else char = random < .18 ? ':' : texture > .58 ? '/' : texture < .38 ? '\\' : '|';
        const darkness = (layer && layer <= 1) || sy <= 47 ? 0 : Math.max(0, Math.min(1, (near*.85 + .18 - relief)*1.7)) * bankFade * bankFade * (layer > 1 ? foot*foot : 1-footGround*.9);
        const density = layer ? (layer === .3 ? .28 : layer === .65 ? .42 : layer === 1 ? .58 : .68 + depth*.3) * (.65 + texture*.35) * (.08 + foot*.92) * (1-valleyMist) : (.3 + near * .68 + (relief - .5) * .18) * (.35 + bankFade * .65) * (1-footGround*.3);
        const gx = x + (noise(y, x) - .5) * .2, gy = y + (random - .5) * .12;
        if (layer) {
          land.font = layer >= 2 ? face(650, 8) : face(500, 8);
          // 不勾边线:山靠笔触疏密立起来,边界自然淡出。
          const rim = Math.min(1, Math.min(across[y * cols + x], 1 - across[y * cols + x]) / .16);
          if (random < density * (layer > 1 ? (.68 + .42*shadeSide) * (.3 + .7*rim) : 1)) glyph(land, char, gx, gy, mountainColor);
          land.font = face(500, 8);
          continue;
        }
        if (darkness > .1) {
          const shade = Math.max(0, Math.min(1, (darkness-.35)/.65));
          const pixel = noise(x+31,y+73) < shade*shade*(3-2*shade);
          if (pixel) {
            land.fillStyle = ink;
            land.fillRect(x * cellWidth, y * cellHeight, cellWidth, cellHeight);
          } else if (random < .55 + darkness*.4) {
            const gray = Math.round(159-darkness*118);
            const mark = darkness > .4 ? '#' : darkness > .22 ? '+' : char;
            glyph(land, mark, gx, gy, `rgb(${gray},${gray+2},${gray-7})`);
          }
          if (pixel && texture > .38 && random > .58) glyph(land, char, gx, gy, paper);
        } else if (random < density) {
          const groundTone = bankFade < .8 ? .38 : relief > .55 ? .92 : .7;
          const tone = groundTone*(1-footGround*.75);
          glyph(land, footGround > .25 ? ':;/.'[Math.floor(random*4)] : char, gx, gy, `rgb(${Math.round(231-207*tone)},${Math.round(232-205*tone)},${Math.round(220-193*tone)})`);
        }
      }
    }
    land.font = face(550, 9);
    for (const cloud of clouds) {
      for (const [col,row,char,soft] of cloudMarks(cloud)) {
        glyph(land, char, cloud.x*unitX/cellWidth+col, (sceneTop+cloud.y*unitY)/cellHeight+row, soft ? '#a9ad9e' : '#7f8674');
      }
    }
    land.font = face(500, 8);
    const stones = [['1'],['11'],['01','11'],['011','111','110'],['0110','1111','1110']];
    for (let i = 0; i < 150; i++) {
      const sx = noise(i,83)*110, sy = 58+noise(i,117)*58;
      const river = riverAt(sx,sy);
      const near = Math.max(0, Math.min(1, (sy-24)/120));
      const floodWidth = 3+near*4+(river.side > 0 && river.progress > .55 ? 4 : 1.5);
      if (river.distance < 2 || river.distance > floodWidth+5 || mountainLayer(sx,sy) > 1) continue;
      const stone = stones[Math.floor(Math.pow(noise(i,139),1.7)*stones.length)];
      const gx = Math.round(sx*unitX/cellWidth), gy = Math.round((sceneTop+sy*unitY)/cellHeight);
      stone.forEach((row,y) => [...row].forEach((char,x) => {
        if (char !== '1') return;
        const px = gx+x, py = gy+y;
        if (px < 0 || px >= cols || py < 0 || py >= rows || riverCells[py*cols+px]) return;
        if (riverAt(px*cellWidth/unitX,(py*cellHeight-sceneTop)/unitY).distance < 1) return;
        const neighbors = [stone[y-1]?.[x],stone[y+1]?.[x],stone[y][x-1],stone[y][x+1]].filter(value => value === '1').length;
        const core = stone.length === 1 ? noise(i,167) > .7 : neighbors >= 3 && noise(i+x,y+173) > .3;
        if (core) {
          land.fillStyle = ink;
          land.fillRect(px*cellWidth+1,py*cellHeight+1,3,4);
        } else glyph(land,neighbors > 1 ? '#' : ':',px,py,neighbors > 1 ? '#747c69' : '#979e8b');
      }));
    }
    const fieldPaths = [
      ...farmPlots.map(points => [...points,points[0]]),
      ...fieldBeds.flatMap(({u0,u1,d0,d1}) => [.33,.67].map(t => fieldRow(u0+.025,u1-.025,d0+(d1-d0)*t))),
      [[0,91],[7,88.6],[16,86.8],[29,84.2]],
      [[92,99],[82,111],[64,124],[36,138]],
      [[111,113],[84,115],[70,108]],
      [[108,134],[89,127],[64,124],[51,116]],
      [[36,138],[53,130],[74,136],[95,145]],
      [[5,147],[30,132],[47,133]],
      [[72,142],[80,132],[86,116],[99,108]]
    ];
    for (const [pathIndex,points] of fieldPaths.entries()) {
      const villageField = pathIndex < farmPlots.length+fieldBeds.length*2;
      for (let i = 1; i < points.length; i++) {
        const [ax, ay] = points[i - 1], [bx, by] = points[i];
        const steps = Math.ceil(Math.max(Math.abs(bx - ax) * unitX / cellWidth, Math.abs(by - ay) * unitY / cellHeight));
        for (let step = 0; step <= steps; step++) {
          const t = step / steps, x = ax + (bx - ax) * t, y = ay + (by - ay) * t;
          const river = riverAt(x, y);
          if ((y > 103 || y > 71 && y < 93) && river.distance > 2) {
            const slope=(by-ay)/(bx-ax || .01);
            const gx=x*unitX/cellWidth,gy=(sceneTop+y*unitY)/cellHeight;
            if (villageField && (step === 0 && i > 1 || (Math.round(gx)+Math.round(gy))%3 === 0)) continue;
            const mark = villageField && Math.abs(slope)<.35 ? '_' : slope>0 ? '\\' : '/';
            glyph(land, step % 4 === 0 ? ':' : mark, gx, gy, villageField ? '#929d83' : y < 93 ? '#879479' : '#c7c9b9');
          }
        }
      }
    }
    drawFarmhouse(-78,2.4,'#87917a');
    drawFarmhouse(-32,1.2,'#65715b');
    const inscriptionRight = canvas.width-14;
    [...'山海寻讯'].forEach((char,i) => drawGridLetter(land,titleLetters[char],inscriptionRight-26,14+i*30,2,'#59634f'));
    drawSeal(land,'#a34335');
    toInkLayer();
  }
  const boat = [
    '        |                ',
    '     ___|____            ',
    '    /---|-----\\          ',
    '   /----|------\\         ',
    '   |----|-------|        ',
    '   |----|-------|        ',
    '   \\----|------/         ',
    '    \\___|_____/          ',
    '        |         \\      ',
    '   ____ |          \\__   ',
    '  /____\\|_____________/  ',
    '  \\__________________/   '
  ];
  function paint(time) {
    const seconds = time / 1000;
    context.drawImage(backdrop, 0, 0);
    context.font = face(550, 9); context.textBaseline = 'top';
    for (let i = 0; i < 120; i++) {
      const distance = (noise(i, 17) * flowLength + seconds * (3 + noise(i, 29) * 2)) % flowLength;
      let index = 1;
      while (riverPath[index].length < distance) index++;
      const a = riverPath[index - 1], b = riverPath[index];
      const t = (distance - a.length) / (b.length - a.length);
      const width = a.width + (b.width-a.width)*t;
      const dx = b.x-a.x, dy = b.y-a.y, length = Math.hypot(dx,dy);
      const lane = (noise(i, 11) - .5) * 1.55;
      const sx = a.x + dx*t - dy/length*lane*width;
      const sy = a.y + dy*t + dx/length*lane*width;
      if (Math.pow((sx - 44) / 8, 2) + Math.pow((sy - 88) / 10, 2) < 1) continue;
      const vx = dx*unitX, vy = dy*unitY, speed = Math.hypot(vx,vy);
      const kind = noise(i,7), count = kind < .52 ? 1 : kind < .84 ? 2 : 4;
      const gap = 9+noise(i,37)*5;
      const line = Math.abs(vx) > Math.abs(vy)*1.7 ? (noise(i,41) < .35 ? '_' : '-') : Math.abs(vy) > Math.abs(vx)*1.7 ? '|' : vx*vy > 0 ? '\\' : '/';
      for (let step = 0; step < count; step++) {
        if (count === 4 && step === 2) continue;
        const offset = (noise(i,step+43)-.5)*4;
        const px = Math.round(sx*unitX-vx/speed*step*gap-vy/speed*offset);
        const py = Math.round(sceneTop+sy*unitY-vy/speed*step*gap+vx/speed*offset);
        const x = Math.floor(px/cellWidth), y = Math.floor(py/cellHeight);
        if (x < 0 || x >= cols || y < 0 || y >= rows || !riverCells[y*cols+x]) continue;
        if (Math.pow((px/unitX-44)/8,2) + Math.pow(((py-sceneTop)/unitY-88)/10,2) < 1) continue;
        const isLine = count > 1 && step === 0;
        context.fillStyle = sy < 62 ? tint('#969e88') : isLine ? tint('#7b8570') : noise(i,step+53) > .88 ? tint('#505b46') : tint('#707b65');
        context.fillText(isLine ? line : '.:,\''[Math.floor(noise(i,step+13)*4)],px,py);
      }
    }
    const riderX = 16+9*Math.sin(seconds/36), headingRight = Math.cos(seconds/36) > 0;
    const riderY = sceneTop+(90-riderX*.2)*unitY-30;
    context.save();
    context.translate(riderX*unitX+(headingRight ? 30 : -30),Math.round(riderY));
    context.scale(headingRight ? -1 : 1,1);
    const gait = Math.floor(seconds*2.8)%4;
    const legs = [
      ['        ||     /\\        ', '        /\\     ||        '],
      ['        /\\     ||        ', '       /  \\    ||        '],
      ['        ||     \\/        ', '        ||     /\\        '],
      ['        \\/     ||        ', '        ||    /  \\       ']
    ];
    const rider = oxRider.map(line => line.padEnd(27,' ').split(''));
    rider[8] = legs[gait][0].padEnd(27,' ').split('');
    rider[9] = legs[gait][1].padEnd(27,' ').split('');
    for (let row=7;row<10;row++) for (let col=21;col<27;col++) rider[row][col]=' ';
    const tail = Math.sin(seconds*2);
    rider[7][21] = tail > .3 ? '/' : tail < -.3 ? '\\' : '|';
    rider[8][tail > .3 ? 22 : tail < -.3 ? 20 : 21] = tail > .3 ? "'" : tail < -.3 ? ',' : '|';
    drawVillageFigure(context,rider.map(row=>row.join('')),0,Math.sin(seconds*2.8)*.4,.6,tint('#515d47'));
    context.restore();
    const boatX = 44 * unitX + Math.sin(seconds * Math.PI / 14) * 4;
    const boatY = sceneTop + 92 * unitY - 11 * 4 + Math.sin(seconds * 1.4);
    if (palette.night) {
      // 入夜:几颗星明灭,农舍一格窗灯,船头渔火带一道水面倒影。都垫在船的下面。
      const warm = [244,191,116];
      context.font = face(700, 9);
      for (let i = 0; i < 26; i++) {
        const x = Math.round(noise(i, 203) * canvas.width / cellWidth) * cellWidth, y = Math.round(noise(i, 207) * 356 / cellHeight) * cellHeight;
        if (!clearSky(x, y)) continue;
        context.fillStyle = rgb(palette.ink, .5 + .5 * Math.sin(seconds * (.5 + noise(i, 211)) + i));
        context.fillText(noise(i, 213) < .6 ? '+' : '*', x, y);
      }
      drawHalo(context, 109, 716, 22, warm, .5);
      context.font = face(700, 7);
      context.fillStyle = rgb(warm); context.fillText('#', 106, 712);
      drawHalo(context, Math.round(boatX - 11), Math.round(boatY + 38), 54, warm, .38 + .06 * Math.sin(seconds * 1.7));
      for (let k = 0; k < 6; k++) {
        context.fillStyle = rgb(warm, .7 - k * .1);
        context.fillText(k % 2 ? ':' : '.', Math.round(boatX - 13 + (k % 2 ? 2 : -1) + Math.sin(seconds * 1.3 + k) * 1.5), Math.round(boatY + 56 + k * 7));
      }
    }
    context.font = face(500, 6);
    context.fillStyle = tint('#a1a793');
    context.fillText('. - .', Math.round(boatX - 12), Math.round(boatY + 51));
    context.fillText('.   .', Math.round(boatX - 10), Math.round(boatY + 58));
    context.font = face(600, 6);
    boat.forEach((row, y) => [...row].forEach((char, x) => {
      if (char === ' ') return;
      context.fillStyle = y > 9 ? tint('#4c493f') : char === '-' ? tint('#a2a695') : tint('#42483d');
      context.fillText(char, Math.round(boatX + (x - 12) * 3.2), Math.round(boatY + y * 4));
    }));
    context.fillStyle = palette.signal;
    context.fillText('*', Math.round(boatX - 13), Math.round(boatY + 35));
    const cycle = seconds % 14;
    const pulse = cycle > 9 && cycle < 12 ? Math.sin((cycle - 9) * Math.PI / 3) : 0;
    if (pulse > 0) {
      context.globalAlpha = pulse;
      const point = riverPath[12];
      const x = point.x * unitX, y = sceneTop + point.y * unitY;
      context.fillStyle = palette.signal;
      context.fillText('*', Math.round(x - 2), Math.round(y - 2));
      context.globalAlpha = 1;
    }
    if (palette.power) paintSeason(seconds);
    paintLanterns(seconds);
    const since = (performance.now() - turned) / 900;
    if (since < 1) { context.globalAlpha = 1 - since * since * (3 - 2 * since); context.drawImage(before, 0, 0); context.globalAlpha = 1; }
  }
  // 河灯:落在水上,顺着河往下漂,越近越大,漂到近岸就灭了。
  function paintLanterns(seconds) {
    const warm = palette.night ? [255,196,112] : palette.low > .5 ? [214,96,42] : [196,92,46];
    lanterns = lanterns.filter(l => l.at + (seconds - l.since) * 26 < flowLength * .93);
    for (const l of lanterns) {
      const distance = l.at + (seconds - l.since) * 26;
      let index = 1;
      while (index < riverPath.length - 1 && riverPath[index].length < distance) index++;
      const a = riverPath[index-1], b = riverPath[index], t = (distance - a.length) / (b.length - a.length);
      const dx = b.x-a.x, dy = b.y-a.y, long = Math.hypot(dx,dy), width = a.width + (b.width-a.width)*t;
      const x = (a.x + dx*t - dy/long*l.lane*width) * unitX + Math.sin(seconds*.9 + l.at) * 2, y = sceneTop + (a.y + dy*t + dx/long*l.lane*width) * unitY;
      const near = Math.max(0, Math.min(1, (y - 560) / 460)), left = Math.min(1, (flowLength*.93 - distance) / 90, (seconds - l.since) * 2);
      context.globalAlpha = left;
      drawHalo(context, x, y, 14 + near*26, warm, palette.night ? .55 : .3);
      context.font = face(700, 7 + near*5); context.fillStyle = rgb(warm);
      if (near > .35) { context.fillText('/#\\', x - 6 - near*3, y - 9 - near*3); context.fillText('\\_/', x - 6 - near*3, y - 3); } else context.fillText('#', x - 2, y - 5);
      context.fillStyle = rgb(warm, .5); context.fillText(Math.floor(seconds*2) % 2 ? ':' : '.', x - 1, y + 6 + near*3);
      context.globalAlpha = 1;
    }
  }
  // 飘落的东西(花瓣、落叶、雪):各自匀速下落,带一点横风和左右摆。
  function drift(seconds, count, chars, color, fall, wind, sway) {
    const span = canvas.height + 40, wide = canvas.width + 40;
    for (let i = 0; i < count; i++) {
      const y = (noise(i, 401) * span + seconds * fall * (.6 + noise(i, 403) * .8)) % span - 20;
      const x = (((noise(i, 407) * wide + seconds * wind * (.5 + noise(i, 411)) + Math.sin(seconds * (.3 + noise(i, 409) * .5) + i) * sway) % wide) + wide) % wide - 20;
      if (x > 890 && y < 195) continue;
      context.fillStyle = typeof color === 'function' ? color(y) : color;
      context.fillText(chars[i % chars.length], Math.round(x), Math.round(y));
    }
  }
  function paintSeason(seconds) {
    const name = palette.season, power = palette.power, accent = palette.accent;
    context.font = face(700, 8);
    if (name === 'spring') drift(seconds, Math.round(16 * power), "'.,*", rgb(accent, .9), 14, 9, 9);
    else if (name === 'winter') {
      // 白天的雪在浅纸上要靠灰度显出来,落到近岸浓墨上才是白的。
      const gray = rgb(mix(palette.paper, palette.ink, .42)), white = rgb(palette.paper);
      drift(seconds, Math.round(90 * power), ".*.'", palette.night ? rgb(accent, .8) : y => y > 880 ? white : gray, 22, 6, 6);
    } else if (name === 'autumn') {
      drift(seconds, Math.round(14 * power), ",'~.", rgb(accent, .9), 18, -13, 12);
      if (!palette.night && power > .4) {
        // 一行雁,慢慢横过山前的天空。
        const lead = (seconds * 5) % (canvas.width + 320) - 160, height = 268 + Math.sin(seconds / 9) * 8;
        context.fillStyle = tint('#6f7765');
        for (let k = -3; k <= 4; k++) context.fillText(Math.floor(seconds * 1.6 + k * .7) % 3 ? 'v' : '-', Math.round(lead - Math.abs(k) * 11), Math.round(height + k * 6));
      }
    } else if (palette.night) {
      // 夏夜岸边的萤火。
      for (let i = 0; i < Math.round(10 * power); i++) {
        const glow = Math.sin(seconds * (.7 + noise(i, 421)) + i * 2);
        if (glow < 0) continue;
        context.fillStyle = rgb([206,226,120], glow);
        context.fillText(noise(i, 423) < .5 ? '.' : '*', Math.round(60 + noise(i, 425) * 620 + Math.sin(seconds * .21 + i) * 14), Math.round(650 + noise(i, 427) * 230 + Math.cos(seconds * .17 + i * 3) * 9));
      }
    }
  }
  function tick(now) {
    if (paused || document.hidden) { frame = null; previousTime = null; return; }
    if (previousTime !== null) elapsed += Math.min(now - previousTime, 100);
    previousTime = now;
    // 每分钟看一次太阳走到哪了:日月挪位置,到了晨昏或入夜就换配色。
    if (now - sceneChecked > 60000) { sceneChecked = now; applyScene(); if (inkSource) composeBackdrop(inkSource); }
    if (elapsed - lastPaint >= 100) { paint(elapsed); lastPaint = elapsed; }
    frame = requestAnimationFrame(tick);
  }
  function sync(run) {
    paused = !run;
    if (frame !== null) cancelAnimationFrame(frame);
    frame = null; previousTime = null;
    if (run) frame = requestAnimationFrame(tick);
  }
  function useBaked() {
    if (!base || !river || river.cols !== cols || river.rows !== rows) return Promise.reject();
    // 不用 decode():标签页在后台时它迟迟不兑现,动画层就一直起不来。
    const loaded = base.complete && base.naturalWidth ? Promise.resolve() : new Promise((resolve, reject) => {
      base.addEventListener('load', resolve, {once: true});
      base.addEventListener('error', reject, {once: true});
    });
    return loaded.then(() => {
      if (base.naturalWidth !== canvas.width || base.naturalHeight !== canvas.height) throw new Error('size');
      const bits = atob(river.bits);
      for (let i = 0; i < riverCells.length; i++) riverCells[i] = bits.charCodeAt(i >> 3) >> (i & 7) & 1;
      composeBackdrop(base);
    });
  }
  // 只等动画层要用的等宽字体,不等整页所有字体。
  const fontReady = document.fonts.load(face(500, 8)).catch(() => {});
  applyScene();
  const ready = useBaked().catch(() => fontReady.then(() => { buildTerrain(); composeBackdrop(terrain); })).then(() => fontReady).then(() => paint(0));
  return {
    ready,
    /** 纸色与墨色,给四周的页面用 */
    tones: () => ({ paper: palette.paper, ink: palette.ink, night: !!palette.night, low: palette.low || 0, glow: palette.tone && palette.tone.glow }),
    /** 换时辰或季节之后重铺底图,旧画面淡出 */
    turn(fade = true) {
      before.getContext('2d').drawImage(canvas, 0, 0);
      turned = fade ? performance.now() : -1e9;
      applyScene();
      if (inkSource) { composeBackdrop(inkSource); paint(elapsed); }
    },
    run: sync,
    water: (px, py) => { const sy = (py - sceneTop) / unitY; return sy >= 50 && riverAt(px / unitX, sy).distance <= 1; },
    /** 在画上这一点放一盏河灯;不在水上就返回 false */
    lantern(px, py) {
      const sx = px / unitX, sy = (py - sceneTop) / unitY;
      if (riverAt(sx, sy).distance > 1 || sy < 50) return false;
      let best = riverPath[0], far = 1e9;
      riverPath.forEach((p, i) => { const d = Math.hypot((p.x-sx)*unitX, (p.y-sy)*unitY); if (i && d < far) { far = d; best = p; } });
      const i = riverPath.indexOf(best), a = riverPath[i-1], dx = best.x-a.x, dy = best.y-a.y, long = Math.hypot(dx,dy);
      const side = (-(sx-best.x)*dy + (sy-best.y)*dx) / long / best.width;
      lanterns.push({at: best.length, lane: Math.max(-.8, Math.min(.8, side)), since: elapsed/1000});
      return true;
    },
    baked: () => ({ terrain, riverCells, cols, rows })
  };
}
