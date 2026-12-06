import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import favicon from '../../brand/svg/aven-favicon.svg?url';
import './styles/tokens.css';
import './styles/app.css';
import './styles/pages.css';

const link = document.createElement('link');
link.rel = 'icon';
link.href = favicon;
document.head.appendChild(link);

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>);
