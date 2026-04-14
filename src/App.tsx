import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { LayoutDashboard, FileText, Table, Presentation, FileCode2, Settings, Plus, File, Upload } from 'lucide-react';

const API_BASE = 'http://localhost:3001/api/documents';

function App() {
  const navigate = useNavigate();
  const [recentFiles, setRecentFiles] = useState<any[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    fetchFiles();
    
    // Handle opening file from OS launch arguments
    const params = new URLSearchParams(window.location.search || window.location.hash.split('?')[1]);
    const filePath = params.get('open');
    if (filePath) {
      const tryImport = (retries = 5) => {
        fetch('http://localhost:3001/api/import', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ filePath })
        })
        .then(res => res.json())
        .then(data => {
          if (data.name) {
            const cleanUrl = window.location.href.replace(`open=${encodeURIComponent(filePath)}`, '').replace(/\?$/, '').replace(/\?#/, '#');
            window.history.replaceState({}, document.title, cleanUrl);
            routeToFile(data.name);
          }
          else if (retries > 0) setTimeout(() => tryImport(retries - 1), 500);
        })
        .catch(err => {
          if (retries > 0) setTimeout(() => tryImport(retries - 1), 500);
          else console.error("Auto-open failed", err);
        });
      };
      tryImport();
    }
  }, []);

  const fetchFiles = () => {
    fetch(API_BASE)
      .then(res => res.json())
      .then(data => {
        const sorted = data.sort((a: any, b: any) => new Date(b.modified).getTime() - new Date(a.modified).getTime());
        setRecentFiles(sorted);
      })
      .catch(err => console.error('Failed to fetch recent files', err));
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (event) => {
      let content = event.target?.result as string;

      try {
        await fetch(API_BASE, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name: file.name, content: content }),
        });
        fetchFiles();
      } catch (err) {
        console.error("Failed to save uploaded file", err);
      }
    };

    const binaryTypes = ['application/pdf', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'application/vnd.openxmlformats-officedocument.presentationml.presentation', 'application/msword', 'application/vnd.ms-excel'];
    const isBinaryExt = file.name.endsWith('.pdf') || file.name.endsWith('.docx') || file.name.endsWith('.xlsx') || file.name.endsWith('.pptx');

    if (binaryTypes.includes(file.type) || isBinaryExt) {
      reader.readAsDataURL(file); // encode as base64 data uri
    } else {
      reader.readAsText(file);
    }
  };

  const routeToFile = (filename: string) => {
    const ext = filename.toLowerCase().split('.').pop();
    
    if (['sheet', 'xlsx', 'xls', 'csv'].includes(ext || '')) {
      navigate(`/spreadsheet/${encodeURIComponent(filename)}`);
    } else if (ext === 'pdf') {
      navigate(`/pdf/${encodeURIComponent(filename)}`);
    } else if (['slides', 'pptx', 'ppt'].includes(ext || '')) {
      navigate(`/slides/${encodeURIComponent(filename)}`);
    } else {
      // Default to Word Processor for docx, doc, txt, html, md, etc.
      navigate(`/word/${encodeURIComponent(filename)}`);
    }
  };

  return (
    <div className="shell-container">
      <input 
        type="file" 
        ref={fileInputRef} 
        style={{ display: 'none' }} 
        onChange={handleFileUpload} 
        accept=".txt,.html,.md,.sheet,.json,.pdf,.slides,.docx,.doc,.xlsx,.xls,.pptx,.ppt,.csv" 
      />

      <aside className="sidebar">
        <div className="sidebar-header">
          <h2>Productivity</h2>
        </div>
        <nav className="sidebar-nav">
          <button className="nav-item active"><LayoutDashboard size={20} /> Home</button>
          <button className="nav-item" onClick={() => navigate('/word')}><FileText size={20} /> Word</button>
          <button className="nav-item" onClick={() => navigate('/spreadsheet')}><Table size={20} /> Spreadsheet</button>
          <button className="nav-item" onClick={() => navigate('/slides')}><Presentation size={20} /> Slides</button>
          <button className="nav-item" onClick={() => navigate('/pdf')}><FileCode2 size={20} /> PDF Viewer</button>
        </nav>
        <div className="sidebar-footer">
          <button className="nav-item" onClick={() => fileInputRef.current?.click()}><Upload size={20} /> Open Local File</button>
          <button className="nav-item" style={{ marginTop: '0.5rem' }}><Settings size={20} /> Settings</button>
        </div>
      </aside>

      <main className="main-content">
        <header className="top-bar">
          <div className="search-bar">
            <input type="text" placeholder="Search files, features, and help..." />
          </div>
          <div className="user-profile">
            <div className="avatar">U</div>
          </div>
        </header>

        <div className="workspace">
          <h1>Welcome to Your Productivity Suite</h1>
          <p>Select a module to start creating, or open a recent file.</p>
          
          <div className="module-grid">
            <div className="module-card word-card" onClick={() => navigate('/word')}>
              <FileText size={40} />
              <h3>Word Processor</h3>
              <p>Create and edit documents</p>
              <button className="new-doc-btn" onClick={(e) => { e.stopPropagation(); navigate('/word'); }}>
                <Plus size={16} /> New Document
              </button>
            </div>
            <div className="module-card spreadsheet-card" onClick={() => navigate('/spreadsheet')}>
              <Table size={40} />
              <h3>Spreadsheet</h3>
              <p>Analyze data and create charts</p>
              <button className="new-doc-btn" style={{ backgroundColor: '#16a34a' }} onClick={(e) => { e.stopPropagation(); navigate('/spreadsheet'); }}>
                <Plus size={16} /> New Workbook
              </button>
            </div>
            <div className="module-card slides-card" onClick={() => navigate('/slides')}>
              <Presentation size={40} />
              <h3>Slides</h3>
              <p>Design presentations</p>
              <button className="new-doc-btn" style={{ backgroundColor: '#ea580c' }} onClick={(e) => { e.stopPropagation(); navigate('/slides'); }}>
                <Plus size={16} /> New Presentation
              </button>
            </div>
            <div className="module-card pdf-card" onClick={() => navigate('/pdf')}>
              <FileCode2 size={40} />
              <h3>PDF Viewer</h3>
              <p>View and annotate PDFs</p>
              <button className="new-doc-btn" style={{ backgroundColor: '#dc2626' }} onClick={(e) => { e.stopPropagation(); fileInputRef.current?.click(); }}>
                <Plus size={16} /> Open PDF
              </button>
            </div>
          </div>

          <div className="recent-files">
            <h2>Recent Files</h2>
            {recentFiles.length === 0 ? (
               <div className="empty-state">
               <p>No recent files yet. Start by creating a new document above or upload a local file.</p>
             </div>
            ) : (
              <div className="file-list" style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                {recentFiles.map(file => (
                  <div 
                    key={file.name} 
                    className="file-row"
                    onClick={() => routeToFile(file.name)}
                    style={{ 
                      display: 'flex', alignItems: 'center', gap: '1rem', padding: '1rem', 
                      backgroundColor: 'white', border: '1px solid #e2e8f0', borderRadius: '8px',
                      cursor: 'pointer', transition: 'all 0.2s'
                    }}
                  >
                    {file.name.endsWith('.sheet') ? <Table size={24} color="#16a34a" /> :
                     file.name.endsWith('.pdf') ? <FileCode2 size={24} color="#dc2626" /> :
                     file.name.endsWith('.slides') ? <Presentation size={24} color="#ea580c" /> :
                     <File size={24} color="#2563eb" />}
                    
                    <div style={{ flex: 1 }}>
                      <h4 style={{ margin: 0, fontSize: '1rem', fontWeight: 500 }}>{file.name}</h4>
                      <p style={{ margin: 0, fontSize: '0.8rem', color: '#64748b' }}>
                        Modified: {new Date(file.modified).toLocaleString()} • {Math.round(file.size / 1024)} KB
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}

export default App;
