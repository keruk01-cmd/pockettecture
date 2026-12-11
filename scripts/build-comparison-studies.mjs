// Rebuild the original comparison set before adding the next guide's revisions.
await import('./build-model-comparison.mjs');
await import('./build-urban-revisions.mjs');
await import('./build-ddp-roof.mjs');
await import('./build-ddp-cubes.mjs');
await import('./check-ddp-cubes.mjs');
await import('./build-animal-revisions.mjs');
await import('./check-animal-revisions.mjs');
await import('./build-civic-cube-revisions.mjs');
await import('./check-civic-cube-revisions.mjs');
await import('./build-civic-site-studies.mjs');
await import('./build-gimpo-terminal-revision.mjs');
await import('./check-civic-site-studies.mjs');
