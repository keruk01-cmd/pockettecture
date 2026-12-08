# Seoul globe terrain

The globe surface uses actual DEM elevation. Default vertical exaggeration is 1×; the map's 산 높이 selector offers 1×, 2×, 3× and 4×. Horizontal geography is unchanged. Contour overlays and their GeoJSON source have been removed from the displayed map; the DEM remains active.

`public/terrain/seoul-elevation.json` contains a 301 × 251 grid covering 126.75–127.20° E, 37.42–37.72° N. It is decoded from AWS Mapzen Terrarium elevation tiles, with approximately 130 m sampling. This is regional terrain, not surveyed building foundations. Source and attribution: https://registry.opendata.aws/terrain-tiles/ and https://github.com/tilezen/joerd/blob/master/docs/attribution.md . Rebuild both elevation and contour assets using `node scripts/build-seoul-contours.mjs`.

The 128 × 128 segment map mesh uses bilinear DEM sampling and recomputed normals. Landmarks, background buildings, GPS character and road traffic use the same multiplied elevation. Clouds and balloons add their altitude above terrain. The camera follows the center elevation and checks clearance under its own position. Ground mesh participates in selection so terrain can occlude buildings.

Tile idle notifications queue a commit for the animation frame, including while dragging. The commit updates geometry, objects and texture before the world rotation is calculated from the new origin. Texture repaint is gated on matching map center/zoom to the mesh snapshot. Duplicate idle notifications avoid geometry/route rebuilds. These changes remove the one-frame stale-origin rotation and reduce per-commit mesh work by about fourfold; real mobile frame timing still needs device verification.

Outside the DEM extent, elevation is zero. A loading/failure status is visible beside the selector; failed loading leaves the previous flat surface rather than inventing hills. Large building bases and water routes are sampled at their anchor positions; this does not create leveled foundations or hydrologically flatten river surfaces.

Verification covers bilinear interpolation, DEM dimensions/ranges, mountain versus river elevation, 1–4× mesh/landmark/character alignment, finite normals, camera clearance and existing globe regression tests. `node scripts/render-terrain-study.mjs` generates CPU geometry studies at 1×, 2× and 4× in `.local/previews`; these are not browser screenshots. Final mobile WebGL appearance remains to be visually checked in the app.
