import * as THREE from 'three';
import {makeAnimal, compactAnimal, eyes} from '../../../scripts/animal-study-shapes.mjs';
import {animalClips} from '../../../scripts/animal-study-motion.mjs';

const mixers = new WeakMap<THREE.Object3D, THREE.AnimationMixer>();

// The comparison GLB exporter uses these same shape, pivot and motion recipes.
export function reviewedAnimalFactory() {
  const templates = new Map<string, {route: THREE.Group; motion: THREE.AnimationClip}>();
  const material = new THREE.MeshStandardMaterial({vertexColors: true, flatShading: true, roughness: 1});
  return (kind: string) => {
    if (!Object.hasOwn(eyes, kind)) return null;
    let template = templates.get(kind);
    if (!template) {
      const figure = makeAnimal(kind);
      const {route, clips} = animalClips(figure, kind);
      compactAnimal(figure);
      const previous = new Set<THREE.Material>();
      figure.traverse(joint => {
        if (joint instanceof THREE.Mesh) {
          for (const original of [joint.material].flat()) previous.add(original);
          joint.material = material;
        }
      });
      previous.forEach(original => original.dispose());
      const movement = clips.find(clip => clip.name === (kind === 'dolphin' ? 'Swim' : 'Walk'));
      if (!movement) throw new Error('Missing reviewed movement for ' + kind);
      // The geographic anchor supplies the route. Keep all motion inside the animal.
      const motion = new THREE.AnimationClip(movement.name, movement.duration,
        movement.tracks.filter(track => !track.name.startsWith('Travel.')));
      route.position.y = -new THREE.Box3().setFromObject(route).min.y;
      template = {route, motion};
      templates.set(kind, template);
    }
    const wrapper = new THREE.Group();
    const route = template.route.clone(true);
    const mixer = new THREE.AnimationMixer(route);
    mixer.clipAction(template.motion).play();
    mixer.setTime(0);
    wrapper.add(route);
    mixers.set(wrapper, mixer);
    return wrapper;
  };
}

export function animateReviewedAnimal(model: THREE.Object3D, seconds: number) {
  const mixer = mixers.get(model);
  if (!mixer) return false;
  mixer.setTime(seconds);
  return true;
}
