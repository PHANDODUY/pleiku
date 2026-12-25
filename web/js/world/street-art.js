// Các hàng 20..23 của atlas biển hiệu. Hai hàng đầu là biển xanh, phần dưới là tranh tường.
// Tên đường chỉ xuất hiện trên đúng cạnh có tên tương ứng trong world.bin.
export const ROADS = [
  'Hùng Vương', 'Lý Tự Trọng', 'Lê Lợi', 'Trần Hưng Đạo',
  'Trần Phú', 'Lê Duẩn', 'Phan Đình Giót', 'Nguyễn Tất Thành',
  'Nguyễn Viết Xuân', 'Hoàng Văn Thụ', 'Phan Đình Phùng', 'Hai Bà Trưng',
  'Lê Thánh Tôn', 'Nguyễn Văn Cừ', 'Cách Mạng Tháng Tám', 'Đinh Tiên Hoàng',
];
export const MURALS = [
  ['PHỐ NÚI','CÀ PHÊ RANG XAY','#264337','#efc164'],
  ['HAI TÔ','PHỞ KHÔ GIA LAI','#993721','#f5ce7f'],
  ['BIỂN HỒ','TRÀ CAO NGUYÊN','#1c5165','#94c49c'],
  ['PLEIKU','GIA LAI','#ac4424','#ffd379']
];
export const muralUV = i => [i/4+.001, .251, .248, .0605];

export function drawStreetArt(g, k) {
  g.save();
  g.scale(k,k);
  g.textAlign='center';
  g.textBaseline='middle';
  ROADS.forEach((name,i)=>{
    const x=(i%8)*256, y=(20+(i>>3))*64;
    g.fillStyle='#0754a1';
    g.fillRect(x,y,256,64);
    g.strokeStyle=g.fillStyle='#fff';
    g.lineWidth=1.65;
    g.strokeRect(x+4,y+4,248,56);
    g.font='bold 13px Arial,sans-serif';
    g.fillText('ĐƯỜNG',x+128,y+17);
    g.font='bold 27px Arial,sans-serif';
    g.fillText(name.toUpperCase(),x+128,y+41,230);
  });
  MURALS.forEach(([name,sub,bg,sun],i)=>{
    g.save();
    g.translate(i*512,22*64);
    g.fillStyle=bg;
    g.fillRect(0,0,512,128);
    g.fillStyle=sun;
    g.beginPath(); g.arc(84,55,38,0,2*Math.PI); g.fill();
    for(let j=0;j<2;j++){
      g.fillStyle=j?bg:'#ffefcb';
      g.beginPath(); g.moveTo(12,114);
      for (let m=0;m<=145;m++){
        const y=72+12*Math.sin(m*.046+j)+8*Math.sin(m*.11)+j*13;
        g.lineTo(12+m,y);
      }
      g.lineTo(157,114);g.fill();
    }
    g.fillStyle='#fff2d0';
    g.font='900 64px Georgia,serif';
    g.fillText(name,321,54,305);
    g.font='bold 22px Arial,sans-serif';
    g.fillStyle=sun;
    g.fillText(sub,321,98,300);
    g.strokeStyle='#ffedc3';g.lineWidth=3;g.strokeRect(8,8,496,112);
    g.restore();
  });
  g.restore();
}
