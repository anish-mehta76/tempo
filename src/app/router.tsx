import { HashRouter, Route, Routes, useLocation } from 'react-router-dom';
import { AnimatePresence } from 'motion/react';
import { TabBar } from './TabBar';
import { routes } from './routes';
import TodayScreen from '../features/dashboard';
import OnboardingScreen from '../features/onboarding';
import InterventionScreen from '../features/intervention';
import ReviewScreen from '../features/review';
import UnlockScreen from '../features/unlock';
import DecksScreen from '../features/decks';
import DeckDetailScreen from '../features/decks/DeckDetailScreen';
import SocialScreen from '../features/social';
import SettingsScreen from '../features/settings';

/** Full-screen flows hide the tab bar. */
const FULL_SCREEN = [routes.onboarding, routes.intervene, routes.review, routes.unlock];

function AppRoutes() {
  const location = useLocation();
  const showTabs = !FULL_SCREEN.some((p) => location.pathname.startsWith(p));
  return (
    <>
      <AnimatePresence mode="wait">
        <Routes location={location} key={location.pathname}>
          <Route path={routes.today} element={<TodayScreen />} />
          <Route path={routes.onboarding} element={<OnboardingScreen />} />
          <Route path={routes.intervene} element={<InterventionScreen />} />
          <Route path={routes.review} element={<ReviewScreen />} />
          <Route path={routes.unlock} element={<UnlockScreen />} />
          <Route path={routes.decks} element={<DecksScreen />} />
          <Route path="/decks/:deckId" element={<DeckDetailScreen />} />
          <Route path={routes.social} element={<SocialScreen />} />
          <Route path={routes.settings} element={<SettingsScreen />} />
          <Route path="*" element={<TodayScreen />} />
        </Routes>
      </AnimatePresence>
      {showTabs && <TabBar />}
    </>
  );
}

export function AppRouter() {
  return (
    <HashRouter>
      <AppRoutes />
    </HashRouter>
  );
}
