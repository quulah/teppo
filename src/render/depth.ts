import type { World, ZoneName } from '../sim/types';

/** The zone at `depth`, the next one down, and how far between their tops the depth lies. */
export function zoneBlend(
  world: World,
  depth: number,
): { from: ZoneName; to: ZoneName; t: number } {
  const zones = world.zones;
  let i = 0;
  while (i < zones.length - 1 && depth >= zones[i + 1].top) i++;
  if (i === zones.length - 1) return { from: zones[i].name, to: zones[i].name, t: 0 };
  const t = (depth - zones[i].top) / (zones[i + 1].top - zones[i].top);
  return { from: zones[i].name, to: zones[i + 1].name, t: Math.max(0, Math.min(1, t)) };
}
