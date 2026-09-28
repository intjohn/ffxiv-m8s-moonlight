import ReactDOM from 'react-dom/client';
import Game from '@/Game';
import { Analytics } from '@vercel/analytics/react';
import { SpeedInsights } from '@vercel/speed-insights/react';
import '@/i18n';

const root = ReactDOM.createRoot(document.getElementById('root')!);
root.render(
  <>
    <Game />
    <Analytics />
    <SpeedInsights sampleRate={0.1} />
  </>,
);
