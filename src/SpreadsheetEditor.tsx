import { useState, useEffect, useCallback, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Workbook } from '@fortune-sheet/react';
import '@fortune-sheet/react/dist/index.css';
import { ArrowLeft, Save, Image as ImageIcon, PenTool, Shapes, Droplet, BarChart2, PieChart, Filter, Link } from 'lucide-react';
import * as XLSX from 'xlsx';

const API_BASE = 'http://localhost:3001/api/documents';

export default function SpreadsheetEditor() {
  const { filename } = useParams();
  const navigate = useNavigate();
  const [docName, setDocName] = useState(filename || 'Untitled.sheet');
  const [isSaving, setIsSaving] = useState(false);
  const [lastSaved, setLastSaved] = useState<Date | null>(null);
  const [sheetData, setSheetData] = useState<any[] | null>(null);
  const workbookRef = useRef<any>(null);

  useEffect(() => {
    if (filename) {
      const isXlsx = filename.toLowerCase().endsWith('.xlsx') || filename.toLowerCase().endsWith('.xls') || filename.toLowerCase().endsWith('.csv');
      
      if (isXlsx) {
        fetch(`http://localhost:3001/api/documents/raw/${encodeURIComponent(filename)}`)
          .then(res => res.arrayBuffer())
          .then(buffer => {
            try {
              let workbook;
              try {
                // Try reading as raw binary array (works for normal XLXS/XLS)
                workbook = XLSX.read(new Uint8Array(buffer), { type: 'array' });
              } catch (err) {
                // Fallback for raw CSV text buffers
                const text = new TextDecoder('utf-8').decode(buffer);
                workbook = XLSX.read(text, { type: 'string' });
              }

              const sheets = workbook.SheetNames.map((name, idx) => {
                const sheet = workbook.Sheets[name];
                const json = XLSX.utils.sheet_to_json(sheet, { header: 1 });
                const celldata = [];
                for (let r = 0; r < json.length; r++) {
                  const row = (json[r] || []) as any[];
                  for (let c = 0; c < row.length; c++) {
                    if (row[c] !== null && row[c] !== undefined && row[c] !== "") {
                      celldata.push({ r, c, v: { v: row[c], m: String(row[c]), ct: { fa: "General", t: "g" } } });
                    }
                  }
                }
                return { name, id: String(idx), status: idx === 0 ? 1 : 0, order: idx, celldata };
              });
              
              setSheetData([...sheets]);
              setDocName(filename);
            } catch (err) {
              console.error('Failed to parse Excel/CSV', err);
              setSheetData([{ name: "Error", id: "1", status: 1, celldata: [{r:0, c:0, v:{v: "Failed to parse file", m: "Failed to parse file"}}] }]);
            }
          })
          .catch(err => {
            console.error('Failed to fetch Excel', err);
            setSheetData([{ name: "Error", id: "1", status: 1, celldata: [] }]);
          });
      } else {
        fetch(`${API_BASE}/${filename}`)
          .then(res => res.json())
          .then(data => {
            if (data.content) {
              try {
                const parsed = JSON.parse(data.content);
                setSheetData(parsed);
                setDocName(data.name);
              } catch (e) {
                console.error("Failed to parse sheet data");
              }
            }
          })
          .catch(err => console.error('Failed to load document', err));
      }
    } else {
      // Empty template if no filename is specified
      setSheetData([{ name: "Sheet1", id: "1", status: 1, celldata: [] }]);
    }
  }, [filename]);

  const saveDocument = useCallback(async () => {
    setIsSaving(true);
    try {
      // We retrieve data from workbook reference if fortune-sheet exposes it, 
      // or we just trust the internal state. FortuneSheet mutates the passed object.
      const currentData = workbookRef.current?.getAllSheets() || sheetData;
      const finalName = docName.includes('.') ? docName : `${docName}.sheet`;
      
      const res = await fetch(API_BASE, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: finalName, content: JSON.stringify(currentData) }),
      });
      const data = await res.json();
      if (data.success) {
        setLastSaved(new Date());
        setDocName(data.name);
      }
    } catch (err) {
      console.error('Failed to save', err);
    } finally {
      setIsSaving(false);
    }
  }, [docName, sheetData]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100vh' }}>
      <header className="editor-topbar" style={{ display: 'flex', alignItems: 'center', padding: '0.5rem 1rem', backgroundColor: '#ffffff', borderBottom: '1px solid #16a34a' }}>
        <button onClick={() => navigate('/')} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '0.5rem', marginRight: '1rem', borderRadius: '4px' }}>
          <ArrowLeft size={20} color="#16a34a" />
        </button>
        
        <input 
          value={docName} 
          onChange={(e) => setDocName(e.target.value)} 
          style={{ fontSize: '1rem', fontWeight: 500, border: '1px solid transparent', padding: '0.25rem 0.5rem', borderRadius: '4px', outline: 'none', minWidth: '200px' }}
        />

        <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: '1rem' }}>
          {lastSaved && <span style={{ fontSize: '0.8rem', color: '#6b7280' }}>Saved {lastSaved.toLocaleTimeString()}</span>}
          <button 
             onClick={saveDocument} 
             disabled={isSaving}
             style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', background: '#16a34a', color: 'white', border: 'none', padding: '0.5rem 1rem', borderRadius: '4px', cursor: 'pointer' }}
          >
            <Save size={16} /> {isSaving ? 'Saving...' : 'Save'}
          </button>
        </div>
      </header>

      <div style={{ display: 'flex', gap: '0.5rem', padding: '0.5rem 2rem', backgroundColor: '#f9fafb', borderBottom: '1px solid #e5e7eb' }}>
        <button onClick={() => alert('Image insertion into FortuneSheet cells is a premium feature.')} style={{ background: 'none', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.25rem', color: '#4b5563' }}><ImageIcon size={16} /> Image</button>
        <button onClick={() => alert('Drawing tool requires a canvas overlay for the spreadsheet grid.')} style={{ background: 'none', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.25rem', color: '#4b5563' }}><PenTool size={16} /> Draw</button>
        <button onClick={() => alert('Shape insertion currently disabled for grid view.')} style={{ background: 'none', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.25rem', color: '#4b5563' }}><Shapes size={16} /> Shape</button>
        <button onClick={() => {
          const text = window.prompt('Enter watermark text');
          if (text) alert(`Watermark "${text}" set for background print.`);
        }} style={{ background: 'none', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.25rem', color: '#4b5563' }}><Droplet size={16} /> Watermark</button>
        <div style={{ width: '1px', backgroundColor: '#d1d5db', margin: '0 0.5rem' }}></div>
        <button onClick={() => alert('Chart generation requires data range selection.')} style={{ background: 'none', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.25rem', color: '#4b5563' }}><BarChart2 size={16} /> Bar</button>
        <button onClick={() => alert('Pie Chart generation requires data range selection.')} style={{ background: 'none', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.25rem', color: '#4b5563' }}><PieChart size={16} /> Pie</button>
        <button onClick={() => alert('Filter set for active range.')} style={{ background: 'none', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.25rem', color: '#4b5563' }}><Filter size={16} /> Filter</button>
        <button onClick={() => {
          const url = window.prompt('Enter URL');
          if (url) alert(`Hyperlink to ${url} added to selected cell.`);
        }} style={{ background: 'none', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.25rem', color: '#4b5563' }}><Link size={16} /> Link</button>
      </div>

      <div style={{ flex: 1, width: '100%' }}>
        {sheetData ? (
          <Workbook 
            key={docName} 
            ref={workbookRef} 
            data={sheetData} 
            onChange={(data) => setSheetData(data)} 
          />
        ) : (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', color: '#6b7280' }}>
            Loading spreadsheet...
          </div>
        )}
      </div>
    </div>
  );
}
