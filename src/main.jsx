import { createRoot } from 'react-dom/client';
import { StoreProvider } from './store.jsx';
import App from './App.jsx';
import './styles.css';
import { swAnmelden } from './pwa.jsx';

swAnmelden();

createRoot(document.getElementById('root')).render(<StoreProvider><App /></StoreProvider>);
