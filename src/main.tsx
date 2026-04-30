import { createRoot } from 'react-dom/client'
import { HashRouter } from 'react-router-dom'
import { ThemeProvider } from '@/components/ThemeProvider'
import './index.css'
import App from './App.tsx'

// 修复 HashRouter 路径叠加：pathname 必须是 /，否则导航会错乱
if (window.location.pathname !== '/' && window.location.pathname !== '') {
  const hash = window.location.hash || '#/login'
  window.history.replaceState(null, '', '/' + hash)
}

createRoot(document.getElementById('root')!).render(
  <HashRouter>
    <ThemeProvider>
      <App />
    </ThemeProvider>
  </HashRouter>,
)
