import { GamePhases } from '@gol-ya-pooch/frontend/enums';

import { getHandPoses } from './handPoses';

const base = {
  playerId: 'me',
  team: 'teamA' as const,
  phase: GamePhases.PLAYING,
  currentTurn: 'teamA' as const,
  playingPlayerId: null,
  handFillingData: null,
  emptyHands: null,
};

describe('getHandPoses', () => {
  it('opens both hands of the team that does not hold the object', () => {
    expect(getHandPoses({ ...base, currentTurn: 'teamB' }).open).toEqual({
      left: true,
      right: true,
    });
  });

  it('opens only the hands that were called empty', () => {
    expect(getHandPoses(base).open).toEqual({ left: false, right: false });
    expect(getHandPoses({ ...base, emptyHands: { me: 'left' } }).open).toEqual({
      left: true,
      right: false,
    });
    expect(getHandPoses({ ...base, emptyHands: { me: 'both' } }).open).toEqual({
      left: true,
      right: true,
    });
  });

  it('makes the giver and the receiver reach towards each other', () => {
    const filling = {
      ...base,
      phase: GamePhases.SPREADING_OBJECT,
      handFillingData: {
        fromPlayerId: 'me',
        toPlayerId: 'mate',
        direction: 'left' as const,
        filledHands: ['mate'],
      },
    };

    expect(getHandPoses(filling).reachingHand).toBe('left');
    expect(getHandPoses({ ...filling, playerId: 'mate' }).reachingHand).toBe(
      'right',
    );
    expect(
      getHandPoses({ ...filling, playerId: 'other' }).reachingHand,
    ).toBeNull();
  });
});
