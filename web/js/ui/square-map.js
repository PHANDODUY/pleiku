import { AX, FIELD, OFFICE, POLE } from '../world/square-layout.js';
import { QT } from '../world/patch.js';

// Chỉ vẽ lại khi bản đồ nền thay đổi. Cùng phép chiếu với sân trong thế giới 3D.
export function squareMap(g, X, Z, k) {
  const x=X(AX.x), z=Z(AX.z), r=235*k;
  if (k<.075 || x<-r || z<-r || x>g.canvas.width+r || z>g.canvas.height+r) return;
  g.save();
  g.transform(k*AX.c,k*AX.s,-k*AX.s,k*AX.c,x,z);
  g.fillStyle='#807363';
  g.beginPath();
  QT.san.forEach(([a,b],i)=> i ? g.lineTo(a,b) : g.moveTo(a,b));
  g.closePath();
  g.fill();
  g.fillStyle='#403f43';
  g.fillRect(-6,-6,12,12);
  g.fillStyle='#526977';
  g.fillRect(OFFICE[0]-19,OFFICE[1]-9.5,38,19);
  const {center, start, col, row, nx, nz}=FIELD;
  g.fillStyle='#467359';
  g.fillRect(center-(nx+1)*col,start,col*(nx+1)*2,nz*row);
  if (k>.45) {
    g.fillStyle='#827c66';
    for(let i=-nx-1;i<=nx+1;i++) if(i) g.fillRect(center+i*col-.66,start,1.32,nz*row);
    for(let j=0;j<=nz;j++) g.fillRect(center-(nx+1)*col,start+j*row-.82,(nx+1)*col*2,1.64);
    for(const i of [-nx-1,nx]) g.fillRect(center+i*col,start+(nz-1)*row,col,row);
  }
  g.fillStyle='#ffe3ad';
  g.fillRect(POLE[0]-1,POLE[1]-14,1.8,15);
  g.fillStyle='#fe5440';
  g.fillRect(POLE[0]+.5,POLE[1]-14,10,6);
  g.restore();
}
