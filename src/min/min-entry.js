// Photo: north arcade, a rising path under its second bay, and a bank of
// foliage. Dates and dimensions of the planting are not surveyed.
import { LOW, GARAGE, MIN_PIERS, MIN_LINK } from '../grounds/terrain.js';
import { PI, half, TAU, rand, pick, surface, noisify, seededLayout } from '../engine/kit.js';
import { cloud } from '../people/uniform-pattern.js';

export function northernEntry(k, plants) {
  const { local, box, put, wall, board, pole, mat, stick, contact } = k;
  local(0, LOW, 0, 0, () => {
    // Sloped flower bank under the adjoining arches. Preserve an open apron
    // behind the north basket and the path to the eastern stair.
    // The early photograph shows open arches. The anniversary and the
    // later-photo comparison share the same removable planting and its colliders.
    k.detailLayer('bank', () => {
      // Keep the stone edge and the radius of a walker clear of both routes.
      const left = GARAGE.motorX + GARAGE.lane / 2 + 0.35,
        right = MIN_PIERS.at(-3) - .02,
        center = (left + right) / 2,
        w = right - left,
        z = GARAGE.door + 1.22,
        top = 2.115,
        foot = 0.181,
        run = 2.195;
      const alpha = Math.atan2(top - foot, run);
      const lenSlope = Math.hypot(top - foot, run);
      let leaves;
      const texture = surface(1536, 304, (c, w, h) => {
        c.fillStyle = '#722b23';
        c.fillRect(0, 0, w, h);
        // The planted motif has a detached dot and a long upswept tail, as
        // photographed in 2019. Use a fixed contour on every phone, with
        // both parts planted green. It is wider than the printed jacket mark.
        c.save();
        c.translate(w*.337,h*.071);
        c.scale((w*.367)/456,(h*.842)/284);
        cloud(c,0,0,456,'#45873b','#428039');
        c.restore();
        const pixels = leaves = c.getImageData(0, 0, w, h).data;
        for (let j = 0; j < 19624; j++) {
          const x = Math.floor(rand(0, w)),
            y = Math.floor(rand(0, h));
          const index = 4 * (y * w + x);
          const green = pixels[index + 1] > pixels[index];
          c.fillStyle = green
            ? pick(['#529646','#46813c','#336930','#6f9e40'])
            : pick(['#662825', '#81352a', '#a84434', '#86312a', '#ac4439', '#63322c']);
          c.beginPath();
          c.ellipse(x, y, rand(2, 6), rand(1, 3.8), rand(-1, 2.7), 0, TAU);
          c.fill();
        }
        noisify(c, w, h, 14);
      });
      seededLayout(197204, () => easternBed(k, texture));
      put('box', center, (top + foot) / 2 - 0.075, z, w, 0.157, lenSlope, 0x756249, mat.granite, [alpha, 0, 0]);
      board(center, (top + foot) / 2 + 0.067, z, w, lenSlope, texture, [-half + alpha, 0, 0]);
      wall(center, z, w, run, 0.002, top + 0.158);
      for (let side of [-1, 1]) {
        const endX = center + (w / 2) * side;
        for (let j = 0; j < 16; j++) {
          const t = (j + 0.5) / 16,
            hh = foot + (top - foot) * t;
          box(endX, hh * 0.5, z + run * (0.5 - t), 0.107, hh, run / 16 + 0.005, 0x875b42, mat.brick, false);
        }
        put('box', endX, (top + foot) / 2 + 0.031, z, 0.139, 0.117, lenSlope + 0.124, 0xc6b6a3, mat.granite, [
          alpha,
          0,
          0,
        ]);
      }
      box(center, 0.106, z + run / 2, w, 0.191, 0.181, 0xa28d73, mat.granite);
      for (let i = 0; i < 68; i++) {
        const xx = center - w / 2 + 0.142 + (i * (w - 0.284)) / 67;
        put(
          'ball2',
          xx,
          top + rand(-0.078, 0.022),
          z - run * 0.493,
          0.211,
          0.159,
          0.24,
          pick([0x82322e, 0x903928, 0x78362c]),
          mat.base,
          rand(0, PI),
          false,
        );
        put(
          'ball',
          xx,
          0.186,
          z + run * 0.526,
          0.184,
          0.136,
          0.239,
          pick([0x516c2d, 0x718942]),
          mat.base,
          rand(0, PI),
          false,
        );
        put(
          'plane',
          xx,
          0.294,
          z + run * 0.538,
          0.441,
          0.338,
          1,
          pick([0x548348, 0x779331, 0xa3b34a]),
          mat.foliage,
          [-0.327, rand(-0.769, 0.824), 0],
          false,
        );
      }
      // Give the inset the same small raised leaves as its red surround.
      seededLayout(24611,()=>{
        for(let i=0;i<1490;i++){
          const u=rand(.332,.715),v=rand(.057,.935);
          const p=4*(Math.floor(v*304)*1536+Math.floor(u*1536));
          if (leaves[p+1]<=leaves[p])continue;
          const xx=center+(u-.5)*w;
          put('plane',xx,foot+(top-foot)*(1-v)+.097,z+run*(v-.5)+.071,
              rand(.064,.144),rand(.082,.157),1,pick([0x50883a,0x699535,0x448d36,0x387031]),
              mat.foliage,[-half+alpha+rand(-.15,.16),rand(-.16,.16),rand(-1,1)],false);
        }
      });
      for (let j = 0; j < 193; j++) {
        const t = rand(0.093, 0.94),
          offset = rand(-1, 1),
          xx = center + offset * (w / 2 - 0.11);
        const px=4*(Math.floor(304*(1-t))*1536+Math.floor(768*(1+offset)));
        const inset=leaves[px+1]>leaves[px];
        if (Math.abs(offset) < 1.422 / 7.589) continue;
        put(
          'plane',
          xx,
          foot + (top - foot) * t + 0.103,
          z + run * (0.5 - t),
          inset ? rand(.068,.13) : rand(0.18, 0.435),
          inset?rand(.073,.145):rand(0.231, 0.439),
          1,
          inset ? pick([0x528f31,0x488539]) : pick([0xa5322b, 0x8f392c, 0x6e2929, 0xac4438]),
          mat.foliage,
          [-0.74, rand(-0.342, 0.342), rand(-0.38, 0.38)],
          false,
        );
      }
    });
  });
}

// The court photo shows red planting up to the last pier, stopping
// short of the grille. Keep a separate passage to the bike ramp behind.
function easternBed(k, texture) {
  const {box,put,wall,board,mat}=k;
  const left=MIN_PIERS.at(-2), right=MIN_LINK.gateX-.786;
  const width=right-left, cx=(right+left)/2, run=1.364;
  const low=.132, high=2.183, back=GARAGE.door+.691;
  const z=back+run/2, tilt=Math.atan2(high-low,run);
  const length=Math.hypot(high-low,run);
  const leaves=surface(640,224,(g,w,h)=>{
    const src=texture.image;
    for(let j=0;j<2;j++)g.drawImage(src,src.width*6/1536,0,src.width*386/1536,src.height,j*w/2,0,w/2,h);
    for(let row=1;row<17;row++){
      const y=h*row/17;
      g.fillStyle='#46111988';
      g.fillRect(0,y,w,2.1);
      for(let i=0;i<248;i++){
        g.beginPath();
        g.ellipse(rand(0,w),y+rand(-5,1.7),rand(1.2,4.4),rand(.85,2.6),rand(0,PI),0,TAU);
        g.fillStyle=pick(['#c9373d','#981f26','#c52435','#cc4d43','#961336']);
        g.fill();
      }
    }
  });
  board(cx,(high+low)/2,z,width,length,leaves,[-half+tilt,0,0],{emissive:0x3a1015});
  put('box',cx,(high+low)/2-.064,z-.041,width,.119,length,0x6c4839,mat.granite,[tilt,0,0]);
  box(cx,high/2,back-.03,width,high,.124,0x7e5b4c,mat.brick,false);
  wall(cx,z-.041,width+.061,run+.166,0,high+.079);
  for(const x of [left,right])for(let j=0;j<12;j++){
    const h=low+(high-low)*(1-(j+.5)/12);
    box(x,h/2,back+run*(j+.5)/12,.102,h,run/12+.006,0x805244,mat.brick,false);
  }
  box(cx,.077,back+run,width+.152,.154,.168,0xad9e87,mat.granite);
  for(let i=0;i<148;i++){
    const u=rand(.015,.987), v=i<48?rand(.955,.995):rand(.05,.964);
    put('plane',left+width*u,low+v*(high-low)+.01,back+run*(1-v)+.032,
      rand(.117,.265),rand(.094,.138),1,pick([0xce3939,0xbb2635,0xd23943,0xae2636]),
      mat.foliage,[tilt-half+rand(-.186,.186),rand(-.17,.17),rand(-.35,.35)],false);
  }
}
