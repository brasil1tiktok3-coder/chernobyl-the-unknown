/** Decide whether the interaction key enters or leaves the shelter. */
export function getShelterAction(inside: boolean, distanceToDoor: number): 'enter' | 'leave' | null {
  if (inside) return 'leave';
  return distanceToDoor < 6 ? 'enter' : null;
}
