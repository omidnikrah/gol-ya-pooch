import { TeamNames } from '@gol-ya-pooch/shared';

import pigeon from '../assets/pigeon.svg?url';
import capRed from '../assets/rivals/cap-red.svg?url';
import capTeal from '../assets/rivals/cap-teal.svg?url';
import flatRed from '../assets/rivals/flat-red.svg?url';
import flatTeal from '../assets/rivals/flat-teal.svg?url';
import hatRed from '../assets/rivals/hat-red.svg?url';
import hatTeal from '../assets/rivals/hat-teal.svg?url';
import rooster from '../assets/rooster.svg?url';

/** Pigeons against roosters, the two birds of old Tehran rooftops. */
export const TEAMS: Record<
  TeamNames,
  { color: 'teal' | 'red'; emblem: string; rivals: string[] }
> = {
  teamA: {
    color: 'teal',
    emblem: pigeon,
    rivals: [hatTeal, flatTeal, capTeal],
  },
  teamB: { color: 'red', emblem: rooster, rivals: [hatRed, flatRed, capRed] },
};
