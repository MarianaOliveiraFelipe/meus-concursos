import { createRoot } from 'react-dom/client'
import { App } from './App'
import './index.css'

navigator.storage?.persist?.() // pede ao navegador para não descartar os dados
createRoot(document.getElementById('root')!).render(<App />)
