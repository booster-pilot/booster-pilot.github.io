const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const source=fs.readFileSync(__dirname+'/../index.html','utf8').match(/<script id="sim">([\s\S]*?)<\/script>/)[1];
const {start,step,conditions}=vm.runInNewContext(source+'\n;({start,step,conditions})',{}, {timeout:1500});
function flight(n,seed,brake){
  const s=start(conditions(n,seed));
  for(let tick=0;!s.end && tick<4800;tick++){
    const prev=s.fuel;
    step(s,{hold:brake && s.y<=s.c.mark && s.y>12,x:0,y:0});
    assert.ok([s.x,s.y,s.vy,s.vx,s.t,s.tilt,s.fuel].every(Number.isFinite));
    assert.ok(s.fuel>=0 && s.fuel<=prev);
  }
  assert.ok(s.end);
  const end=JSON.stringify(s);
  step(s,{hold:true,x:1,y:1});
  assert.equal(JSON.stringify(s),end);
  return s.end;
}
assert.equal(flight(1,123,false).why,'fast');
const caught=flight(1,123,true);
assert.equal(caught.ok,1);
assert.equal(caught.pts,633);
for(let n=1;n<=30;n++){
  for(const seed of [0,123,20261226]){
    assert.deepEqual(flight(n,seed,true),flight(n,seed,true));
    assert.equal(flight(n,seed,false).ok,0);
  }
}
console.log('90 reproducible scenarios, unpowered falls, scoring and terminal state OK');
