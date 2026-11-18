import { createRoot } from 'react-dom/client';
import '@fontsource-variable/bricolage-grotesque';
import '@fontsource-variable/instrument-sans';
import '@fontsource-variable/alexandria';
import '@fontsource-variable/noto-sans-arabic';
import App from './App.jsx';
import './styles.css';
import './pages.css';

createRoot(document.getElementById('root')).render(<App />);
