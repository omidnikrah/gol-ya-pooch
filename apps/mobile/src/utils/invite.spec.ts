import { claimInvite, roomIdFromInviteUrl } from './inviteLink';

describe('roomIdFromInviteUrl', () => {
  it('reads a short code or a UUID from the invite path', () => {
    expect(
      roomIdFromInviteUrl('https://gol-ya-pooch.apps.omid.toys/game/123456'),
    ).toBe('123456');
    expect(
      roomIdFromInviteUrl(
        'https://gol-ya-pooch.apps.omid.toys/game/1b9b2c03-33cf-47bc-866e-ba70358b8fce',
      ),
    ).toBe('1b9b2c03-33cf-47bc-866e-ba70358b8fce');
  });

  it('ignores links that are not a room invite', () => {
    expect(roomIdFromInviteUrl('https://gol-ya-pooch.apps.omid.toys/')).toBe(
      null,
    );
    expect(
      roomIdFromInviteUrl('https://gol-ya-pooch.apps.omid.toys/game/'),
    ).toBe(null);
  });
});

describe('claimInvite', () => {
  it('accepts a link once, then ignores the duplicate delivery', () => {
    const url = 'https://gol-ya-pooch.apps.omid.toys/game/654321';
    expect(claimInvite(url)).toBe(true);
    expect(claimInvite(url)).toBe(false);
  });
});
