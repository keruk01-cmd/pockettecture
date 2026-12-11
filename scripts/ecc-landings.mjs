export function extendEccLandings(study, cells, flare) {
  for (const direction of [-1, 1]) {
    const seam = cells.filter(cell => cell.z === direction * 44);
    const top = new Map();
    for (const cell of seam) top.set(cell.x, Math.max(top.get(cell.x) ?? 0, cell.y));
    const landing = top.get(0);
    for (let offset = 1; offset <= 5; offset++) {
      const z = direction * (44 + offset);
      for (let x = -22; x <= 22; x++) {
        const level = Math.round(top.get(x) + (landing - top.get(x)) * (offset - 1) / 4);
        const paved = Math.abs(x) <= 5 + (flare ? (offset - 1) * 3 : 0);
        study.box(x, 2, z, x, level - 1, z, '#aaa392', 'site');
        study.put(x, level, z, paved ? '#d3cfc3' : '#809573', paved ? 'site' : 'landscape');
      }
    }
  }
}
