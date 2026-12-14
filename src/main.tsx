import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
// Písma jsou součástí buildu (ne z Google Fonts), aby se IP adresy hráčů neposílaly Googlu.
import '@fontsource/jetbrains-mono/400.css'
import '@fontsource/jetbrains-mono/600.css'
import '@fontsource/jetbrains-mono/800.css'
import '@fontsource/pixelify-sans/400.css'
import '@fontsource/pixelify-sans/600.css'
import '@fontsource/pixelify-sans/700.css'
import './styles.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
