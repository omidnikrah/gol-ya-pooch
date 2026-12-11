import GameRoomPage from '@gol-ya-pooch/frontend/pages/GameRoom';
import HomePage from '@gol-ya-pooch/frontend/pages/Home';
import { trackPageView } from '@gol-ya-pooch/frontend/utils';
import { useEffect } from 'react';
import { Route, Router, useLocation } from 'wouter';

const PageViewTracker = () => {
  const [location] = useLocation();

  useEffect(() => {
    trackPageView(location);
  }, [location]);

  return null;
};

export const AppRouter = () => {
  return (
    <Router>
      <PageViewTracker />
      <Route path="/" component={HomePage} />
      <Route path="/game/:gameId" component={GameRoomPage} />
    </Router>
  );
};
