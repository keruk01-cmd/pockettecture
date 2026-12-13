import {VoxelModel} from './seoul-study-models.mjs';

// Street elevation faces +Z. Coordinates are one-metre design approximations.
export function seoulMaru() {
  const model = new VoxelModel('PT-099', '서울도시건축전시관', 'Seoul Hall of Urbanism & Architecture');
  const concrete = '#bebbb3', pale = '#dbd6c9', glazing = '#537078';
  model.box(-25, 0, -15, 25, 0, 14, '#bcb8ab', 'site');

  // The cathedral approach meets the back of the roof at the higher grade.
  for (let z = -14; z <= 10; z++) {
    const grade = Math.max(0, Math.min(4, Math.floor((9-z)/5)));
    if (grade > 0) model.box(-24, 1, z, 24, grade, z, '#b9b4a7', 'site');
  }
  // Excavate the open frontage before inserting the inset entrance and columns.
  model.cut(-21, 1, -8, 21, 5, 11);
  model.box(-20, 1, -9, 20, 3, 6, concrete);
  model.box(-19, 1, 7, 19, 3, 7, glazing);
  for (const x of [-20, -7, -1, 12, 19]) model.box(x, 1, 9, x, 3, 9, concrete);
  model.box(-22, 4, -11, 21, 4, 10, pale);

  // The diagonal flight is open to the sky. It meets the upper paving at the back.
  for (let step = 0; step < 4; step++) {
    const x = 1 + step, z = 8 - 2*step;
    model.cut(x, 1, z-1, x+2, 5, z);
    model.box(x, 1, z-1, x+2, step+1, z, '#9e9b93');
  }
  // Short lift head and flush areas of planting interrupt the stone roof.
  model.box(15, 5, -4, 17, 7, -2, '#b3b9b6');
  model.box(15, 6, -2, 16, 7, -2, '#7e9295');
  for (let z = -10; z <= 0; z++) {
    const end = -10 + (z+10);
    model.box(-18, 4, z, end, 4, z, '#9b9b74', 'landscape');
  }
  // Clear balustrade ends at the grade-level connection to the church square.
  model.box(-22, 5, 10, 21, 5, 10, '#c5d2cb', 'glass');
  model.box(-22, 5, -6, -22, 5, 9, '#c5d2cb', 'glass');
  model.box(21, 5, -3, 21, 5, 9, '#c5d2cb', 'glass');
  return model.finish();
}
