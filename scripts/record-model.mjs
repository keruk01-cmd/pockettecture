import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const guidePaths = {
  pixelate: 'docs/PIXELATE_Design_Guide_v0.4.md',
  buildings: 'docs/modeling/buildings.md',
  discoveries: 'docs/modeling/animals-and-easter-eggs.md'
};
const sha256 = value => createHash('sha256').update(value).digest('hex');
const textFile = file => fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
const repoPath = file => path.relative(root, file).split(path.sep).join('/');

function checkBuildingSources(memo, flexibleViews) {
  const section = memo.split(/^## 실물 자료[ \t]*\n/m)[1]?.split(/^#{1,2} /m,1)[0] ?? '';
  const counts = new Map([['사진',0],['로드뷰',0],['도면',0]]);
  if (flexibleViews) {
    for (const kind of ['현장사진','항공사진','항공뷰','항공사선','드론사진','드론뷰','조감도','S-Map','위성사진']) counts.set(kind,0);
  }
  const seen = new Set();
  const views = new Set();
  for (const line of section.split('\n')) {
    const row = line.trim().replace(/^\||\|$/g,'').split('|').map(cell=>cell.trim());
    const [label, source, plate, view, observation] = row;
    const kind = flexibleViews ? label.replace(/\s/g,'') : label;
    if (!counts.has(kind)) continue;
    if (row.length !== 5 || !plate || !view || !observation) throw Error('실물 자료의 도판·방향·관찰을 모두 기록하세요: '+line);
    const url = new URL(source.replace(/^<|>$/g,''));
    if (!['http:','https:'].includes(url.protocol)) throw Error('실물 자료의 원문 URL이 필요합니다: '+source);
    const pano = url.searchParams.get('panoid');
    for (const key of [...url.searchParams.keys()]) if (/^utm_|^(pan|tilt|zoom)$/i.test(key)) url.searchParams.delete(key);
    url.searchParams.sort();
    const directImage = /\.(?:jpe?g|png|webp|avif|gif|tiff?)$/i.test(url.pathname);
    let key = url.href+'|'+plate.normalize().replace(/\s/g,'');
    if (directImage) key = url.origin+url.pathname+url.search;
    if (pano) key = url.host+'/pano/'+pano;
    if (seen.has(key)) throw Error('중복 실물 자료: '+source);
    seen.add(key);
    if (flexibleViews) {
      const viewKey = view.normalize('NFKC').toLowerCase().replace(/\s/g,'');
      if (views.has(viewKey)) throw Error('중복 시점 묶음: '+view+' (대표 이미지 한 장만 기록하세요)');
      views.add(viewKey);
    }
    counts.set(kind, counts.get(kind)+1);
  }
  if (flexibleViews && views.size < 10) throw Error('서로 다른 시점의 참고 이미지 합계 10장 이상 필요. 현재 '+views.size+'장');
  if (!flexibleViews && (seen.size < 10 || counts.get('사진') < 4 || counts.get('로드뷰') < 2 || counts.get('도면') < 2)) {
    throw Error('건물별 실물 자료 10장 이상 필요 (사진 4+, 로드뷰 2+, 도면 2+). 현재 '+[...counts].map(([k,n])=>k+' '+n).join(', '));
  }
  return seen.size;
}

// A memo identifies one authored revision. Derived meshes and procedural source
// can both be named as artifacts of that revision.
async function main(args) {
  const runAt = args.indexOf('--run');
  const generator = runAt < 0 ? [] : args.splice(runAt).slice(1);
  const check = args[0] === '--check';
  const sourcesOnly = args[0] === '--check-sources';
  if (check || sourcesOnly) args.shift();
  const [memoArg, ...artifacts] = args;
  if (!memoArg?.endsWith('.md') || (sourcesOnly ? artifacts.length || runAt >= 0 : !artifacts.length) || (runAt >= 0 && (check || !generator.length))) {
    throw Error('node scripts/record-model.mjs [--check] <memo.md> <artifact>... [--run <generator.mjs> ...]');
  }
  const memoPath = path.resolve(memoArg);
  const memo = textFile(memoPath);
  const header = /^---\n([\s\S]+?)\n---(?:\n|$)/.exec(memo)?.[1];
  const field = key => {
    const value = header?.match(new RegExp('^' + key + ': ([^\\n]+)$', 'm'))?.[1].trim();
    if (!value) throw Error('제작 메모에서 누락된 필드: ' + key);
    return value;
  };
  const modelId = field('modelId'), revision = field('revision'), guide = field('guide');
  const match = /^(buildings|discoveries|pixelate)@(\d+\.\d+(?:\.\d+)?)$/.exec(guide);
  if (!match) throw Error('알 수 없는 제작 지침: ' + guide);
  if (match[1] === 'pixelate' && !modelId.startsWith('ENV-')) throw Error('PIXELATE 환경 모델은 ENV- ID를 사용하세요.');
  const currentPath = guidePaths[match[1]];
  const output = memoPath.slice(0,-3) + '.model.json';
  const prior = fs.existsSync(output) ? JSON.parse(textFile(output)) : null;
  const candidates = [currentPath, 'docs/modeling/archive/' + guide + '.md'];
  // The Rhino and map branches used the same version numbers for different
  // guides. Only a recorded digest can select the parallel historical copy.
  if (prior && /^buildings@1\.1[345]$/.test(guide)) {
    candidates.unshift('docs/modeling/archive/' + guide + '-rhino.md');
  }
  const guideFile = candidates.find(file => {
    const absolute = path.join(root, file);
    if (file.endsWith('-rhino.md') && sha256(textFile(absolute)) !== prior.guideSha256) return false;
    if (match[1] === 'pixelate') return fs.existsSync(absolute) && textFile(absolute).split('\n').some(line=>line.startsWith('> Version '+match[2]+' · '));
    return fs.existsSync(absolute) && textFile(absolute).split('\n').includes('제작 지침 버전: ' + guide);
  });
  if (!guideFile) throw Error('해당 버전의 지침 원문을 찾을 수 없습니다: ' + guide);
  const [major,minor] = match[2].split('.').map(Number);
  if (match[1] === 'buildings' && (sourcesOnly || major > 1 || (major === 1 && minor >= 11))) {
    const count = checkBuildingSources(memo, major > 1 || minor >= 12);
    if (sourcesOnly) { console.log('실물 자료 목록 확인 '+modelId+' '+revision+' ('+count+'장)'); return; }
  } else if (sourcesOnly) throw Error('실물 자료 검사는 건축물 메모에 적용합니다.');
  const guideText = textFile(path.join(root, guideFile));
  const guideDigest = sha256(guideText);
  if (prior) {
    if (prior.modelId !== modelId || prior.revision !== revision ||
        prior.guide !== guide || prior.guideSha256 !== guideDigest) {
      throw Error('기존 제작 기록과 다른 모델·개정·지침입니다. 새 개정의 메모를 사용하세요: ' + output);
    }
  }
  if (runAt >= 0) execFileSync(process.execPath, generator, {stdio:'inherit'});
  const historicMapGrid = check && prior && major === 1 && minor >= 15 && minor < 18 &&
    !guideText.includes('--one-meter');
  if (match[1] === 'buildings' && (major > 1 || minor >= 15) && !historicMapGrid) {
    for (const file of artifacts.filter(file => /\.glb$/i.test(file))) {
      execFileSync(process.execPath, [path.join(root,'scripts/check-building-cubes.mjs'),'--one-meter',file], {stdio:'inherit'});
    }
  }

  if (match[1]==='buildings' && (major>1 || minor>=13)) {
    const {inspectSupports}=await import('./inspect-seoul-supports.mjs');
    const {approachProfiles}=await import('./check-seoul-approaches.mjs');
    for (const file of artifacts.filter(name=>name.toLowerCase().endsWith('.glb'))) {
      const {detached}=await inspectSupports(path.resolve(file),approachProfiles[modelId+'_'+revision]);
      if(detached.length)throw Error(modelId+' · 받침에서 떨어진 부품 '+detached.length+'개. 가장 큰 부품의 격자 좌표 '+JSON.stringify(detached[0]));
    }
  }
  const record = {
    modelId, revision, guide, guideDocument:currentPath, guideSha256:guideDigest,
    memo:repoPath(memoPath), memoSha256:sha256(memo),
    artifacts:artifacts.map(file => {
      const absolute = path.resolve(file);
      const data = /\.(?:ts|tsx|mjs|js|json)$/i.test(file) ? textFile(absolute) : fs.readFileSync(absolute);
      return {file:repoPath(absolute), sha256:sha256(data)};
    })
  };
  const serialized = JSON.stringify(record, null, 2) + '\n';
  if (check) {
    if (textFile(output) !== serialized) throw Error('제작 이력과 현재 파일이 다릅니다: ' + output);
  } else {
    fs.writeFileSync(output, serialized);
  }
  console.log((check ? '확인 ' : '기록 ') + repoPath(output));
}

try { await main(process.argv.slice(2)); }
catch (error) { console.error(error.message); process.exitCode = 1; }
