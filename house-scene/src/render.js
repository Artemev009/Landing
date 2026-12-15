import * as T from 'three';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {SSAOPass} from 'three/addons/postprocessing/SSAOPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';

// Glass and invisible click volumes must not become solid occluders in AO.
class ContactPass extends SSAOPass {
 _overrideVisibility(){
  super._overrideVisibility();this.transparentMeshes=[];
  this.scene.traverse(object=>{
   if(object.isMesh&&object.visible&&object.material?.transparent){
    this.transparentMeshes.push(object);object.visible=false;
   }
  });
 }
 _restoreVisibility(){
  super._restoreVisibility();for(const mesh of this.transparentMeshes)mesh.visible=true;
 }
}
export function presentationRenderer(renderer,scene,camera){
 const target=new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,samples:4});
 const composer=new EffectComposer(renderer,target);
 const beauty=new RenderPass(scene,camera),contact=new ContactPass(scene,camera,1,1,16),output=new OutputPass();
 contact.kernelRadius=.65;contact.minDistance=.002;contact.maxDistance=.04;
 composer.addPass(beauty);composer.addPass(contact);composer.addPass(output);
 return {
  resize(w,h){composer.setPixelRatio(renderer.getPixelRatio());composer.setSize(w,h);contact.setSize(Math.round(w*.8),Math.round(h*.8));},
  render(low){if(low)renderer.render(scene,camera);else composer.render();},
  dispose(){contact.dispose();output.dispose();beauty.dispose();composer.dispose();}
 };
}
