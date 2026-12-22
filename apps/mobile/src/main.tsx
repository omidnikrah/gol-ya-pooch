import * as ReactDOM from 'react-dom/client';

import App from './app';
import { setupAudio } from './audio';
import { restoreLanguage } from './language';
import { setupNative } from './native';
import './styles.css';

restoreLanguage();
setupAudio();
setupNative();

const root = ReactDOM.createRoot(
  document.getElementById('root') as HTMLElement,
);

root.render(<App />);
