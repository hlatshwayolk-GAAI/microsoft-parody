import React from 'react'
import ReactDOM from 'react-dom/client'
import { HashRouter, Routes, Route } from 'react-router-dom'
import App from './App.tsx'
import WordEditor from './WordEditor.tsx'
import SpreadsheetEditor from './SpreadsheetEditor.tsx'
import PdfViewer from './PdfViewer.tsx'
import SlidesEditor from './SlidesEditor.tsx'
import './index.css'

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <HashRouter>
      <Routes>
        <Route path="/" element={<App />} />
        
        <Route path="/word" element={<WordEditor />} />
        <Route path="/word/:filename" element={<WordEditor />} />
        
        <Route path="/spreadsheet" element={<SpreadsheetEditor />} />
        <Route path="/spreadsheet/:filename" element={<SpreadsheetEditor />} />

        <Route path="/pdf" element={<PdfViewer />} />
        <Route path="/pdf/:filename" element={<PdfViewer />} />

        <Route path="/slides" element={<SlidesEditor />} />
        <Route path="/slides/:filename" element={<SlidesEditor />} />
      </Routes>
    </HashRouter>
  </React.StrictMode>,
)
