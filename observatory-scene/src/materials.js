import * as T from 'three';
// Material maps carry surface variation in metres, with independent fine and broad scales.
export function materials(){
 const size=512,c=document.createElement('canvas');c.width=c.height=size;const x=c.getContext('2d'),im=x.createImageData(size,size);let seed=9182;
 for(let j=0;j<size;j++)for(let i=0;i<size;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;const slow=5*Math.sin(i*.05)*Math.cos(j*.021),v=210+slow+(seed>>>28)-8;im.data.set([v,v,v,255],(j*size+i)*4);}x.putImageData(im,0,0);
 const rough=new T.CanvasTexture(c);rough.wrapS=rough.wrapT=T.RepeatWrapping;rough.anisotropy=4;
 const b=c.cloneNode();b.getContext('2d').drawImage(c,0,0);const bump=new T.CanvasTexture(b);bump.wrapS=bump.wrapT=T.RepeatWrapping;
 const mat=(color,metalness,roughness,detail=true)=>new T.MeshStandardMaterial({color,metalness,roughness,roughnessMap:detail?rough:null,bumpMap:detail?bump:null,bumpScale:.0018});
 const m={paint:mat('#35343b',.08,.7),panel:mat('#49464a',.1,.77),shell:mat('#3f3d48',.17,.63),steel:mat('#899096',1,.5),edge:mat('#5f6166',.82,.52),black:mat('#1e2025',.02,.86),rubber:mat('#17191c',0,.93),bronze:mat('#877a5c',.75,.54),warm:mat('#9e9786',.12,.73),lime:mat('#a2ac43',.03,.69),floor:mat('#565351',.3,.74),glass:new T.MeshPhysicalMaterial({color:'#293547',metalness:.65,roughness:.08,clearcoat:1}),purple:new T.MeshStandardMaterial({color:'#685180',emissive:'#65339b',emissiveIntensity:.8}),lamp:new T.MeshStandardMaterial({color:'#ffe0b0',emissive:'#ffcd8b',emissiveIntensity:1.6})};
 // Tile joints, wear and contact darkening are stored in an inexpensive planar floor map.
 const fc=document.createElement('canvas');fc.width=fc.height=1024;const f=fc.getContext('2d');f.fillStyle='#a5a19b';f.fillRect(0,0,1024,1024);
 for(let y=0;y<16;y++)for(let xx=0;xx<16;xx++){const v=155+(xx*13+y*7)%12;f.fillStyle=`rgb(${v},${v-2},${v-4})`;f.fillRect(xx*64+1,y*64+1,62,62);}const contact=f.createRadialGradient(512,512,100,512,512,170);contact.addColorStop(0,'#0009');contact.addColorStop(1,'#0000');f.fillStyle=contact;f.fillRect(0,0,1024,1024);
 const ft=new T.CanvasTexture(fc);ft.colorSpace=T.SRGBColorSpace;ft.anisotropy=8;m.floor.map=ft;
 const meshCanvas=document.createElement('canvas');meshCanvas.width=meshCanvas.height=128;const mc=meshCanvas.getContext('2d');mc.fillStyle='#dedede';mc.fillRect(0,0,128,128);mc.fillStyle='#000';for(let j=0;j<8;j++)for(let i=0;i<8;i++){mc.beginPath();mc.arc(8+i*16,8+j*16,5.6,0,7);mc.fill();}const alpha=new T.CanvasTexture(meshCanvas);alpha.wrapS=alpha.wrapT=T.RepeatWrapping;alpha.repeat.set(3,2);
 m.mesh=new T.MeshStandardMaterial({color:'#3d4044',metalness:.7,roughness:.65,alphaMap:alpha,alphaTest:.5,side:T.DoubleSide});
 return m;
}
