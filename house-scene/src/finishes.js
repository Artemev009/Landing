import * as T from 'three';

// Periodic multi-scale noise keeps plaster, timber and slate continuous at tile edges.
function hash(x,y){
  let n=Math.imul(x+23,374761393)+Math.imul(y+71,668265263);
  n=Math.imul(n^(n>>>13),1274126177);
  return ((n^(n>>>16))>>>0)/4294967296;
}
function noise(u,v,nx,ny){
  const x=u*nx,y=v*ny,i=Math.floor(x),j=Math.floor(y);
  const a=T.MathUtils.smoothstep(x-i,0,1),b=T.MathUtils.smoothstep(y-j,0,1);
  const sample=(dx,dy)=>hash(((i+dx)%nx+nx)%nx,((j+dy)%ny+ny)%ny);
  return T.MathUtils.lerp(T.MathUtils.lerp(sample(0,0),sample(1,0),a),T.MathUtils.lerp(sample(0,1),sample(1,1),a),b);
}
function surface(kind){
  const size=512, pixels=new Uint8Array(size*size*4);
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const u=x/size,v=y/size,j=(y*size+x)*4;
    const fine=hash(x,y),cloud=noise(u,v,8,8),pore=noise(u,v,38,38);
    let value;
    if(kind==='wood'){
      const bend=noise(u,v,3,7)*.07+noise(u,v,7,9)*.018;
      const grain=noise(u,v+bend,3,120);
      value=176+46*grain+23*noise(u,v+bend,2,33)+10*fine;
    }else if(kind==='fabric'){
      value=186+15*Math.sin(u*Math.PI*128)*Math.cos(v*Math.PI*128)+26*fine+12*cloud;
    }else{
      value=155+37*cloud+23*pore+26*fine-(fine>.989?32:0);
    }
    pixels.set([value,value,value,255],j);
  }
  const texture=new T.DataTexture(pixels,size,size);
  texture.wrapS=texture.wrapT=T.RepeatWrapping;
  texture.colorSpace=T.SRGBColorSpace;texture.generateMipmaps=true;
  texture.magFilter=T.LinearFilter;texture.minFilter=T.LinearMipmapLinearFilter;texture.anisotropy=4;
  texture.needsUpdate=true;return texture;
}
export function finishes(m,resources){
  const stone=surface('stone'),oak=surface('wood'),weave=surface('fabric');
  resources.push(stone,oak,weave);
  const make=(color,map,roughness,metalness=0)=>new T.MeshStandardMaterial({color,map,roughness,metalness,bumpMap:map,bumpScale:.006});
  m.slate=make('#55505e',stone,.84,.13);
  m.concrete=make('#565058',stone,.9,.03);
  m.plaster=make('#726254',stone,.92);
  m.walnut=make('#805235',oak,.57);
  m.floor=make('#cc9465',oak,.52);
  m.woodLight=make('#ba8558',oak,.53);
  m.wood=make('#a16b42',oak,.56);
  m.stone=make('#b29a7e',stone,.49);
  m.cream=make('#eee0c8',weave,.94);
  m.linen=make('#d9c3aa',weave,.96);
  m.rug=make('#554a48',weave,.99);
  m.clothDark=make('#806a55',weave,.92);
  m.cabinet=make('#50443a',oak,.58);
  m.dark.color.set('#202025');m.dark.roughness=.62;
  m.steel.color.set('#a39cab');m.steel.roughness=.34;
  m.brace=make('#a6aa37',stone,.52,.45);
  m.ceiling=new T.MeshStandardMaterial({color:'#695f56',roughness:.98});
  m.skylight=new T.MeshBasicMaterial({color:'#bd8759',transparent:true,opacity:.68,depthWrite:false,side:T.DoubleSide});
  const loader=new T.TextureLoader();
  function photograph(file,isColor) {
    const tex=loader.load('materials/'+file+'.jpg');
    tex.colorSpace=isColor?T.SRGBColorSpace:T.NoColorSpace;
    tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.anisotropy=6;resources.push(tex);
    return tex;
  }
  m.floor.map=photograph('laminate_floor_02_diff',true);
  m.floor.normalMap=photograph('laminate_floor_02_nor_gl',false);
  m.floor.normalScale.set(.15,.15);m.floor.color.set('#d6b38b');m.floor.roughness=.48;m.floor.bumpMap=null;
  m.floor.userData.tile=2.85;
  const veneer=photograph('mocha_oak_veneer_diff',true);
  for(const mat of [m.wood,m.woodLight,m.woodDark,m.walnut,m.cabinet]){
    mat.map=veneer;mat.bumpMap=null;mat.userData.tile=1.65;
  }
  m.woodDark.color.set('#5b4030');m.woodLight.color.set('#dec19d');m.walnut.color.set('#8a6650');m.wood.color.set('#d7ba98');
  const masonry=photograph('concrete_floor_02_diff',true), relief=photograph('concrete_floor_02_nor_gl',false);
  for(const mat of [m.concrete,m.stone]){
    mat.map=masonry;mat.normalMap=relief;mat.bumpMap=null;mat.normalScale.set(.27,.27);mat.userData.tile=2.7;
  }
  m.slate.map=stone;m.slate.normalMap=null;m.slate.bumpMap=stone;m.slate.bumpScale=.002;m.slate.userData.tile=2.25;
  m.slate.color.set('#50505b');m.concrete.color.set('#77717c');m.stone.color.set('#9c9081');
  m.concrete.color.set('#96919a');m.concrete.emissive=new T.Color('#18141e');m.concrete.emissiveIntensity=.07;
  m.exteriorShell=m.concrete.clone();m.exteriorShell.map=stone;m.exteriorShell.color.set('#58535f');m.exteriorShell.roughness=.83;m.exteriorShell.userData.tile=2.2;
  m.exteriorShell.emissive=new T.Color('#28232f');m.exteriorShell.emissiveIntensity=.14;
  m.chimney=m.exteriorShell.clone();m.chimney.color.set('#55515e');m.chimney.emissive.set('#17151c');m.chimney.emissiveIntensity=.06;
  m.frameSteel=m.steel.clone();m.frameSteel.color.set('#b5b2bc');m.frameSteel.metalness=.9;m.frameSteel.roughness=.26;
  m.frameSteel.emissive=new T.Color('#19151e');m.frameSteel.emissiveIntensity=.06;m.frameSteel.envMapIntensity=1.1;m.metal.envMapIntensity=.9;
  m.overviewGlass=m.glass.clone();m.overviewGlass.opacity=.16;m.overviewGlass.color.set('#88729e');m.overviewGlass.envMapIntensity=.8;
  m.roofGlass=m.glass.clone();m.roofGlass.opacity=.075;m.roofGlass.color.set('#b5abbf');m.roofGlass.roughness=.08;m.roofGlass.envMapIntensity=.2;m.roofGlass.clearcoat=0;m.roofGlass.specularIntensity=.15;
  m.islandTop=m.stone.clone();m.islandTop.map=stone;m.islandTop.normalScale.set(.08,.08);m.islandTop.color.set('#eee3d7');m.islandTop.needsUpdate=true;
  m.plaster.color.set('#57443a');
  m.wallWood=m.walnut.clone();m.wallWood.color.set('#5b4535');m.wallWood.roughness=.66;m.wallWood.userData.tile=2.2;
  const cloth=photograph('fabric_pattern_07_nor_gl',false);
  for(const mat of [m.cream,m.clothDark,m.linen,m.rug]){
    mat.normalMap=cloth;mat.normalScale.set(.15,.15);mat.bumpMap=null;mat.userData.tile=.45;
  }
  m.cream.color.set('#e5d6bf');m.linen.color.set('#cbbba4');m.rug.color.set('#8b8178');
  m.seam=m.linen.clone();m.seam.color.set('#ad9b83');
  m.glass.opacity=.13;m.glass.color.set('#b5a0be');m.glass.roughness=.16;m.glass.envMapIntensity=.9;
  m.glow.color.set('#b880d9');m.lime.color.set('#cedf61');
  m.gold.color.set('#a78b6b');m.gold.roughness=.43;
}
