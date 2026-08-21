import ReactDOM from 'react-dom/client';
import Game from '@/Game';
import { Analytics } from '@vercel/analytics/react';

const root = ReactDOM.createRoot(document.getElementById('root')!);
root.render(
    <>
        <Game />
        <Analytics />
    </>
);
