import * as THREE from 'three';
import type {Coordinate} from './planetGeometry.ts';

export const baseLandmarkSpan=65;
export function normalizeLandmark(root:THREE.Object3D,span=baseLandmarkSpan){
  const box=new THREE.Box3().setFromObject(root),size=box.getSize(new THREE.Vector3());
  const center=box.getCenter(new THREE.Vector3());
  const factor=span/Math.max(size.x,size.y,size.z,1e-6);
  root.scale.multiplyScalar(factor);root.position.set(-center.x*factor,-box.min.y*factor,-center.z*factor);
  return {height:size.y*factor,span:Math.max(size.x,size.z)*factor};
}
export function landmarkScale(distance:number){
  // All pieces share the default-view scale and the same close-up and overview limits.
  return THREE.MathUtils.clamp(1.18*Math.pow(distance/860,.78),1,2.02);
}
export type LandmarkAnchor=Coordinate&{id:string;name:string};
export type ProjectedLandmark={site:LandmarkAnchor;x:number;y:number;width:number;height:number};
export const cityGroupExitDistance=1750;
const cityGroupEnterDistance=2000;
export function groupLandmarks(points:ProjectedLandmark[],distance:number,previous:LandmarkAnchor[][]=[]){
  if(distance<cityGroupExitDistance)return [];
  const canForm=distance>=cityGroupEnterDistance;
  // Keep a city's original central building while its neighbors remain close.
  const previousByCenter=new Map(previous.map(members=>[members[0].id,new Set(members.map(m=>m.id))]));
  const candidates=points.map(center=>{
    const prior=previousByCenter.get(center.site.id);
    const neighbors=points.filter(point=>{
      if(point===center)return false;
      const retained=prior?.has(point.site.id);
      if(!canForm&&!retained)return false;
      const fraction=retained ? .55 : .38;
      return Math.abs(center.x-point.x)<=fraction*Math.min(center.width,point.width)
        && Math.abs(center.y-point.y)<=fraction*Math.min(center.height,point.height);
    });
    return {center,neighbors,existing:!!prior};
  }).filter(candidate=>candidate.neighbors.length>=2);
  candidates.sort((a,b)=>Number(b.existing)-Number(a.existing)||b.neighbors.length-a.neighbors.length
    ||a.center.site.id.localeCompare(b.center.site.id));
  const claimed=new Set<string>(),groups:LandmarkAnchor[][]=[];
  for(const {center,neighbors} of candidates){
    if(claimed.has(center.site.id))continue;
    const members=[center.site,...neighbors.filter(p=>!claimed.has(p.site.id)).map(p=>p.site)];
    if(members.length<3)continue;
    groups.push(members);
    for(const member of members)claimed.add(member.id);
  }
  return groups;
}
export function makeCityGroup(members:LandmarkAnchor[]){
  const root=new THREE.Group();
  type Part=[x:number,base:number,z:number,width:number,height:number,depth:number,color:number];
  const blocks:Part[]=[],roofs:Part[]=[];
  const street=0x636f70,paving=0xc9bd9f,glass=0x426a76,limestone=0xe8d6af;
  // A side street meets the main road between the four frontages.
  blocks.push([0,0,0,64,2,49,paving],[0,2,1,64,.4,6,street],[0,2,11,6,.4,27,street]);
  for(const x of [-2,0,2])blocks.push([x,2.4,5,1,.2,2,limestone]);

  // Stepped office tower. Window ribbons wrap both visible corners.
  blocks.push([-15,2,-11,20,4,17,limestone],[-15,6,-12,16,24,14,glass]);
  for(const y of [10,16,22,28])blocks.push([-15,y,-12,16.6,1.4,14.6,limestone]);
  for(const x of [-20,-14])blocks.push([x,6,-4.9,1,24,.8,0x97aba8]);
  blocks.push([-6.9,6,-14,.8,24,1,0x97aba8]);
  blocks.push([-16,30,-13,12,7,10,glass],[-16,37,-13,13,1.5,11,limestone],[-17,38.5,-14,6,3,5,0x697b78]);

  // Terracotta apartment with corner balconies above a recessed ground floor.
  blocks.push([16,2,-11,16,4,14,glass],[16,6,-12,19,17,15,0xb77c62]);
  for(const y of [8,14,20]){
    blocks.push([14,y,-4.4,12,2.2,.7,glass],[6.4,y,-9,1,2.2,7,glass],
      [12,y-1,-4.5,13,1,4,limestone],[7.5,y-1,-8,4,1,8,limestone]);
    for(const z of [-16,-10])blocks.push([25.6,y,z,.6,2.2,3,glass]);
  }
  blocks.push([16,23,-12,20,1,16,0xe1c7a4],[19,24,-15,7,3,6,0x916c58]);

  // Two narrow gabled shop houses share a street wall and open under awnings.
  for(const [x,roof,awning] of [[-23,0x92594b,0xbc764a],[-12,0x52696a,0x638878]]){
    blocks.push([x,2,13,10,9,14,0xe1c399],[x,3,5.9,7,5,1,glass],
      [x,7.4,4.9,10,1.3,3,awning],[x,5,20.1,5,3,.6,glass]);
    roofs.push([x,11,13,11,5.5,15,roof]);
  }
  blocks.push([-25,14,11,2,3.5,2,0x996851]);
  // A low corner café and its rooftop terrace keep the crossing open in front.
  blocks.push([17,2,14,18,8,12,0xce9a6b],[17,3,8,13,4.5,.7,glass],
    [8,3,12,.7,4.5,6,glass],[17,7.6,7.5,19,1,3,0x64897a],
    [26,3,14,.6,4.5,8,glass],[13,3,20,6,4.5,.7,glass],[21,3,20,6,4.5,.7,glass],
    [17,10,14,19,1.2,13,limestone],[20,11.2,16,9,4.5,7,0xb97759],
    [28,2,5,1.4,4,1.4,0x83694e],[28,6,5,4,3.5,4,0x768c67],[28,9.5,5,3,1.6,3,0x8a9d73]);
  const gable=new THREE.Shape();
  gable.moveTo(-.5,-.5);gable.lineTo(0,.5);gable.lineTo(.5,-.5);gable.closePath();
  const roofGeometry=new THREE.ExtrudeGeometry(gable,{depth:1,bevelEnabled:false});
  roofGeometry.translate(0,0,-.5);
  function addParts(geometry:THREE.BufferGeometry,parts:Part[]){
    const mesh=new THREE.InstancedMesh(geometry,new THREE.MeshLambertMaterial(),parts.length);
    const transform=new THREE.Object3D(),tint=new THREE.Color();
    parts.forEach(([x,y,z,w,h,d,color],i)=>{
      transform.position.set(x,y+h/2,z);transform.scale.set(w,h,d);transform.updateMatrix();
      mesh.setMatrixAt(i,transform.matrix);mesh.setColorAt(i,tint.setHex(color));
    });
    root.add(mesh);
  }
  addParts(new THREE.BoxGeometry(1,1,1),blocks);
  addParts(roofGeometry,roofs);
  root.userData.members=members;
  return root;
}
export function releaseCityGroup(group:THREE.Group){
  for(const child of group.children){
    if(child instanceof THREE.InstancedMesh){child.geometry.dispose();child.material.dispose();child.dispose();}
  }
  group.removeFromParent();
}
