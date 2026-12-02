import { MockTempoProvider } from './MockTempoProvider';
import { AppRouter } from './router';

export function App() {
  return (
    <MockTempoProvider>
      <AppRouter />
    </MockTempoProvider>
  );
}
