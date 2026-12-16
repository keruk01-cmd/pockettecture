import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';

const cli = fileURLToPath(new URL('./record-model.mjs', import.meta.url));
const call = (...args) => spawnSync(process.execPath, [cli, ...args], {encoding:'utf8'});

test('records from both 1.15 guide histories resolve by the original digest', () => {
  for (const id of ['PT-016_v03','PT-099_v02']) {
    const record = JSON.parse(fs.readFileSync('docs/modeling/records/'+id+'.model.json','utf8'));
    assert.equal(record.guide,'buildings@1.15');
    const result = call('--check',record.memo,...record.artifacts.map(item=>item.file));
    assert.equal(result.status,0,result.stderr);
  }
});

test('generation pins the selected guide and output and detects a later edit', t => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(),'model-record-'));
  t.after(() => fs.rmSync(dir,{recursive:true,force:true}));
  let memo = path.join(dir,'study.md');
  const artifact = path.join(dir,'study.glb');
  const generator = path.join(dir,'example.mjs');
  fs.writeFileSync(generator, "import fs from 'node:fs'; fs.writeFileSync(process.argv[2], Buffer.from([0,1,2,3]));");
  const writeMemo = guide => fs.writeFileSync(memo,
    '---\nmodelId: example\nrevision: v01\nguide: ' + guide + '\n---\n');
  const generate = () => call(memo,artifact,'--run',generator,artifact);
  writeMemo('buildings@0.0');
  assert.notEqual(generate().status,0);
  assert.equal(fs.existsSync(artifact),false);
  for (const guide of ['buildings@1.1','discoveries@1.0']) {
    memo = path.join(dir,guide + '.md');
    writeMemo(guide);
    const result = generate();
    assert.equal(result.status,0,result.stderr);
    const record = JSON.parse(fs.readFileSync(path.join(dir,guide + '.model.json')));
    assert.equal(record.guide,guide);
    assert.equal(record.artifacts[0].sha256,createHash('sha256').update(fs.readFileSync(artifact)).digest('hex'));
    assert.equal(call('--check',memo,artifact).status,0);
    fs.appendFileSync(artifact,'changed');
    assert.notEqual(call('--check',memo,artifact).status,0);
    writeMemo(guide === 'buildings@1.1' ? 'discoveries@1.0' : 'buildings@1.1');
    assert.notEqual(generate().status,0);
    assert.ok(fs.readFileSync(artifact).toString().endsWith('changed'));
  }
});

test('building sources are checked before running a generator or recording an artifact', t => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(),'building-sources-'));
  t.after(() => fs.rmSync(dir,{recursive:true,force:true}));
  const memo = path.join(dir,'test.md'), artifact = path.join(dir,'test.glb');
  const generator = path.join(dir,'generate.mjs');
  fs.writeFileSync(generator,"import fs from 'node:fs'; fs.writeFileSync(process.argv[2],'fixture');");
  const types = ['도면','도면','로드뷰','로드뷰',...Array(6).fill('사진')];
  const rows = types.map((kind,i)=>{
    const url = kind==='도면'?'https://example.org/plans.pdf':
      kind==='로드뷰'?'https://example.org/view?panoid='+i:'https://example.org/'+i+'.jpg';
    return `| ${kind} | ${url} | 그림 ${i} | 남측 | 테스트용 관찰 ${i} |`;
  });
  const write = list => fs.writeFileSync(memo,[
    '---','modelId: TEST','revision: v01','guide: buildings@1.11','---',
    '## 실물 자료',...list,'## 검수',rows[9]
  ].join('\r\n'));
  const preflight = ()=>call('--check-sources',memo);
  const generate = ()=>call(memo,artifact,'--run',generator,artifact);
  write(rows.slice(0,9));
  assert.notEqual(preflight().status,0);
  assert.notEqual(generate().status,0);
  assert.equal(fs.existsSync(artifact),false);
  fs.writeFileSync(artifact,'existing');
  assert.notEqual(call(memo,artifact).status,0);
  assert.equal(fs.existsSync(path.join(dir,'test.model.json')),false);
  write(rows.map((r,i)=>i===0?r.replace('도면','사진'):r));
  assert.notEqual(preflight().status,0);
  write(rows.map((r,i)=>i===3?r.replace('panoid=3','panoid=2&pan=90'):r));
  assert.match(preflight().stderr,/중복/);
  write(rows.map((r,i)=>i===5?r.replace('5.jpg','4.jpg'):r));
  assert.match(preflight().stderr,/중복/);
  write(rows);
  assert.equal(preflight().status,0);
  assert.equal(generate().status,0);
  assert.equal(call('--check',memo,artifact).status,0);
});

test('1.12 counts distinct views across media, including aerial references without drawings', t => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(),'building-views-'));
  t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
  const memo = path.join(dir,'study.md'), artifact = path.join(dir,'study.glb');
  const shots = [
    ['사진','남측 출입구'],['로드뷰','동쪽 접근로'],['사진','북측 후면'],
    ['항공사진','수직 상공 중정'],['드론뷰','남동 상공 처마'],['조감도','북서 상공 배치'],
    ['S-Map','서쪽 상공 지붕'],['드론 사진','동쪽 상공 연결동'],['사진','기단 아래'],['항공뷰','남서 상공 뒷마당']
  ];
  function write(views) {
    const rows = views.map(([kind,view],i)=>`| ${kind} | https://example.org/${i}.jpg | 그림 ${i} | ${view} | 이 위치의 관찰 | `);
    fs.writeFileSync(memo,['---','modelId: TEST','revision: v01','guide: buildings@1.12','---','## 실물 자료',...rows].join('\n'));
  }
  fs.writeFileSync(artifact,'fixture');
  write(shots.slice(0,9));
  assert.match(call('--check-sources',memo).stderr,/10장/);
  write([...shots.slice(0,9),['조감도','남측  출입구']]);
  assert.match(call(memo,artifact).stderr,/중복 시점/);
  write(shots);
  const result = call(memo,artifact);
  assert.equal(result.status,0,result.stderr);
  assert.equal(call('--check',memo,artifact).status,0);
});

test('a building with detached volumes cannot be recorded under guide 1.13', t => {
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'building-supports-'));
  t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
  const memo=path.join(dir,'study.md');
  fs.copyFileSync('docs/modeling/records/PT-132_v03.md',memo);
  const result=call(memo,'apps/web/public/studies/model-rules/models/PT-132_v02.glb');
  assert.notEqual(result.status,0);
  assert.match(result.stderr,/받침에서 떨어진 부품/);
  assert.equal(fs.existsSync(path.join(dir,'study.model.json')),false);
});
