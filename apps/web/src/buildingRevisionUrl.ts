import reviewed from './buildingRevisions.json';
const revisions: Record<string,string> = reviewed;

export function buildingRevisionUrl(source: string) {
  const match = /^(.*\/studies\/)seoul-100\/(PT-\d+)_([^/]+)\.glb$/.exec(source);
  if (!match) return;
  const [, directory, id] = match;
  const revision = revisions[id];
  if (revision) return directory + 'model-rules/models/' + id + '_' + revision + '.glb';
}
