import assert from 'node:assert/strict';
import {validateStyleMin} from '@maplibre/maplibre-gl-style-spec';
import {pixelStyle} from '../apps/web/src/mapStyle.ts';
const errors=validateStyleMin(pixelStyle);
assert.deepEqual(errors.map(e=>e.message),[]);
console.log('MapLibre style schema: valid');
