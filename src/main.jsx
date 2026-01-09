import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import './lib/i18n'
import App from './App.jsx'
import { NoteView } from './components/NoteView.jsx'

const isNoteWindow = window.location.hash === '#note';

if (isNoteWindow) {
  document.documentElement.dataset.window = 'note';
  document.body.dataset.window = 'note';
}

const rootElement = document.getElementById('root');
if (isNoteWindow && rootElement) {
  rootElement.dataset.window = 'note';
}

createRoot(rootElement).render(
  <StrictMode>
    {isNoteWindow ? <NoteView /> : <App />}
  </StrictMode>,
)
