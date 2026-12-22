type BackHandler = () => boolean;

const handlers: BackHandler[] = [];

/** Last registered handler runs first, matching overlay stacking. */
export const pushBackHandler = (handler: BackHandler) => {
  handlers.push(handler);
  return () => {
    const index = handlers.lastIndexOf(handler);
    if (index >= 0) handlers.splice(index, 1);
  };
};

export const runBackHandlers = () => {
  for (let index = handlers.length - 1; index >= 0; index -= 1) {
    if (handlers[index]()) return true;
  }
  return false;
};
