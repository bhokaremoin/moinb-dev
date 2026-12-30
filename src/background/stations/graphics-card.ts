import { createGraphicsCardModel } from "./graphics-card-model";
import { createPlatform, type Station } from "./station";

/** A graphics card with spinning fans that slowly opens up and closes again. */
export function createGraphicsCard(): Station {
  const group = createPlatform();
  const card = createGraphicsCardModel();
  card.group.scale.setScalar(0.42);
  group.add(card.group);

  return {
    group,
    height: 1.15,
    update: (seconds) => {
      card.update(seconds, 0.5 + Math.sin(seconds * 0.5) * 0.4);
      card.group.position.y = 0.62 + Math.sin(seconds * 0.8) * 0.03;
    },
  };
}
