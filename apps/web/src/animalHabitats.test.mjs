import test from 'node:test';
import assert from 'node:assert/strict';
import {Box3, Raycaster, Vector3} from 'three';
import {makeEggs, positionEggs} from './mapEggs.ts';

const eggs=makeEggs();
const first=kind=>eggs.children.find(a=>a.userData.kind===kind);
const at=(a,t)=>{
  positionEggs(eggs,a.userData.coordinate,40000,()=>13,t);
  a.updateMatrixWorld(true);
};
for(const kind of ['whale','dolphin']){
  test(kind+' passes below, through and above the water before re-entry',()=>{
    const a=first(kind),model=a.children[0],whale=kind==='whale';
    const period=whale?10.8:6.4,active=whale?.54:.62, heights=[];
    for(const fraction of [.8,.25*active,.5*active,.75*active,.8]){
      at(a,period*(20+fraction)-a.userData.coordinate.longitude);
      const body=model.getObjectByName('body');
      body.updateWorldMatrix(true,false);
      const box=new Box3().setFromObject(body,true);
      heights.push({min:box.min.y-13,max:box.max.y-13,pitch:model.rotation.z});
      if(whale)assert.equal(model.getObjectByName('spray').visible,fraction===.5*active);
    }
    const [sub,rise,crest,dive,end]=heights;
    assert.ok(sub.max<0&&end.max<0);
    assert.ok(rise.pitch>.30&&dive.pitch<-.30&&Math.abs(crest.pitch)<1e-8);
    assert.ok(crest.max>8);
    assert.ok(whale?crest.min<0:crest.min>0);
    assert.ok(rise.max>0&&rise.min<0&&dive.max>0&&dive.min<0);
  });
}
for(const kind of ['whale','cat','dog','chicken','heron','pigeon','monster','turtle','painting']){
  test(kind+' has two exposed narrow black eyes on the specified face',()=>{
    const anchor=first(kind),mesh=anchor.getObjectByName('body').clone();
    mesh.position.set(0,0,0);mesh.rotation.set(0,0,0);mesh.updateMatrixWorld();
    const g=mesh.geometry,p=g.attributes.position,c=g.attributes.color,front=['cat','dog','painting'].includes(kind);
    for(const side of [-1,1]){
      const points=[];
      for(let i=0;i<c.count;i++)if(c.getX(i)===0&&c.getY(i)===0&&c.getZ(i)===0&&Math.sign(p.getZ(i))===side)
        points.push(new Vector3().fromBufferAttribute(p,i));
      assert.ok(points.length>=8);
      const box=new Box3().setFromPoints(points),size=box.getSize(new Vector3()),ratio=(front?size.z:size.x)/size.y;
      assert.ok(ratio>.449&&ratio<.501);
      const outward=front?new Vector3(1,0,0):new Vector3(0,0,side);
      const start=box.getCenter(new Vector3()).addScaledVector(outward,20);
      const hit=new Raycaster(start,outward.negate()).intersectObject(mesh)[0];
      assert.ok(hit&&c.getX(hit.face.a)===0&&c.getY(hit.face.a)===0&&c.getZ(hit.face.a)===0);
    }
  });
}
test('cat feet touch the ice and both duck sites keep their feet underwater',()=>{
  const cat=first('cat');at(cat,1);
  const ice=new Box3().setFromObject(cat.getObjectByName('ice'),true);
  const paws=new Box3().setFromObject(cat.children[0],true);
  assert.ok(Math.abs(paws.min.y-ice.max.y)<.1&&ice.min.y<13&&ice.max.y>13);
  for(const a of eggs.children.filter(a=>a.userData.kind==='duck')){
    at(a,2);const box=new Box3().setFromObject(a.children[0],true);
    assert.ok(box.min.y<13&&box.max.y>13);
  }
});
