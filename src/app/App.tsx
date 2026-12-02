import { TempoProvider } from './TempoProvider';
import { AppRouter } from './router';

export function App() {
  return (
    <TempoProvider>
      <AppRouter />
    </TempoProvider>
  );
}
