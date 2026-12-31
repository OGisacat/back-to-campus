import { courtSurface, seededLayout, noisify } from '../engine/kit.js';
import { textures } from '../engine/finish.js';

// Estimate in the campus axes from the roof lines, centre circle and
// eastern pair of semicircles. The southern baseline is partly under trees.
export const hardCourt = Object.freeze({
  left: -34.2, right: -.76, top: -73.9, bottom: -42.15,
  fullX: -24.35, halfX: -8.49, north: -69.93, south: -43.17,
  practiceSouth: -50.01, width: 15, radius: 6.75,
});

// The rim is 19.3 cm in front of the model's backboard origin.
const rimOffset = .193;
const backboard = 1.575 - rimOffset;
const { fullX, halfX, north, south, practiceSouth } = hardCourt;
export const paintedHoops = [
  [fullX, north + backboard, 0],
  [fullX, south - backboard, Math.PI],
  [halfX, north + backboard, 0],
  [halfX, practiceSouth - backboard, Math.PI],
];

// One plan, in world metres, for the map and the court texture. The two
// practice areas have no common midline and no transverse rectangle.
export function paintNorthCourt(g, mini = false) {
  const { left, right, top, bottom, width, radius } = hardCourt;
  const red = mini ? '#aa5140' : '#b35a47';
  const green = mini ? '#397765' : '#427a6a';
  const line = '#f8f2d7';
  const weight = mini ? .28 : .078;
  const mid = (north + south) / 2;
  function rect(x,z,w,h,fill,outline = false) {
    g.fillStyle = fill;
    g.fillRect(x,z,w,h);
    if (outline) g.strokeRect(x,z,w,h);
  }
  function circle(x,z,r,fill) {
    g.beginPath();
    g.arc(x,z,r,0,2*Math.PI);
    if (fill) { g.fillStyle = fill; g.fill(); }
    g.stroke();
  }
  g.save();
  g.strokeStyle = line;
  g.lineWidth = weight;
  rect(left,top,right-left,bottom-top,red);
  rect(fullX-width/2,north,width,south-north,green,true);
  rect(fullX-width/2,mid-weight/2,width,weight,line);
  circle(fullX,mid,1.8,red);
  for (const [index, [x,z,yaw]] of paintedHoops.entries()) {
    g.save();
    g.translate(x,z);
    g.rotate(yaw);
    g.translate(0,rimOffset);
    // Both arcs are centred on the actual rims. A short straight line
    // joins either end of each arc to its baseline.
    g.beginPath();
    g.moveTo(radius,-1.575);
    g.arc(0,0,radius,0,Math.PI);
    g.lineTo(-radius,-1.575);
    if (index >= 2) {
      g.closePath();
      g.fillStyle = green;
      g.fill();
    }
    g.stroke();
    rect(-2.45,-1.575,4.9,5.8,red,true);
    if (!mini) {
      g.beginPath();
      g.arc(0,4.225,1.8,0,Math.PI);
      g.stroke();
      g.setLineDash([.34,.19]);
      g.beginPath();
      g.arc(0,4.225,1.8,Math.PI,2*Math.PI);
      g.stroke();
      g.setLineDash([]);
      g.beginPath();
      g.arc(0,0,1.25,0,Math.PI);
      g.stroke();
      for (const side of [-1,1]) for (let i=0;i<4;i++)
        rect(side*2.52-.111,-.425+.91*i,.222,.067,line);
    }
    g.restore();
  }
  g.restore();
}

export function resurfacedCourt(ext, paving) {
  const { x0, x1, z0, z1 } = ext;
  const { left, right, top, bottom } = hardCourt;
  return seededLayout(201609, () => courtSurface(1792, Math.round(1792*(z1-z0)/(x1-x0)), (g,w,h) => {
    // Start on bare concrete so no old hoop or chalk outline shows
    // through the wider pedestrian strip along the west wing.
    paving(g,w,h);
    paintNorthCourt(g);
    g.save();
    g.beginPath();
    g.rect(left,top,right-left,bottom-top);
    g.clip();
    g.resetTransform();
    g.globalCompositeOperation = 'multiply';
    g.globalAlpha = .14;
    g.fillStyle = g.createPattern(textures.grit.image,'repeat');
    g.fillRect(0,0,w,h);
    g.restore();
    g.resetTransform();
    noisify(g,w,h,7.25);
  }));
}
