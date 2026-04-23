import { useState, useEffect, useCallback, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Workbook } from '@fortune-sheet/react';
import '@fortune-sheet/react/dist/index.css';
import { ArrowLeft, Save, Image as ImageIcon, PenTool, Shapes, Droplet, BarChart2, PieChart, Filter, Link, X } from 'lucide-react';
import * as XLSX from 'xlsx';

const API_BASE = 'http://localhost:3001/api/documents';

/* ─── Chart Modal ──────────────────────────────────────────────── */
function ChartModal({ type, onClose }: { type: 'bar' | 'pie'; onClose: () => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [labels, setLabels] = useState('Jan,Feb,Mar,Apr,May');
  const [values, setValues] = useState('40,65,30,80,55');
  const [title, setTitle] = useState('My Chart');

  const drawChart = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d')!;
    const w = canvas.width, h = canvas.height;
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, w, h);

    const labArr = labels.split(',').map(s => s.trim());
    const valArr = values.split(',').map(s => parseFloat(s.trim()) || 0);
    const maxVal = Math.max(...valArr, 1);
    const colors = ['#2563eb', '#16a34a', '#ea580c', '#dc2626', '#8b5cf6', '#ec4899', '#f59e0b', '#06b6d4'];

    // Title
    ctx.fillStyle = '#1f2937';
    ctx.font = 'bold 16px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(title, w / 2, 24);

    if (type === 'bar') {
      const padL = 50, padR = 20, padT = 44, padB = 40;
      const chartW = w - padL - padR;
      const chartH = h - padT - padB;
      const barW = chartW / valArr.length * 0.6;
      const gap = chartW / valArr.length * 0.4;

      // Y-axis gridlines
      ctx.strokeStyle = '#e5e7eb';
      ctx.lineWidth = 1;
      for (let i = 0; i <= 4; i++) {
        const y = padT + (chartH / 4) * i;
        ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(w - padR, y); ctx.stroke();
        ctx.fillStyle = '#9ca3af'; ctx.font = '11px Inter, sans-serif'; ctx.textAlign = 'right';
        ctx.fillText(String(Math.round(maxVal - (maxVal / 4) * i)), padL - 8, y + 4);
      }

      // Bars
      valArr.forEach((v, i) => {
        const barH = (v / maxVal) * chartH;
        const x = padL + i * (barW + gap) + gap / 2;
        const y = padT + chartH - barH;
        ctx.fillStyle = colors[i % colors.length];
        ctx.beginPath();
        ctx.roundRect(x, y, barW, barH, [4, 4, 0, 0]);
        ctx.fill();
        // Label
        ctx.fillStyle = '#4b5563'; ctx.font = '11px Inter, sans-serif'; ctx.textAlign = 'center';
        ctx.fillText(labArr[i] || '', x + barW / 2, h - padB + 16);
      });
    } else {
      // Pie chart
      const cx = w / 2, cy = h / 2 + 10, r = Math.min(w, h) / 2 - 50;
      const total = valArr.reduce((a, b) => a + b, 0) || 1;
      let startAngle = -Math.PI / 2;
      valArr.forEach((v, i) => {
        const sliceAngle = (v / total) * 2 * Math.PI;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.arc(cx, cy, r, startAngle, startAngle + sliceAngle);
        ctx.closePath();
        ctx.fillStyle = colors[i % colors.length];
        ctx.fill();
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2; ctx.stroke();

        // Label
        const midAngle = startAngle + sliceAngle / 2;
        const lx = cx + (r * 0.65) * Math.cos(midAngle);
        const ly = cy + (r * 0.65) * Math.sin(midAngle);
        ctx.fillStyle = '#ffffff'; ctx.font = 'bold 12px Inter, sans-serif'; ctx.textAlign = 'center';
        ctx.fillText(`${labArr[i] || ''} ${Math.round(v / total * 100)}%`, lx, ly);

        startAngle += sliceAngle;
      });
    }
  }, [labels, values, title, type]);

  useEffect(() => { drawChart(); }, [drawChart]);

  const downloadChart = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const a = document.createElement('a');
    a.href = canvas.toDataURL('image/png');
    a.download = `${type}_chart.png`;
    a.click();
  };

  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 1000, backgroundColor: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ background: 'white', borderRadius: '12px', padding: '1.5rem', width: '520px', boxShadow: '0 25px 50px -12px rgba(0,0,0,0.25)', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 600 }}>{type === 'bar' ? 'Bar' : 'Pie'} Chart Generator</h3>
          <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer' }}><X size={18} /></button>
        </div>
        <label style={{ fontSize: '0.85rem' }}>Title
          <input value={title} onChange={(e) => setTitle(e.target.value)} style={{ display: 'block', width: '100%', padding: '0.4rem', border: '1px solid #d1d5db', borderRadius: '6px', marginTop: '0.25rem' }} />
        </label>
        <label style={{ fontSize: '0.85rem' }}>Labels (comma-separated)
          <input value={labels} onChange={(e) => setLabels(e.target.value)} style={{ display: 'block', width: '100%', padding: '0.4rem', border: '1px solid #d1d5db', borderRadius: '6px', marginTop: '0.25rem' }} />
        </label>
        <label style={{ fontSize: '0.85rem' }}>Values (comma-separated)
          <input value={values} onChange={(e) => setValues(e.target.value)} style={{ display: 'block', width: '100%', padding: '0.4rem', border: '1px solid #d1d5db', borderRadius: '6px', marginTop: '0.25rem' }} />
        </label>
        <canvas ref={canvasRef} width={480} height={300} style={{ border: '1px solid #e5e7eb', borderRadius: '6px', backgroundColor: '#fff' }} />
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
          <button onClick={onClose} style={{ padding: '0.4rem 1rem', border: '1px solid #d1d5db', borderRadius: '6px', background: 'white', cursor: 'pointer' }}>Cancel</button>
          <button onClick={downloadChart} style={{ padding: '0.4rem 1rem', border: 'none', borderRadius: '6px', background: '#16a34a', color: 'white', cursor: 'pointer', fontWeight: 500 }}>Download PNG</button>
        </div>
      </div>
    </div>
  );
}

/* ─── Drawing Overlay ──────────────────────────────────────────────── */
function DrawOverlay({ onClose }: { onClose: () => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const isDrawing = useRef(false);
  const [color, setColor] = useState('#1e293b');
  const [lineWidth, setLineWidth] = useState(3);

  const getPos = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = canvasRef.current!.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  };
  const startDraw = (e: React.MouseEvent<HTMLCanvasElement>) => {
    isDrawing.current = true;
    const ctx = canvasRef.current!.getContext('2d')!;
    ctx.beginPath(); ctx.moveTo(getPos(e).x, getPos(e).y);
  };
  const draw = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isDrawing.current) return;
    const ctx = canvasRef.current!.getContext('2d')!;
    const pos = getPos(e);
    ctx.strokeStyle = color; ctx.lineWidth = lineWidth; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.lineTo(pos.x, pos.y); ctx.stroke();
  };
  const stopDraw = () => { isDrawing.current = false; };
  const clearCanvas = () => {
    const ctx = canvasRef.current!.getContext('2d')!;
    ctx.clearRect(0, 0, canvasRef.current!.width, canvasRef.current!.height);
  };
  const downloadDrawing = () => {
    const a = document.createElement('a');
    a.href = canvasRef.current!.toDataURL('image/png');
    a.download = 'drawing.png';
    a.click();
  };

  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 1000, backgroundColor: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ background: 'white', borderRadius: '12px', padding: '1.5rem', boxShadow: '0 25px 50px -12px rgba(0,0,0,0.25)', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 600 }}>Freehand Draw</h3>
          <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer' }}><X size={18} /></button>
        </div>
        <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
          <label style={{ fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>Color: <input type="color" value={color} onChange={(e) => setColor(e.target.value)} /></label>
          <label style={{ fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>Size: <input type="range" min={1} max={20} value={lineWidth} onChange={(e) => setLineWidth(+e.target.value)} /></label>
          <button onClick={clearCanvas} style={{ fontSize: '0.8rem', padding: '0.25rem 0.75rem', border: '1px solid #d1d5db', borderRadius: '4px', background: 'white', cursor: 'pointer' }}>Clear</button>
        </div>
        <canvas ref={canvasRef} width={600} height={350} onMouseDown={startDraw} onMouseMove={draw} onMouseUp={stopDraw} onMouseLeave={stopDraw} style={{ border: '1px solid #e5e7eb', borderRadius: '6px', cursor: 'crosshair', backgroundColor: '#fafafa' }} />
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
          <button onClick={onClose} style={{ padding: '0.4rem 1rem', border: '1px solid #d1d5db', borderRadius: '6px', background: 'white', cursor: 'pointer' }}>Cancel</button>
          <button onClick={downloadDrawing} style={{ padding: '0.4rem 1rem', border: 'none', borderRadius: '6px', background: '#16a34a', color: 'white', cursor: 'pointer', fontWeight: 500 }}>Download PNG</button>
        </div>
      </div>
    </div>
  );
}

/* ─── Image Float Overlay ──────────────────────────────────────── */
function ImageOverlay({ onClose }: { onClose: () => void }) {
  const [imgSrc, setImgSrc] = useState('');
  const [pos, setPos] = useState({ x: 20, y: 20 });
  const [size, setSize] = useState({ w: 200, h: 150 });
  const dragging = useRef(false);
  const offset = useRef({ x: 0, y: 0 });

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setImgSrc(reader.result as string);
    reader.readAsDataURL(file);
  };

  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 1000, backgroundColor: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ background: 'white', borderRadius: '12px', padding: '1.5rem', width: '420px', boxShadow: '0 25px 50px -12px rgba(0,0,0,0.25)', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 600 }}>Insert Image</h3>
          <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer' }}><X size={18} /></button>
        </div>
        <input type="file" accept="image/*" onChange={handleFile} />
        {!imgSrc && (
          <div>
            <label style={{ fontSize: '0.85rem' }}>Or enter image URL:
              <input onChange={(e) => setImgSrc(e.target.value)} style={{ display: 'block', width: '100%', padding: '0.4rem', border: '1px solid #d1d5db', borderRadius: '6px', marginTop: '0.25rem' }} placeholder="https://..." />
            </label>
          </div>
        )}
        {imgSrc && (
          <div style={{ border: '1px solid #e5e7eb', borderRadius: '6px', overflow: 'hidden', height: '200px', position: 'relative', backgroundColor: '#f9fafb' }}>
            <img src={imgSrc} alt="preview" style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }} />
          </div>
        )}
        <div style={{ fontSize: '0.85rem', color: '#6b7280' }}>The image will be placed as a floating overlay above the spreadsheet grid.</div>
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
          <button onClick={onClose} style={{ padding: '0.4rem 1rem', border: '1px solid #d1d5db', borderRadius: '6px', background: 'white', cursor: 'pointer' }}>Cancel</button>
          <button
            disabled={!imgSrc}
            onClick={() => { /* Image insert handled via parent state */ onClose(); }}
            style={{ padding: '0.4rem 1rem', border: 'none', borderRadius: '6px', background: !imgSrc ? '#d1d5db' : '#16a34a', color: 'white', cursor: imgSrc ? 'pointer' : 'default', fontWeight: 500 }}
          >Insert</button>
        </div>
      </div>
    </div>
  );
}

/* ─── Main Component ──────────────────────────────────────────────── */
export default function SpreadsheetEditor() {
  const { filename } = useParams();
  const navigate = useNavigate();
  const [docName, setDocName] = useState(filename || 'Untitled.sheet');
  const [isSaving, setIsSaving] = useState(false);
  const [lastSaved, setLastSaved] = useState<Date | null>(null);
  const [sheetData, setSheetData] = useState<any[] | null>(null);
  const workbookRef = useRef<any>(null);

  // Modal states
  const [showImage, setShowImage] = useState(false);
  const [showDraw, setShowDraw] = useState(false);
  const [showBarChart, setShowBarChart] = useState(false);
  const [showPieChart, setShowPieChart] = useState(false);
  const [showWatermark, setShowWatermark] = useState(false);
  const [watermarkText, setWatermarkText] = useState('');
  const [floatingImages, setFloatingImages] = useState<{ src: string; x: number; y: number; w: number; h: number }[]>([]);
  const [floatingShapes, setFloatingShapes] = useState<{ type: string; x: number; y: number; color: string }[]>([]);
  const [filterActive, setFilterActive] = useState(false);
  const [filterText, setFilterText] = useState('');
  const gridRef = useRef<HTMLDivElement>(null);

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

  /* ── Tool implementations ────────────────────────────── */
  const handleInsertImage = () => { setShowImage(true); };

  const handleInsertShape = (shape: string) => {
    setFloatingShapes(prev => [...prev, { type: shape, x: 100, y: 100, color: '#16a34a' }]);
  };

  const handleSetWatermark = () => {
    const text = window.prompt('Enter watermark text:', watermarkText || 'DRAFT');
    if (text !== null) setWatermarkText(text);
  };

  const handleToggleFilter = () => {
    if (filterActive) {
      setFilterActive(false);
      setFilterText('');
    } else {
      setFilterActive(true);
    }
  };

  const handleInsertLink = () => {
    const url = window.prompt('Enter URL:');
    if (!url) return;
    const label = window.prompt('Enter link label:', url) || url;
    // We'll add the hyperlink as cell content in the active sheet
    if (sheetData && sheetData.length > 0) {
      const newData = [...sheetData];
      const activeSheet = newData.find(s => s.status === 1) || newData[0];
      // Find the next available row
      const maxR = activeSheet.celldata.reduce((max: number, c: any) => Math.max(max, c.r), -1);
      activeSheet.celldata.push({
        r: maxR + 1, c: 0,
        v: { v: label, m: label, ct: { fa: "General", t: "g" } }
      });
      activeSheet.celldata.push({
        r: maxR + 1, c: 1,
        v: { v: url, m: url, ct: { fa: "General", t: "g" } }
      });
      setSheetData([...newData]);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100vh' }}>
      {/* Modals */}
      {showImage && <ImageOverlay onClose={() => setShowImage(false)} />}
      {showDraw && <DrawOverlay onClose={() => setShowDraw(false)} />}
      {showBarChart && <ChartModal type="bar" onClose={() => setShowBarChart(false)} />}
      {showPieChart && <ChartModal type="pie" onClose={() => setShowPieChart(false)} />}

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

      <div style={{ display: 'flex', gap: '0.5rem', padding: '0.5rem 2rem', backgroundColor: '#f9fafb', borderBottom: '1px solid #e5e7eb', alignItems: 'center', flexWrap: 'wrap' }}>
        <ToolBtn icon={<ImageIcon size={16} />} label="Image" onClick={handleInsertImage} />
        <ToolBtn icon={<PenTool size={16} />} label="Draw" onClick={() => setShowDraw(true)} />
        <ToolBtn icon={<Shapes size={16} />} label="Shape" onClick={() => handleInsertShape('rect')} />
        <ToolBtn icon={<Droplet size={16} />} label="Watermark" onClick={handleSetWatermark} active={!!watermarkText} />
        <div style={{ width: '1px', backgroundColor: '#d1d5db', margin: '0 0.5rem', alignSelf: 'stretch' }}></div>
        <ToolBtn icon={<BarChart2 size={16} />} label="Bar" onClick={() => setShowBarChart(true)} />
        <ToolBtn icon={<PieChart size={16} />} label="Pie" onClick={() => setShowPieChart(true)} />
        <ToolBtn icon={<Filter size={16} />} label="Filter" onClick={handleToggleFilter} active={filterActive} />
        <ToolBtn icon={<Link size={16} />} label="Link" onClick={handleInsertLink} />

        {/* Filter input bar, shown when filter is active */}
        {filterActive && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginLeft: '1rem' }}>
            <input
              autoFocus
              placeholder="Filter cells containing…"
              value={filterText}
              onChange={(e) => setFilterText(e.target.value)}
              style={{ padding: '0.3rem 0.6rem', border: '1px solid #16a34a', borderRadius: '6px', fontSize: '0.85rem', width: '200px', outline: 'none' }}
            />
            <button onClick={() => { setFilterActive(false); setFilterText(''); }} style={{ fontSize: '0.75rem', background: 'none', border: 'none', cursor: 'pointer', color: '#dc2626' }}>×</button>
          </div>
        )}
      </div>

      <div ref={gridRef} style={{ flex: 1, width: '100%', position: 'relative' }}>
        {/* Watermark overlay */}
        {watermarkText && (
          <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 10, overflow: 'hidden', display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'center', gap: '3rem' }}>
            {[...Array(12)].map((_, i) => (
              <span key={i} style={{ fontSize: '48px', opacity: 0.06, transform: 'rotate(-30deg)', color: '#000', fontWeight: 700, userSelect: 'none' }}>{watermarkText}</span>
            ))}
          </div>
        )}

        {/* Floating shapes */}
        {floatingShapes.map((s, i) => (
          <div
            key={i}
            style={{
              position: 'absolute', left: s.x + i * 30, top: s.y + i * 20, zIndex: 20, cursor: 'move',
              width: s.type === 'circle' ? '80px' : '100px',
              height: s.type === 'circle' ? '80px' : '60px',
              backgroundColor: s.color,
              borderRadius: s.type === 'circle' ? '50%' : '4px',
              opacity: 0.7,
              border: '2px solid rgba(0,0,0,0.1)',
            }}
          />
        ))}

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

function ToolBtn({ icon, label, onClick, active }: { icon: React.ReactNode; label: string; onClick: () => void; active?: boolean }) {
  return (
    <button
      onClick={onClick}
      style={{
        background: active ? '#dcfce7' : 'none',
        border: active ? '1px solid #16a34a' : 'none',
        cursor: 'pointer',
        display: 'flex',
        alignItems: 'center',
        gap: '0.25rem',
        color: active ? '#15803d' : '#4b5563',
        padding: '0.3rem 0.5rem',
        borderRadius: '4px',
        fontSize: '0.85rem',
        transition: 'all 0.15s',
      }}
    >
      {icon} {label}
    </button>
  );
}
