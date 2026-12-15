// Design coordinates are retained for the existing furniture assemblies.
// Architecture and visitor coordinates use the actual, square 13.1 m plan.
export const PLAN=Object.freeze({width:13.1,depth:13.1,sourceDepth:9.1,depthScale:13.1/9.1});
export const planZ=z=>z*PLAN.depthScale;
export const planPoint=p=>[p[0],p[1],planZ(p[2])];
export function stretchBounds(bounds){bounds.z1=planZ(bounds.z1);bounds.z2=planZ(bounds.z2);return bounds;}
export function moveFurnitureBounds(bounds,anchor){const offset=planZ(anchor)-anchor;bounds.z1+=offset;bounds.z2+=offset;return bounds;}

export const FRONT_SHIFT=1.2;
export const FRONT_FURNITURE=new Set(['kitchen-island','dining-table','sofa','sofa-chaise','coffee-table','plant-upper']);

// Translations in actual metres, shared by furnishings, inspection targets and
// collision bounds. Furniture keeps its original size on the square floor plan.
export const FURNITURE_OFFSETS=Object.freeze({
 'kitchen-island':[-.55,-1.4], 'dining-table':[-.2,-2.3],
 'sofa':[-1.2,-2], 'sofa-chaise':[-1.2,-2], 'coffee-table':[-1.2,-2],
 'attic-bed':[0,-6.45], 'attic-nightstand':[0,-6.45]
});
export function offsetFurnitureBounds(bounds){
 const [x,z]=FURNITURE_OFFSETS[bounds.id]||[0,0];
 bounds.x1+=x;bounds.x2+=x;bounds.z1+=z;bounds.z2+=z;
 return bounds;
}
