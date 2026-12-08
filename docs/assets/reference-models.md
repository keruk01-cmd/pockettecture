# Reference model batch — 2026-12-07

The supplied `POCKETTECTURE_Seoul_Monuments_200.md` has 200 entries. 61 match existing IDs; 139 are new. Retaining the original 100 produces a 239-item candidate catalog. The live collection currently contains **105** models, not 200 or 239.

Rebuilt: PT-002 Jongmyo, PT-006 City Hall, PT-007 DDP, PT-046 Photography Museum, PT-049 Buk-Seoul Museum, PT-065 Gocheok Dome, PT-082 SNU MoA. Added: PT-110 Amorepacific, PT-142 SPACE old building, PT-179 Nakwon, PT-229 Banpo/Jamsu bridges, PT-236 Dreammaru.

Each revised model's manifest contains reference URLs and the architectural features interpreted. Photos, exterior views and available plans were reviewed; these voxel models are interpretations, not measured reconstructions. SPACE represents the historic brick building, not the entire present museum complex. Bridge lengths and all display scales are simplified. Reference photographs remain in the local research cache and are not redistributed.

`scripts/seoul-200-catalog.json` preserves old IDs and tracks pending work. Unbuilt rows do not create map markers or collection entries. Other existing assets still need reference review. Collection persistence continues using the original IDs.

Rebuild and promote this batch:

1. `node scripts/build-reference-revisions.mjs`
2. `node scripts/promote-reference-batch.mjs` (new-location provenance is cached in `.local/model-references/priority-locations.json`; regenerate with `node scripts/locate-priority-five.mjs` and review selected results if absent)
3. `node scripts/package-reference-studies.mjs`
4. `node scripts/check-seoul-100.mjs`

If running the legacy 100-model generators, run the promotion step afterward before packaging. `build-landmark-locations.mjs` is the legacy 100-location generator; promotion restores the extra five and revised filenames. Do not regenerate ID allocation casually: the newly assigned IDs are now collectible.

The gallery and globe use the same updated manifest/GLBs; the original five-model gallery also receives the City Hall and DDP revisions. The gallery's reference filter exposes this 12-model batch. Original preview overview boards are historical v01 artwork.

## Traffic and globe follow-up

Vehicle assembly/dispersal takes 0.18 seconds at route endpoints and during fleet replacement. Route-end distance is derived from vehicle speed so buses and bikes do not dissolve more slowly. The bus now has a taller, shorter stepped body, roof, expressive windshield eyes, headlights, smile, mirrors and entrance door. Green/blue weighting remains unchanged.

Default camera distance/altitude changed from 320/170 to 430/225; maximum changed from 1800/1100 to 2400/1450. The 256×256 terrain mesh and backing globe 8 units below the nominal surface prevent coarse terrain chords intersecting the globe. The near plane is now 5 instead of 1. A regression checks wide-map triangle interiors against the backing radius. Mobile GPU rendering still needs on-device visual confirmation.
