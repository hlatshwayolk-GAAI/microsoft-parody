# Unified Desktop Productivity Suite

A full-featured desktop productivity suite built with **React**, **Vite**, and **Electron**. Includes a Word Processor, Spreadsheet Editor, Slides Editor, and PDF Viewer — all in one unified application.

## Features

- 📝 **Word Processor** — Rich text editing powered by Tiptap (with tables & images)
- 📊 **Spreadsheet** — Full spreadsheet editor with FortuneSheet
- 📽️ **Slides** — Presentation editor with Konva canvas
- 📄 **PDF Viewer** — View, merge, split, and download PDFs via pdf-lib & react-pdf
- 📁 **File Management** — Open local files (docx, xlsx, pptx, pdf, txt, csv, etc.)
- 🖥️ **Desktop App** — Runs as a native Electron window with file associations

## Getting Started

### Prerequisites
- [Node.js](https://nodejs.org/) v18+
- npm

### Install
```bash
npm install --legacy-peer-deps
```

### Run in Development
```bash
npm run dev:electron
```
This starts both the Vite frontend and Express backend, then launches the Electron window.

### Build for Production
```bash
npm run build:electron
```
The packaged app will be in the `release/` folder.

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18, TypeScript, Vite |
| Editors | Tiptap, FortuneSheet, Konva |
| PDF | react-pdf, pdf-lib |
| Backend | Express.js |
| Desktop | Electron |

## License

MIT
