import { DoubleSide } from 'three';
import { PI, half, rand, pick, surface, paintMat } from '../engine/kit.js';

// Behind the kitchen, the 2018 view shows a plain wall. In the 2021
// drill the same wall has flowering shrubs at the west end. Preserve
// the tiled cap and a small stretch of exposed white plaster between them.
export const GARDEN = Object.freeze({ west: 38.16, east: 59.77, z: -68.94, split: 45.37 });

function bambooSpray() {
  return paintMat(surface(256, 256, (g) => {
    g.lineCap = 'round';
    for (let i = 0; i < 23; i++) {
      const x = rand(83, 174), y = rand(50, 137);
      const tip = rand(31, 225), end = rand(26, 161);
      g.beginPath();
      g.moveTo(129, 177);
      g.quadraticCurveTo(x, y-15, tip, end);
      g.strokeStyle = '#616433';
      g.lineWidth = 1.25;
      g.stroke();
      for (let j = 0; j < 8; j++) {
        const t = j/7, u = x+(tip-x)*t, v = y+(end-y)*t;
        const dx = rand(-24, 24), dy = rand(17, 55);
        g.fillStyle = pick(['#537236','#789446','#93aa57','#6a9145','#476739']);
        g.beginPath();
        g.moveTo(u, v);
        g.quadraticCurveTo(u+dx*.55-5, v+dy*.35, u+dx, v+dy);
        g.quadraticCurveTo(u+dx*.4+3, v+dy*.33, u, v);
        g.fill();
      }
    }
  }), { side: DoubleSide, alphaTest: .34 });
}

// Small clusters share one cutout. The backing leaves and the heads are
// separate instances, giving the flower bank depth when viewed from the side.
function flowerHead() {
  return paintMat(surface(128, 128, (g) => {
    for (let i = 0; i < 76; i++) {
      const r = Math.sqrt(1-i/76)*53, a = i*2.4;
      const x = 64+Math.cos(a)*r, y = 64+Math.sin(a)*r*.86;
      const grey = Math.min(255, Math.round(173 + i*.83 - (y-64)*.48 + rand(-18,25)));
      g.fillStyle = 'rgb('+grey+','+grey+','+grey+')';
      for (let l = 0; l < 4; l++) {
        const turn = a+l*half;
        g.beginPath();
        g.ellipse(x+Math.cos(turn)*4, y+Math.sin(turn)*4, 5.3, 3.8, turn, 0, PI*2);
        g.fill();
      }
      g.fillStyle='#efeed9'; g.fillRect(x-1,y-1,2,2);
    }
  }), { side: DoubleSide, alphaTest: .43 });
}

function hydrangeas(k, plants, x0, x1, z) {
  const { box, put, wall, mat } = k;
  const flowers = flowerHead(), span = x1-x0, centre = (x0+x1)/2;
  box(centre, .245, z, span, .468, .92, 0x817769, mat.granite);
  box(centre, .494, z, span+.075, .095, 1.01, 0x968573);
  wall(centre, z-.16, span+.132, 1.18, -.02, 1.982).pad=.23;
  // A sloped support and three overlapping tiers sit on the planter.
  // Set the heads on the outer surface, clear of the darker leaf mass.
  put('box',centre,1.098,z-.107,span-.305,1.57,.373,0x475c37,mat.hedge,[.344,0,0],false);
  for (let i = 0; i < 9; i++) {
    const x = x0 + span*(i+.5)/9;
    const slope = .081*Math.sin(.68*i)+rand(-.072,.086);
    for (let level = 0; level < 3; level++) {
      const u = z-.399+.223*level;
      const v = .553+level*.476+slope;
      plants.bush(x, v-.169, u, .627, pick([0x647e3a,0x517742,0x608948]));
      put('plane',x,v+.048,u-.507,1.16,.933,1,
        pick([0x85a949,0x699748,0x7bac4d]),mat.foliage,[rand(-.25,.23),PI+rand(-.295,.31),rand(-.331,.373),'YXZ'],false);
      for (let m = 0; m < 6; m++) {
        const size = rand(.161,.276);
        const xx=x+rand(-.349,.367), yy=v+rand(-.184,.341), zz=u-rand(.524,.723);
        const c=pick([0xfde6db,0xe699da,0xf9f8ea,0xdcdcff,0xbf99f5,0xf1bed7]);
        put('ball',xx,yy,zz+.044,size*.394,size*.359,size*.32,c,mat.base,0,false);
        put('plane',xx,yy,zz,size,size,1,c,flowers,[rand(-.341,.31),PI+rand(-.61,.72),rand(-.51,.51),'YXZ'],false);
      }
    }
  }
}

function bamboo(k, x0, x1, z) {
  const { box, mat, put, stick, wall } = k;
  const spray=bambooSpray(), span=x1-x0, centre=(x0+x1)/2;
  box(centre,.177,z,span,.348,1.019,0x848876,mat.gray);
  box(centre,.352,z,span-.14,.042,.868,0x62533e,mat.granite);
  wall(centre,z,span,1.04,-.02,3.74).pad=.165;
  for(let i=0;i<10;i++) {
    const x=x0+span*(i+.47)/10;
    const height=rand(4.93,6.48);
    for (let n=0;n<3;n++) {
      put('plane',x+rand(-.225,.206),height*(.59+n*.154),z+.155,
        2.432,2.426,1,0x679145,mat.foliage,
        [n*.67-.18,rand(-.6,.63),rand(-.46,.44),'YXZ'],false);
    }
    for(let j=0;j<13;j++) {
      const u=x+rand(-.611,.614), v=z+rand(-.329,.258);
      const dx=rand(-1.449,1.473),dz=rand(-1.232,.872),h=height*rand(.71,1.11);
      stick([u,.324,v],[u+dx,h,v+dz],rand(.012,.028),pick([0x617331,0x6b6c40,0x586632,0x8b8b47]),false,mat.base,false);
      // Show the bare lower culms between the pots. Branches start
      // higher up, spilling over the wall in loose overlapping layers.
      for(let n=0;n<4;n++) {
        const t=.461+n*.173+rand(-.097,.084);
        const px=u+t*dx+rand(-.544,.549), pz=v+t*dz+rand(-.498,.466);
        put('plane',px,.32+(h-.32)*t,pz,rand(1.843,2.78),rand(1.467,2.09),1,
          pick([0xc2d891,0xf3f3b4,0xbee19a,0xefedb4]),spray,
          [rand(-.632,.382),rand(-half,half),rand(-.413,.412),'YXZ'],false);
      }
    }
  }
}

export function eastGarden(k, plants, shrub) {
  const { box, wall, put, mat } = k;
  const { west, east, z, split } = GARDEN;
  const mid=(east+west)/2, width=east-west;
  box(mid,1.023,z,width,2.042,.22,0xeae7db,mat.facade);
  box(mid,.143,z-.06,width+.014,.284,.171,0x958e7f,mat.granite);
  box(mid,2.052,z,width+.173,.118,.456,0x73766a,mat.granite);
  for(let j=0;j<109;j++)
    put('pole',west+.059+(width-.118)*j/108,2.131,z,.132,.477,.132,0x585e53,mat.base,[half,0,0],false);
  for(let j=0;j<22;j++)
    put('ring',west+.269+.358*j,2.381,z,.257,.262,.101,0x787568,mat.base,[0,.573,.023],false);
  // Fill the narrow service gap, including the space behind the tree.
  box(mid,.172,z+1.326,width-.065,.352,2.47,0x706956,mat.granite);
  wall(mid,z+1.23,width,2.721,-.09,2.29).pad=.135;
  box(west+.066,1.052,z+1.263,.15,2.112,2.48,0xd7d2c1,mat.facade);
  box(east-.066,1.052,z+1.263,.15,2.112,2.48,0xd7d2c1,mat.facade);
  hydrangeas(k,plants,west+.108,split-.54,z-.693);
  bamboo(k,split,east-.084,z-.631);
  for(let i=0;i<8;i++)shrub(split+.432+i*1.894,z-1.586+rand(-.153,.075),rand(.772,.978));
  for(let i=0;i<3;i++)shrub(west+.51+2.11*i,z-1.966,rand(.549,.673));
}
