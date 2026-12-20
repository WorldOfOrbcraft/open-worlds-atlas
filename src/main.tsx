import { createRoot } from 'react-dom/client'
import { App } from './app/App'
import '@dajiaohuang/orbcraft/styles/tokens.css'
import '@dajiaohuang/orbcraft/styles/base.css'
import '@dajiaohuang/orbcraft/styles/components.css'
import '@dajiaohuang/orbcraft/styles/ui.css'
import '@dajiaohuang/orbcraft/styles/kit.css'
import './style.css'

createRoot(document.getElementById('root')!).render(<App />)
