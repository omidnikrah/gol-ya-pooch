export const Events = {
  CREATE_GAME_ROOM: 'game:room:create',
  CREATE_BOT_GAME_ROOM: 'game:room:createWithBot',
  GAME_ROOM_CREATED: 'game:room:created',
  JOIN_GAME_ROOM: 'game:room:join',
  GAME_ROOM_JOINED: 'game:room:joined',
  GAME_COIN_FLIP: 'game:room:coinFlip',
  GAME_COIN_FLIP_RESULT: 'game:room:coinFlipResult',
  GAME_FINISHED: 'game:room:finished',
  GET_ROOM_INFO: 'game:room:getInfo',
  ROOM_INFO_FETCHED: 'game:room:infoFetched',
  GAME_STATE_UPDATED: 'game:room:stateUpdated',
  GAME_SYNC: 'game:room:sync',
  LEAVE_GAME_ROOM: 'game:room:leave',
  GAME_REMATCH: 'game:room:rematch',
  SESSION: 'session',

  CHANGE_OBJECT_LOCATION: 'game:object:changeLocation',
  OBJECT_LOCATION_CHANGED: 'game:object:locationChanged',
  GUESS_OBJECT_LOCATION: 'game:object:guessLocation',
  GUESS_LOCATION_RESULT: 'game:object:guessResult',

  REQUEST_EMPTY_HAND: 'game:opponent:requestEmptyHand',
  REQUEST_EMPTY_PLAY: 'game:opponent:requestEmptyPlay',

  REACH_EMPTY_PLAYS_LIMIT: 'game:team:reachEmptyPlaysLimit',

  PLAYER_JOINED: 'game:player:joined',
  PLAYER_LEFT: 'game:player:left',
  PLAYER_READY: 'game:player:ready',
  PLAYER_READY_CONFIRMED: 'game:player:readyConfirmed',
  PLAYER_PLAYING: 'game:player:playing',
  PLAYER_RECEIVE_OBJECT: 'game:player:receiveObject',
  PLAYER_FILL_HAND: 'game:player:fillHand',
  PLAYER_EMPTY_HAND: 'game:player:emptyHand',
  PLAYER_PRESENCE: 'game:player:presence',

  GAME_EXCEPTION: 'exception',
};
