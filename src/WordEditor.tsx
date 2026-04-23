import { useState, useEffect, useCallback, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Image from '@tiptap/extension-image';
import Table from '@tiptap/extension-table';
import TableRow from '@tiptap/extension-table-row';
import TableCell from '@tiptap/extension-table-cell';
import TableHeader from '@tiptap/extension-table-header';
import { ArrowLeft, Save, Bold, Italic, Strikethrough, Code, List, ListOrdered, Quote, Image as ImageIcon, PenTool, Droplet, Shapes, Table as TableIcon, X } from 'lucide-react';
import mammoth from 'mammoth';

const API_BASE = 'http://localhost:3001/api/documents';

/* ─── Drawing Overlay ──────────────────────────────────────────────── */
function DrawingOverlay({ onClose, onInsert }: { onClose: () => void; onInsert: (dataUrl: string) => void }) {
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
    const pos = getPos(e);
    ctx.beginPath();
    ctx.moveTo(pos.x, pos.y);
  };

  const draw = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isDrawing.current) return;
    const ctx = canvasRef.current!.getContext('2d')!;
    const pos = getPos(e);
    ctx.strokeStyle = color;
    ctx.lineWidth = lineWidth;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineTo(pos.x, pos.y);
    ctx.stroke();
  };

  const stopDraw = () => { isDrawing.current = false; };

  const clearCanvas = () => {
    const ctx = canvasRef.current!.getContext('2d')!;
    ctx.clearRect(0, 0, canvasRef.current!.width, canvasRef.current!.height);
  };

  const insertDrawing = () => {
    const dataUrl = canvasRef.current!.toDataURL('image/png');
    onInsert(dataUrl);
    onClose();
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
        <canvas
          ref={canvasRef}
          width={700}
          height={400}
          onMouseDown={startDraw}
          onMouseMove={draw}
          onMouseUp={stopDraw}
          onMouseLeave={stopDraw}
          style={{ border: '1px solid #e5e7eb', borderRadius: '6px', cursor: 'crosshair', backgroundColor: '#fafafa' }}
        />
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
          <button onClick={onClose} style={{ padding: '0.4rem 1rem', border: '1px solid #d1d5db', borderRadius: '6px', background: 'white', cursor: 'pointer' }}>Cancel</button>
          <button onClick={insertDrawing} style={{ padding: '0.4rem 1rem', border: 'none', borderRadius: '6px', background: '#2563eb', color: 'white', cursor: 'pointer', fontWeight: 500 }}>Insert Drawing</button>
        </div>
      </div>
    </div>
  );
}

/* ─── Watermark Dialog ──────────────────────────────────────────────── */
function WatermarkDialog({ onClose, onApply }: { onClose: () => void; onApply: (cfg: any) => void }) {
  const [text, setText] = useState('CONFIDENTIAL');
  const [opacity, setOpacity] = useState(0.08);
  const [fontSize, setFontSize] = useState(80);

  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 1000, backgroundColor: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ background: 'white', borderRadius: '12px', padding: '1.5rem', width: '380px', boxShadow: '0 25px 50px -12px rgba(0,0,0,0.25)', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 600 }}>Add Watermark</h3>
          <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer' }}><X size={18} /></button>
        </div>
        <label style={{ fontSize: '0.85rem' }}>Text
          <input value={text} onChange={(e) => setText(e.target.value)} style={{ display: 'block', width: '100%', padding: '0.4rem', border: '1px solid #d1d5db', borderRadius: '6px', marginTop: '0.25rem' }} />
        </label>
        <label style={{ fontSize: '0.85rem' }}>Opacity: {Math.round(opacity * 100)}%
          <input type="range" min={1} max={30} value={opacity * 100} onChange={(e) => setOpacity(+e.target.value / 100)} style={{ display: 'block', width: '100%' }} />
        </label>
        <label style={{ fontSize: '0.85rem' }}>Font Size: {fontSize}px
          <input type="range" min={30} max={150} value={fontSize} onChange={(e) => setFontSize(+e.target.value)} style={{ display: 'block', width: '100%' }} />
        </label>
        <div style={{ backgroundColor: '#f9fafb', border: '1px solid #e5e7eb', borderRadius: '6px', height: '100px', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
          <span style={{ fontSize: `${fontSize * 0.3}px`, opacity, transform: 'rotate(-30deg)', color: '#000', fontWeight: 700 }}>{text}</span>
        </div>
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
          <button onClick={onClose} style={{ padding: '0.4rem 1rem', border: '1px solid #d1d5db', borderRadius: '6px', background: 'white', cursor: 'pointer' }}>Cancel</button>
          <button onClick={() => { onApply({ text, opacity, fontSize }); onClose(); }} style={{ padding: '0.4rem 1rem', border: 'none', borderRadius: '6px', background: '#2563eb', color: 'white', cursor: 'pointer', fontWeight: 500 }}>Apply</button>
        </div>
      </div>
    </div>
  );
}

/* ─── Shapes Dialog ──────────────────────────────────────────────── */
function ShapesDialog({ onClose, onInsert }: { onClose: () => void; onInsert: (svgHtml: string) => void }) {
  const [fillColor, setFillColor] = useState('#2563eb');
  const [strokeColor, setStrokeColor] = useState('#1e40af');
  const [size, setSize] = useState(100);

  const shapes = [
    { name: 'Rectangle', svg: (w: number, f: string, s: string) => `<svg width="${w}" height="${w*0.6}" xmlns="http://www.w3.org/2000/svg"><rect x="2" y="2" width="${w-4}" height="${w*0.6-4}" fill="${f}" stroke="${s}" stroke-width="2" rx="4"/></svg>` },
    { name: 'Circle', svg: (w: number, f: string, s: string) => `<svg width="${w}" height="${w}" xmlns="http://www.w3.org/2000/svg"><circle cx="${w/2}" cy="${w/2}" r="${w/2-2}" fill="${f}" stroke="${s}" stroke-width="2"/></svg>` },
    { name: 'Triangle', svg: (w: number, f: string, s: string) => `<svg width="${w}" height="${w}" xmlns="http://www.w3.org/2000/svg"><polygon points="${w/2},4 ${w-4},${w-4} 4,${w-4}" fill="${f}" stroke="${s}" stroke-width="2"/></svg>` },
    { name: 'Diamond', svg: (w: number, f: string, s: string) => `<svg width="${w}" height="${w}" xmlns="http://www.w3.org/2000/svg"><polygon points="${w/2},4 ${w-4},${w/2} ${w/2},${w-4} 4,${w/2}" fill="${f}" stroke="${s}" stroke-width="2"/></svg>` },
    { name: 'Line', svg: (w: number, _f: string, s: string) => `<svg width="${w}" height="20" xmlns="http://www.w3.org/2000/svg"><line x1="0" y1="10" x2="${w}" y2="10" stroke="${s}" stroke-width="3"/></svg>` },
  ];

  const insertShape = (shapeFn: (w: number, f: string, s: string) => string) => {
    const svgMarkup = shapeFn(size, fillColor, strokeColor);
    const dataUrl = `data:image/svg+xml;base64,${btoa(svgMarkup)}`;
    onInsert(dataUrl);
    onClose();
  };

  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 1000, backgroundColor: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ background: 'white', borderRadius: '12px', padding: '1.5rem', width: '420px', boxShadow: '0 25px 50px -12px rgba(0,0,0,0.25)', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 600 }}>Insert Shape</h3>
          <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer' }}><X size={18} /></button>
        </div>
        <div style={{ display: 'flex', gap: '1rem', alignItems: 'center', flexWrap: 'wrap' }}>
          <label style={{ fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>Fill: <input type="color" value={fillColor} onChange={(e) => setFillColor(e.target.value)} /></label>
          <label style={{ fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>Stroke: <input type="color" value={strokeColor} onChange={(e) => setStrokeColor(e.target.value)} /></label>
          <label style={{ fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>Size: {size}px <input type="range" min={40} max={300} value={size} onChange={(e) => setSize(+e.target.value)} /></label>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: '0.75rem' }}>
          {shapes.map((s) => (
            <button
              key={s.name}
              onClick={() => insertShape(s.svg)}
              style={{ background: '#f9fafb', border: '1px solid #e5e7eb', borderRadius: '8px', padding: '0.75rem', cursor: 'pointer', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.4rem', transition: 'border-color 0.15s' }}
              onMouseEnter={(e) => (e.currentTarget.style.borderColor = '#2563eb')}
              onMouseLeave={(e) => (e.currentTarget.style.borderColor = '#e5e7eb')}
            >
              <span dangerouslySetInnerHTML={{ __html: s.svg(40, fillColor, strokeColor) }} />
              <span style={{ fontSize: '0.7rem', color: '#6b7280' }}>{s.name}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ─── Main Editor ──────────────────────────────────────────────── */
export default function WordEditor() {
  const { filename } = useParams();
  const navigate = useNavigate();
  const [docName, setDocName] = useState(filename || 'Untitled.txt');
  const [isSaving, setIsSaving] = useState(false);
  const [lastSaved, setLastSaved] = useState<Date | null>(null);
  const [showDraw, setShowDraw] = useState(false);
  const [showWatermark, setShowWatermark] = useState(false);
  const [showShapes, setShowShapes] = useState(false);
  const [watermarkCfg, setWatermarkCfg] = useState<any>(null);

  const editor = useEditor({
    extensions: [
      StarterKit,
      Image,
      Table.configure({
        resizable: true,
      }),
      TableRow,
      TableHeader,
      TableCell,
    ],
    content: '<p>Start typing your document here...</p>',
    editorProps: {
      attributes: {
        class: 'prose prose-sm sm:prose lg:prose-lg xl:prose-2xl mx-auto focus:outline-none min-h-[500px] p-8 bg-white shadow-sm border border-gray-200 mt-4 rounded-lg',
      },
    },
  });

  useEffect(() => {
    if (filename && editor) {
      // Fetch raw file to check magic bytes
      fetch(`http://localhost:3001/api/documents/raw/${encodeURIComponent(filename)}`)
        .then(res => res.arrayBuffer())
        .then(buffer => {
          // Check for 'PK' (50 4B) to detect .docx/ZIP
          const bytes = new Uint8Array(buffer.slice(0, 2));
          if (bytes.length >= 2 && bytes[0] === 0x50 && bytes[1] === 0x4b) {
            return mammoth.convertToHtml({ arrayBuffer: buffer }).then(result => {
              editor.commands.setContent(result.value || '');
              setDocName(filename);
            });
          } else {
            // Treat as text/json/html
            const text = new TextDecoder('utf-8').decode(buffer);
            try {
              const data = JSON.parse(text);
              if (data.content) {
                editor.commands.setContent(data.content);
                setDocName(data.name || filename);
                return;
              }
            } catch(e) { }
            // If not JSON, render raw text/HTML
            editor.commands.setContent(text);
            setDocName(filename);
          }
        })
        .catch(err => console.error('Failed to load/parse document', err));
    }
  }, [filename, editor]);

  const saveDocument = useCallback(async () => {
    if (!editor) return;
    setIsSaving(true);
    try {
      const htmlContent = editor.getHTML();
      // Ensure it has .html or .txt extension so we can recognize it later
      const finalName = docName.includes('.') ? docName : `${docName}.html`;
      
      const res = await fetch(API_BASE, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: finalName, content: htmlContent }),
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
  }, [editor, docName]);

  const addImage = useCallback(() => {
    if (!editor) return;
    const url = window.prompt('Enter Image URL');
    if (url) {
      editor.chain().focus().setImage({ src: url }).run();
    }
  }, [editor]);

  const insertTable = useCallback(() => {
    if (!editor) return;
    editor.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run();
  }, [editor]);

  const handleInsertDrawing = useCallback((dataUrl: string) => {
    if (!editor) return;
    editor.chain().focus().setImage({ src: dataUrl }).run();
  }, [editor]);

  const handleInsertShape = useCallback((dataUrl: string) => {
    if (!editor) return;
    editor.chain().focus().setImage({ src: dataUrl }).run();
  }, [editor]);

  const handleApplyWatermark = useCallback((cfg: any) => {
    setWatermarkCfg(cfg);
  }, []);

  if (!editor) {
    return null;
  }

  return (
    <div className="editor-layout" style={{ display: 'flex', flexDirection: 'column', height: '100vh', backgroundColor: '#f3f4f6' }}>
      {/* Drawing Overlay */}
      {showDraw && <DrawingOverlay onClose={() => setShowDraw(false)} onInsert={handleInsertDrawing} />}
      {/* Watermark Dialog */}
      {showWatermark && <WatermarkDialog onClose={() => setShowWatermark(false)} onApply={handleApplyWatermark} />}
      {/* Shapes Dialog */}
      {showShapes && <ShapesDialog onClose={() => setShowShapes(false)} onInsert={handleInsertShape} />}

      {/* Editor Top Bar */}
      <header className="editor-topbar" style={{ display: 'flex', alignItems: 'center', padding: '0.5rem 1rem', backgroundColor: '#ffffff', borderBottom: '1px solid #e5e7eb' }}>
        <button onClick={() => navigate('/')} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '0.5rem', marginRight: '1rem', borderRadius: '4px' }}>
          <ArrowLeft size={20} color="#374151" />
        </button>
        
        <input 
          value={docName} 
          onChange={(e) => setDocName(e.target.value)} 
          style={{ fontSize: '1rem', fontWeight: 500, border: '1px solid transparent', padding: '0.25rem 0.5rem', borderRadius: '4px', outline: 'none', minWidth: '200px' }}
          onFocus={(e) => e.target.style.borderColor = '#d1d5db'}
          onBlur={(e) => e.target.style.borderColor = 'transparent'}
        />

        <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: '1rem' }}>
          {lastSaved && <span style={{ fontSize: '0.8rem', color: '#6b7280' }}>Saved {lastSaved.toLocaleTimeString()}</span>}
          <button 
            onClick={saveDocument} 
            disabled={isSaving}
            style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', background: '#2563eb', color: 'white', border: 'none', padding: '0.5rem 1rem', borderRadius: '4px', cursor: 'pointer', fontSize: '0.9rem' }}
          >
            <Save size={16} /> {isSaving ? 'Saving...' : 'Save'}
          </button>
        </div>
      </header>

      {/* Editor Toolbar */}
      <div className="editor-toolbar" style={{ display: 'flex', gap: '0.25rem', padding: '0.5rem 2rem', backgroundColor: '#ffffff', borderBottom: '1px solid #e5e7eb', flexWrap: 'wrap' }}>
        <ToolbarButton onClick={() => editor.chain().focus().toggleBold().run()} active={editor.isActive('bold')} icon={<Bold size={18} />} />
        <ToolbarButton onClick={() => editor.chain().focus().toggleItalic().run()} active={editor.isActive('italic')} icon={<Italic size={18} />} />
        <ToolbarButton onClick={() => editor.chain().focus().toggleStrike().run()} active={editor.isActive('strike')} icon={<Strikethrough size={18} />} />
        <div style={{ width: '1px', backgroundColor: '#e5e7eb', margin: '0 0.5rem' }}></div>
        <ToolbarButton onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()} active={editor.isActive('heading', { level: 1 })} text="H1" />
        <ToolbarButton onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()} active={editor.isActive('heading', { level: 2 })} text="H2" />
        <div style={{ width: '1px', backgroundColor: '#e5e7eb', margin: '0 0.5rem' }}></div>
        <ToolbarButton onClick={() => editor.chain().focus().toggleBulletList().run()} active={editor.isActive('bulletList')} icon={<List size={18} />} />
        <ToolbarButton onClick={() => editor.chain().focus().toggleOrderedList().run()} active={editor.isActive('orderedList')} icon={<ListOrdered size={18} />} />
        <ToolbarButton onClick={() => editor.chain().focus().toggleBlockquote().run()} active={editor.isActive('blockquote')} icon={<Quote size={18} />} />
        <ToolbarButton onClick={() => editor.chain().focus().toggleCodeBlock().run()} active={editor.isActive('codeBlock')} icon={<Code size={18} />} />
        
        <div style={{ width: '1px', backgroundColor: '#e5e7eb', margin: '0 0.5rem' }}></div>
        <ToolbarButton onClick={addImage} active={false} icon={<ImageIcon size={18} />} title="Insert Image" />
        <ToolbarButton onClick={() => setShowDraw(true)} active={showDraw} icon={<PenTool size={18} />} title="Freehand Draw" />
        <ToolbarButton onClick={() => setShowWatermark(true)} active={!!watermarkCfg} icon={<Droplet size={18} />} title="Add Watermark" />
        <ToolbarButton onClick={() => setShowShapes(true)} active={false} icon={<Shapes size={18} />} title="Insert Shape" />
        <ToolbarButton onClick={insertTable} active={editor.isActive('table')} icon={<TableIcon size={18} />} title="Insert Table" />
      </div>

      {/* Editor Canvas */}
      <main style={{ flex: 1, overflowY: 'auto', padding: '2rem' }}>
        <div style={{ maxWidth: '850px', margin: '0 auto', backgroundColor: 'white', minHeight: '800px', padding: '4rem', boxShadow: '0 1px 3px 0 rgba(0, 0, 0, 0.1), 0 1px 2px 0 rgba(0, 0, 0, 0.06)', borderRadius: '2px', position: 'relative' }}>
          {/* Watermark layer */}
          {watermarkCfg && (
            <div style={{
              position: 'absolute', inset: 0, pointerEvents: 'none', overflow: 'hidden', zIndex: 1,
              display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'center',
            }}>
              {[...Array(6)].map((_, i) => (
                <span key={i} style={{
                  fontSize: `${watermarkCfg.fontSize}px`, opacity: watermarkCfg.opacity,
                  transform: 'rotate(-30deg)', color: '#000', fontWeight: 700, userSelect: 'none',
                  margin: '2rem 3rem',
                }}>{watermarkCfg.text}</span>
              ))}
            </div>
          )}
          <EditorContent editor={editor} style={{ outline: 'none', lineHeight: '1.6', fontSize: '1.05rem', color: '#1f2937', position: 'relative', zIndex: 2 }} />
        </div>
      </main>
    </div>
  );
}

function ToolbarButton({ onClick, active, icon, text, title }: any) {
  return (
    <button
      onClick={onClick}
      title={title}
      style={{
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        background: active ? '#eff6ff' : 'transparent',
        color: active ? '#2563eb' : '#4b5563',
        border: 'none', padding: '0.4rem', borderRadius: '4px', cursor: 'pointer',
        minWidth: '32px', minHeight: '32px',
        fontWeight: active ? 'bold' : 'normal'
      }}
    >
      {icon ? icon : <span style={{ fontSize: '0.9rem' }}>{text}</span>}
    </button>
  )
}
