import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// Assemble each reusable prop by material, retaining its physical profile while
// drawing all of its screws, ribs and slats together.
export function harborAssembly(geo) {
  const groups = new Map(), transform = new THREE.Object3D();
  function add(geometry, material, position = [0,0,0], rotation = [0,0,0]) {
    transform.position.set(...position); transform.rotation.set(...rotation); transform.scale.set(1,1,1); transform.updateMatrix();
    geometry.applyMatrix4(transform.matrix);
    const part = geometry.index ? geometry.toNonIndexed() : geometry;
    if (part !== geometry) geometry.dispose();
    if (!groups.has(material)) groups.set(material, []);
    groups.get(material).push(part);
  }
  return {
    add,
    box(m,x,y,z,w,h,d,rotation=[0,0,0]) { add(new THREE.BoxGeometry(w,h,d),m,[x,y,z],rotation); },
    cylinder(m,x,y,z,top,bottom,height,sides=10,rotation=[0,0,0]) { add(new THREE.CylinderGeometry(top,bottom,height,sides),m,[x,y,z],rotation); },
    beam(m,a,b,r=.05,sides=6) {
      const start=new THREE.Vector3(...a),end=new THREE.Vector3(...b),delta=end.clone().sub(start);
      const geometry=new THREE.CylinderGeometry(r,r,delta.length(),sides);
      geometry.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),delta.normalize()));
      add(geometry,m,start.add(end).multiplyScalar(.5).toArray());
    },
    curve(m,points,r=.06,segments=16) {
      add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p))),segments,r,6,false),m);
    },
    finish() {
      const result=[];
      for(const [material,parts] of groups) {
        const geometry=geo(mergeGeometries(parts)); parts.forEach(p=>p.dispose());
        result.push({geometry,material});
      }
      groups.clear();return result;
    },
  };
}

export function placeHarborProp(root, parts, placements, name, { distant=false }={}) {
  const dummy=new THREE.Object3D(), meshes=[];
  const matrices=placements.map(({position,heading})=>{
    dummy.position.copy(position);dummy.rotation.set(0,heading,0);dummy.updateMatrix();return dummy.matrix.clone();
  });
  for(const {geometry,material} of parts) {
    const mesh=new THREE.InstancedMesh(geometry,material,placements.length);
    mesh.name=name;mesh.castShadow=!distant&&!material.emissive?.getHex();mesh.receiveShadow=!distant;
    mesh.userData.sceneryManaged=true;mesh.visible=!distant;
    matrices.forEach((matrix,i)=>mesh.setMatrixAt(i,matrix));
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);mesh.instanceMatrix.needsUpdate=true;
    mesh.computeBoundingSphere();root.add(mesh);meshes.push(mesh);
  }
  let lastRadius=-1,lastMinimum=-1;
  const lastPosition=new THREE.Vector3(Infinity,0,Infinity);
  return { update(position,radius,minimum=0) {
    if(!position)return;
    if(radius===lastRadius&&minimum===lastMinimum&&lastPosition.distanceToSquared(position)<36)return;
    lastPosition.copy(position);lastRadius=radius;lastMinimum=minimum;
    const selected=[];
    placements.forEach((at,i)=>{
      const d=(at.position.x-position.x)**2+(at.position.z-position.z)**2;
      if(d<radius*radius&&d>=minimum*minimum)selected.push(i);
    });
    for(const mesh of meshes){
      mesh.count=selected.length;mesh.visible=mesh.count>0;
      selected.forEach((index,i)=>mesh.setMatrixAt(i,matrices[index]));
      mesh.instanceMatrix.needsUpdate=true;if(mesh.count)mesh.computeBoundingSphere();
    }
  }};
}
