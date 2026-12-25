// Chi tiết bổ sung cho Quảng trường Đại Đoàn Kết, dựng trong cùng buffer với trụ đèn.
// Không cần tải ảnh từ bên ngoài. Các kích thước ngoài số liệu OSM là phỏng dựng.
import { K } from './atlas.js';
import { box, frame, sub, lathe, rect, beam, tri3 } from './meshbuf.js';
import { AX, toW, FIELD, OFFICE, POLE } from './square-layout.js';
import { hash } from '../core/util.js';

function local(W, X, Z) {
  const [x,z] = toW(X,Z);
  return { ...frame(x-AX.x, W.H(x,z), z-AX.z, 0), rx: AX.c, rz: AX.s, nx: -AX.s, nz: AX.c };
}

function flagpole(B, f) {
  const stone = [0xa59083, 0xcbb4a7, 0x903e2a, 0xead8bf];
  for (let i=0; i<4; i++) {
    const w=2.95-i*.34, d=1.94-i*.27;
    box(B,f,-w,w,.14*i-.025,.14*(i+1),-d,d,stone[i],K.GRANITE,'FBLRT',.65,1);
  }
  box(B,f,-.94,.94,.56,1.32,-.84,.84,0x823727,K.GRANITE);
  box(B,f,-1,1,1.32,1.42,-.91,.91,0xe5d1b7,K.GRANITE);
  lathe(B,f,0,0,[[.43,1.42],[.43,1.6],[.24,1.69],[.20,5],[.103,25.8],[.148,25.92],[.05,26.08]],14,0xe5e9ed,K.INOX);
  for (const s of [-1,1]) beam(B,f,[s*.28,1.58,.24],[s*.12,25.76,.1],.013,4,0xb5aca1,K.METAL);
  // Lá cờ hai mặt, chia nhỏ theo chiều gió. UV giữ tỉ lệ sao khi vải uốn.
  const g=sub(f,.13,21.43,0,.36);
  for (let i=0;i<24;i++) for (let j=0;j<5;j++) {
    const u=i/24,v=j/5,x=6*u,y=v*4;
    rect(B,g,[x,y,0],[.25,0,0],[0,.8,0],[u,v,1/24,.2],0xdd1310,K.FLAG);
    rect(B,g,[x+.25,y,0],[-.25,0,0],[0,.8,0],[u+1/24,v,-1/24,.2],0xdd1310,K.FLAG);
  }
}

// Khối nhà kính ở góc trái sau quảng trường nhìn từ sân cỏ.
// Dáng giật cấp, lam dọc xanh và sảnh có mái vươn ra ngoài.
function office(B,f) {
  const white=0xeae9df, blue=0x136882, deep=0x163948;
  box(B,f,-19,19,-1.8,6.2,-9.5,9.5,0x8b8076,K.GRANITE,'FBLRT',.48,1);
  box(B,f,-18,18,6.2,32.1,-8,8,white,K.PLASTER);
  box(B,f,-14,15,32.1,33,-6.5,6,white,K.CEMENT);
  box(B,f,-8,9,33,34,-5,3,0xbbb9ae,K.METAL);
  for (const side of [0,Math.PI]) {
    const g=sub(f,0,0,0,side);
    box(B,g,-15,15,7,30.9,8,8.34,deep,K.ALU);
    for (let j=0;j<7;j++) {
      const y=7+j*3.36;
      for (let i=0;i<15;i++) {
        const x=i*2-15;
        g.seed=i*11+j*7;
        rect(B,g,[x+.06,y+.17,8.38],[1.89,0,0],[0,2.67,0],null,[0x33788a,0x195169,0x255d70,0x3a7585][(i*11+j*3)%4],K.CURTAIN,.9,.65);
      }
      box(B,g,-15,15,y+2.91,y+3.33,8.33,8.46,blue,K.ALU);
    }
    for(let i=-15;i<=15;i+=2) box(B,g,i-.076,i+.076,6.92,31.05,8.33,8.81,i%5===0?white:0x8db5bb,K.ALU);
    for(let j=0;j<3;j++) box(B,g,-19,19,j*3.05+.1,j*3.05+.32,8,9.7,white,K.ALU);
    for(let i=-8;i<=8;i++) rect(B,g,[i*2-1,.58,9.54],[1.86,0,0],[0,5.52,0],null,deep,K.CURTAIN);
    for(const s of [-1,1]) {
      const b=sub(g,s*18.05,0,0,s*Math.PI/2);
      for(let j=0;j<7;j++) box(B,b,-6.4,6.4,7.3+3.38*j,9.34+3.38*j,0,.04,deep,K.CURTAIN);
    }
  }
  box(B,f,-18.3,18.3,31.7,32.3,-8.4,9.1,white,K.ALU,'FBLRTD');
  box(B,f,-9.2,9.2,5.1,5.65,9.5,15.2,white,K.ALU,'FBLRTD');
  box(B,f,-8.9,8.9,5.65,5.8,9.5,15,blue,K.CURTAIN);
  for(const x of [-8,-6,6,8]) lathe(B,f,x,13.8,[[.28,0],[.28,5.12]],8,white,K.MARBLE);
  for(let i=0;i<5;i++) box(B,f,-9,9,-.7,.14*(5-i),9.5+i,10.5+i,0xc8b7a1,K.GRANITE);
}

// Mỗi cụm có cánh hoa nghiêng đón ánh sáng và lá ở dưới.
function flowers(B, f, x, y, z, width, seed, colors) {
  const rnd = (i,k)=>hash(seed,i,k);
  for (let i=0;i<Math.ceil(width*12);i++) {
    const a=x+width*rnd(i,1), b=z+.52*rnd(i,2), h=y+.11+.2*rnd(i,3);
    const r=.064+.076*rnd(i,4), c=colors[i%colors.length];
    const center=[a,h+r*.78,b];
    for(let j=0;j<4;j++) {
      const t=j*1.5708+6*rnd(i,5), sn=Math.sin(t),cs=Math.cos(t);
      const edge=[a+r*cs,h+.01,b+r*sn];
      tri3(B,f,center,[a-r*sn,h+.01,b+r*cs],edge,c,K.PETAL,.85+.14*rnd(i,j));
      tri3(B,f,[a,y-.07,b],[a+r*(cs-sn),h-.072,b+r*(cs+sn)],edge,j%2?0x417313:0x71901e,K.CLOTH,.82);
    }
  }
}

export function squareDetails(W,B,cay,vat,den) {
  const pole=local(W,...POLE);
  flagpole(B,pole);
  office(B,local(W,...OFFICE));
  const [x,z]=toW(...POLE);
  den(x,pole.y+19,z,12,[1,.89,.74],28,[.35,.936,0],.26);
  const f=local(W,0,0);
  for(const s of [-1,1]) {
    // Đai cây cao khép hai vai phù điêu, chừa trục nhìn thẳng.
    for(let i=0;i<11;i++) {
      const X=s*(32+i*2.95), Z=-19+i*2.14;
      cay(X,Z,[2,1,0,3][i%4],1.4+hash(i,s,40)*.54);
    }
    // Cụm cây thấp và vòm cây cao hai bên công viên, thưa dần về mép lối đi.
    for (let i=0; i<30; i++) {
      const X=s*(55+hash(s,i,201)*27), Z=-24+hash(i,s,210)*56;
      cay(X,Z,[6,3,1,2,20][i%5],.9+hash(i,s,211)*.55);
    }
    for (let i=0; i<27; i++) {
      const X=FIELD.center+s*(96+hash(s,i,202)*14);
      const Z=54+hash(s,i,208)*(s>0?78:103);
      cay(X,Z,[0,1,6,1,3,20][i%6],.87+hash(i,s,209)*.58);
    }
    // Giữ hàng cỏ trung tâm thông thoáng, trồng cây về hai biên ngoài sân.
    for(let i=0;i<11;i++) {
      const Z=54+i*8.55, X=FIELD.center+s*(92+hash(s,i,17)*2.5);
      cay(X,Z,[1,6,20,21][i%4],.86+hash(i,81)*.32);
      if (i%2===0) {
        const p=toW(X-s*4,Z);
        vat('den_vuon_1',X-s*4,Z,0,1.16);
        den(p[0],W.H(...p)+2.65,p[1],14,[1,.75,.46],6,[0,-1,0],-.15);
      }
    }
    for(let i=0;i<6;i++) {
      const X=FIELD.center+s*(10+i*6.65);
      cay(X,167.7,20,.79+.07*(i%3));
      cay(X,172,9,.84);
    }
    for(let i=0;i<5;i++) cay(s*(38+i*5),-4+i*4.4,18,.86);
    const x0=s<0?-29.55:13.35;
    flowers(B,f,x0,.64,14.08,16.2,14+s,[0xffaa09,0xffd231,0xf46216]);
    flowers(B,f,x0,.64,14.53,16.2,25+s,[0xee2725,0xff4226,0xc31235]);
    // Viền hoa quanh hai bồn tròn.
    for(let i=0;i<14;i++){
      const g=sub(f,s*25,0,24,i*Math.PI/7);
      flowers(B,g,-.8,.76,3.86,1.6,i+47,[0xf52e76,0xea1a3e,0xff8fa5]);
    }
  }
}
