import express from 'express';
import cors from 'cors';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import mime from 'mime';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const port = 3001;

app.use(cors());
app.use(express.json({ limit: '50mb' }));

const DOCS_DIR = process.env.DOCS_DIR || path.join(__dirname, 'documents');

if (!fs.existsSync(DOCS_DIR)) {
  fs.mkdirSync(DOCS_DIR, { recursive: true });
}

app.get('/api/documents', (req, res) => {
  try {
    const files = fs.readdirSync(DOCS_DIR).map(file => {
      const stats = fs.statSync(path.join(DOCS_DIR, file));
      return { name: file, modified: stats.mtime, size: stats.size };
    });
    res.json(files);
  } catch (err) {
    res.status(500).json({ error: 'Failed to read directory' });
  }
});

// JSON endpoint for Text/JSON files
app.get('/api/documents/:name', (req, res) => {
  try {
    const filePath = path.join(DOCS_DIR, req.params.name);
    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ error: 'Document not found' });
    }
    const content = fs.readFileSync(filePath, 'utf8');
    res.json({ name: req.params.name, content });
  } catch (err) {
    res.status(500).json({ error: 'Failed to read document' });
  }
});

// Raw fallback endpoint for PDFs/Binaries
app.get('/api/documents/raw/:name', (req, res) => {
  try {
    const filePath = path.join(DOCS_DIR, req.params.name);
    if (!fs.existsSync(filePath)) {
      return res.status(404).send('Not found');
    }
    const ext = path.extname(filePath).toLowerCase();
    let contentType = 'application/octet-stream';
    if (ext === '.pdf') contentType = 'application/pdf';
    else if (ext === '.docx' || ext === '.doc') contentType = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
    else if (ext === '.xlsx' || ext === '.xls' || ext === '.csv') contentType = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
    else if (ext === '.pptx' || ext === '.ppt') contentType = 'application/vnd.openxmlformats-officedocument.presentationml.presentation';
    else if (ext === '.txt') contentType = 'text/plain';
    
    res.setHeader('Content-Type', contentType);
    const buffer = fs.readFileSync(filePath);
    res.send(buffer);
  } catch (err) {
    console.error("raw send error", err);
    res.status(500).send('Failed to read file');
  }
});

app.post('/api/documents', (req, res) => {
  try {
    const { name, content } = req.body;
    if (!name || content === undefined) {
      return res.status(400).json({ error: 'Name and content are required' });
    }
    const filePath = path.join(DOCS_DIR, name);
    // If it's a PDF base64 payload, decode and save. Else assume UTF8.
    if (content.startsWith('data:')) {
      const parts = content.split('base64,');
      if (parts.length > 1) {
        fs.writeFileSync(filePath, parts[1], 'base64');
      } else {
        fs.writeFileSync(filePath, content, 'utf8');
      }
    } else {
      fs.writeFileSync(filePath, content, 'utf8');
    }
    
    const stats = fs.statSync(filePath);
    res.json({ success: true, name, modified: stats.mtime });
  } catch (err) {
    res.status(500).json({ error: 'Failed to save document' });
  }
});

// Import an external file path into the documents folder
app.post('/api/import', (req, res) => {
  try {
    const { filePath } = req.body;
    if (!filePath || !fs.existsSync(filePath)) {
      return res.status(400).json({ error: 'Valid file path required' });
    }
    const name = path.basename(filePath);
    const destPath = path.join(DOCS_DIR, name);
    fs.copyFileSync(filePath, destPath);
    res.json({ success: true, name });
  } catch (err) {
    res.status(500).json({ error: 'Failed to import file' });
  }
});

app.listen(port, () => {
  console.log(`Backend shared services running on http://localhost:${port}`);
});
