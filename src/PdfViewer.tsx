import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Document, Page, pdfjs } from 'react-pdf';
import 'react-pdf/dist/esm/Page/AnnotationLayer.css';
import 'react-pdf/dist/esm/Page/TextLayer.css';
import { ArrowLeft, ZoomIn, ZoomOut, Edit3, Merge, SplitSquareHorizontal, Download, X, Type, Pencil, Highlighter, Square } from 'lucide-react';
import { PDFDocument, rgb, StandardFonts } from 'pdf-lib';

import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

pdfjs.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

/* ─── Annotation types ─────────────────────────────────────── */
type Annotation = {
  id: number;
  page: number;
  type: 'text' | 'highlight' | 'draw' | 'rect';
  x: number;
  y: number;
  w?: number;
  h?: number;
  text?: string;
  color: string;
  points?: { x: number; y: number }[];
};

/* ─── Edit Toolbar ─────────────────────────────────────────── */
function EditToolbar({
  activeTool,
  onToolChange,
  color,
  onColorChange,
  onSaveAnnotations,
  onClear,
}: {
  activeTool: string;
  onToolChange: (t: string) => void;
  color: string;
  onColorChange: (c: string) => void;
  onSaveAnnotations: () => void;
  onClear: () => void;
}) {
  const tools = [
    { id: 'text', icon: <Type size={16} />, label: 'Text' },
    { id: 'draw', icon: <Pencil size={16} />, label: 'Draw' },
    { id: 'highlight', icon: <Highlighter size={16} />, label: 'Highlight' },
    { id: 'rect', icon: <Square size={16} />, label: 'Rectangle' },
  ];

  return (
    <div style={{
      display: 'flex', gap: '0.5rem', padding: '0.5rem 1rem', backgroundColor: '#1e2023',
      borderBottom: '1px solid #dc2626', alignItems: 'center', flexWrap: 'wrap',
    }}>
      {tools.map(t => (
        <button
          key={t.id}
          onClick={() => onToolChange(activeTool === t.id ? '' : t.id)}
          style={{
            display: 'flex', alignItems: 'center', gap: '0.25rem',
            padding: '0.3rem 0.6rem', borderRadius: '4px', cursor: 'pointer',
            background: activeTool === t.id ? '#dc2626' : 'transparent',
            color: 'white', border: activeTool === t.id ? '1px solid #ef4444' : '1px solid transparent',
            fontSize: '0.85rem', transition: 'all 0.15s',
          }}
        >{t.icon} {t.label}</button>
      ))}
      <div style={{ width: '1px', background: '#555', height: '24px', margin: '0 0.5rem' }} />
      <label style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', color: '#ccc', fontSize: '0.85rem' }}>
        Color: <input type="color" value={color} onChange={(e) => onColorChange(e.target.value)} style={{ width: '28px', height: '28px', border: 'none', background: 'none', cursor: 'pointer' }} />
      </label>
      <div style={{ marginLeft: 'auto', display: 'flex', gap: '0.5rem' }}>
        <button onClick={onClear} style={{ padding: '0.3rem 0.6rem', borderRadius: '4px', background: 'transparent', color: '#f87171', border: '1px solid #f87171', cursor: 'pointer', fontSize: '0.8rem' }}>Clear All</button>
        <button onClick={onSaveAnnotations} style={{ padding: '0.3rem 0.6rem', borderRadius: '4px', background: '#dc2626', color: 'white', border: 'none', cursor: 'pointer', fontSize: '0.8rem', fontWeight: 500 }}>Burn to PDF</button>
      </div>
    </div>
  );
}

export default function PdfViewer({ externalFile }: { externalFile?: File }) {
  const { filename } = useParams();
  const navigate = useNavigate();
  const [numPages, setNumPages] = useState<number | null>(null);
  const [scale, setScale] = useState(1.2);
  const [fileUrl, setFileUrl] = useState<string | File>('');
  const [editMode, setEditMode] = useState(false);
  const [activeTool, setActiveTool] = useState('');
  const [annotColor, setAnnotColor] = useState('#dc2626');
  const [annotations, setAnnotations] = useState<Annotation[]>([]);
  const [editingTextId, setEditingTextId] = useState<number | null>(null);
  const drawingRef = useRef<{ page: number; points: { x: number; y: number }[] } | null>(null);
  const isDrawing = useRef(false);
  const dragStartRef = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    if (externalFile) {
      setFileUrl(externalFile);
      return;
    }
    if (filename) {
      setFileUrl(`http://localhost:3001/api/documents/raw/${encodeURIComponent(filename)}`);
    }
  }, [filename, externalFile]);

  function onDocumentLoadSuccess({ numPages }: { numPages: number }) {
    setNumPages(numPages);
  }

  /* ── PDF operations (existing + enhanced) ── */
  const mergePDFs = async () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.multiple = true;
    input.accept = '.pdf';
    input.onchange = async (e: any) => {
      const files = e.target.files;
      if (!files || files.length < 2) return alert('Select at least 2 PDFs');
      
      const mergedPdf = await PDFDocument.create();
      for (const file of files) {
        const bytes = await file.arrayBuffer();
        const pdf = await PDFDocument.load(bytes);
        const copiedPages = await mergedPdf.copyPages(pdf, pdf.getPageIndices());
        copiedPages.forEach((page) => mergedPdf.addPage(page));
      }
      
      const mergedBytes = await mergedPdf.save();
      const blob = new Blob([mergedBytes], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'merged.pdf';
      a.click();
    };
    input.click();
  };

  const splitPDF = async () => {
    if (!filename && !externalFile) return;
    const res = await fetch(typeof fileUrl === 'string' ? fileUrl : URL.createObjectURL(fileUrl as File));
    const bytes = await res.arrayBuffer();
    const pdf = await PDFDocument.load(bytes);
    const pageCount = pdf.getPageCount();
    
    const pageNumStr = window.prompt(`Enter page number to extract (1-${pageCount})`);
    const pageNum = parseInt(pageNumStr || '0');
    
    if (pageNum > 0 && pageNum <= pageCount) {
      const newPdf = await PDFDocument.create();
      const [copiedPage] = await newPdf.copyPages(pdf, [pageNum - 1]);
      newPdf.addPage(copiedPage);
      const newBytes = await newPdf.save();
      const blob = new Blob([newBytes], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `page_${pageNum}.pdf`;
      a.click();
    }
  };

  const downloadPDF = async () => {
    if (!fileUrl) return;
    const a = document.createElement('a');
    a.href = typeof fileUrl === 'string' ? fileUrl : URL.createObjectURL(fileUrl as File);
    a.download = filename || 'document.pdf';
    a.click();
  };

  /* ── Annotation interaction ── */
  const handlePageClick = (e: React.MouseEvent, pageNum: number) => {
    if (!editMode || !activeTool) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left) / scale;
    const y = (e.clientY - rect.top) / scale;

    if (activeTool === 'text') {
      const id = Date.now();
      setAnnotations(prev => [...prev, { id, page: pageNum, type: 'text', x, y, text: 'Type here', color: annotColor }]);
      setEditingTextId(id);
    } else if (activeTool === 'highlight') {
      setAnnotations(prev => [...prev, { id: Date.now(), page: pageNum, type: 'highlight', x, y, w: 200, h: 24, color: annotColor }]);
    } else if (activeTool === 'rect') {
      dragStartRef.current = { x, y };
    }
  };

  const handlePageMouseDown = (e: React.MouseEvent, pageNum: number) => {
    if (!editMode) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left) / scale;
    const y = (e.clientY - rect.top) / scale;

    if (activeTool === 'draw') {
      isDrawing.current = true;
      drawingRef.current = { page: pageNum, points: [{ x, y }] };
    } else if (activeTool === 'rect') {
      dragStartRef.current = { x, y };
    }
  };

  const handlePageMouseMove = (e: React.MouseEvent) => {
    if (!editMode || !isDrawing.current || !drawingRef.current) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left) / scale;
    const y = (e.clientY - rect.top) / scale;
    drawingRef.current.points.push({ x, y });
    // Force re-render for live preview
    setAnnotations(prev => [...prev]);
  };

  const handlePageMouseUp = (e: React.MouseEvent, pageNum: number) => {
    if (!editMode) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left) / scale;
    const y = (e.clientY - rect.top) / scale;

    if (activeTool === 'draw' && drawingRef.current && drawingRef.current.points.length > 1) {
      setAnnotations(prev => [...prev, {
        id: Date.now(), page: drawingRef.current!.page, type: 'draw',
        x: 0, y: 0, color: annotColor, points: [...drawingRef.current!.points],
      }]);
      drawingRef.current = null;
      isDrawing.current = false;
    } else if (activeTool === 'rect' && dragStartRef.current) {
      const sx = dragStartRef.current.x, sy = dragStartRef.current.y;
      const w = Math.abs(x - sx), h = Math.abs(y - sy);
      if (w > 5 && h > 5) {
        setAnnotations(prev => [...prev, {
          id: Date.now(), page: pageNum, type: 'rect',
          x: Math.min(sx, x), y: Math.min(sy, y), w, h, color: annotColor,
        }]);
      }
      dragStartRef.current = null;
    }
  };

  /* ── Burn annotations into PDF ── */
  const burnAnnotations = async () => {
    if (!fileUrl) return;
    const res = await fetch(typeof fileUrl === 'string' ? fileUrl : URL.createObjectURL(fileUrl as File));
    const bytes = await res.arrayBuffer();
    const pdfDoc = await PDFDocument.load(bytes);
    const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
    const pages = pdfDoc.getPages();

    for (const ann of annotations) {
      if (ann.page < 1 || ann.page > pages.length) continue;
      const page = pages[ann.page - 1];
      const { height } = page.getSize();
      const hexToRgb = (hex: string) => {
        const r = parseInt(hex.slice(1, 3), 16) / 255;
        const g = parseInt(hex.slice(3, 5), 16) / 255;
        const b = parseInt(hex.slice(5, 7), 16) / 255;
        return rgb(r, g, b);
      };
      const c = hexToRgb(ann.color);

      if (ann.type === 'text' && ann.text) {
        page.drawText(ann.text, { x: ann.x, y: height - ann.y - 14, size: 14, font, color: c });
      } else if (ann.type === 'highlight') {
        page.drawRectangle({ x: ann.x, y: height - ann.y - (ann.h || 24), width: ann.w || 200, height: ann.h || 24, color: c, opacity: 0.35 });
      } else if (ann.type === 'rect') {
        page.drawRectangle({ x: ann.x, y: height - ann.y - (ann.h || 50), width: ann.w || 100, height: ann.h || 50, borderColor: c, borderWidth: 2, opacity: 0 });
      } else if (ann.type === 'draw' && ann.points && ann.points.length > 1) {
        for (let i = 1; i < ann.points.length; i++) {
          page.drawLine({
            start: { x: ann.points[i - 1].x, y: height - ann.points[i - 1].y },
            end: { x: ann.points[i].x, y: height - ann.points[i].y },
            thickness: 2, color: c,
          });
        }
      }
    }

    const savedBytes = await pdfDoc.save();
    const blob = new Blob([savedBytes], { type: 'application/pdf' });
    const url = URL.createObjectURL(blob);
    // Reload with annotated version
    setFileUrl(url);
    setAnnotations([]);
    setEditMode(false);
    setActiveTool('');
  };

  /* ── Render annotation SVG overlay ── */
  const renderAnnotations = (pageNum: number) => {
    const pageAnnotations = annotations.filter(a => a.page === pageNum);
    const liveDrawing = drawingRef.current && drawingRef.current.page === pageNum ? drawingRef.current : null;

    return (
      <svg style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', pointerEvents: 'none', zIndex: 5 }}>
        {pageAnnotations.map(ann => {
          if (ann.type === 'text') {
            return (
              <foreignObject key={ann.id} x={ann.x * scale} y={ann.y * scale} width="300" height="40" style={{ pointerEvents: 'auto' }}>
                {editingTextId === ann.id ? (
                  <input
                    autoFocus
                    value={ann.text || ''}
                    onChange={(e) => setAnnotations(prev => prev.map(a => a.id === ann.id ? { ...a, text: e.target.value } : a))}
                    onBlur={() => setEditingTextId(null)}
                    onKeyDown={(e) => e.key === 'Enter' && setEditingTextId(null)}
                    style={{ fontSize: '14px', color: ann.color, background: 'rgba(255,255,255,0.8)', border: `1px solid ${ann.color}`, padding: '2px 4px', borderRadius: '3px', outline: 'none', fontWeight: 500 }}
                  />
                ) : (
                  <span
                    onClick={() => setEditingTextId(ann.id)}
                    style={{ fontSize: '14px', color: ann.color, cursor: 'text', fontWeight: 500, pointerEvents: 'auto' }}
                  >{ann.text}</span>
                )}
              </foreignObject>
            );
          }
          if (ann.type === 'highlight') {
            return <rect key={ann.id} x={ann.x * scale} y={ann.y * scale} width={(ann.w || 200) * scale} height={(ann.h || 24) * scale} fill={ann.color} opacity={0.3} rx={2} />;
          }
          if (ann.type === 'rect') {
            return <rect key={ann.id} x={ann.x * scale} y={ann.y * scale} width={(ann.w || 100) * scale} height={(ann.h || 50) * scale} fill="none" stroke={ann.color} strokeWidth={2} rx={2} />;
          }
          if (ann.type === 'draw' && ann.points) {
            const d = ann.points.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x * scale},${p.y * scale}`).join(' ');
            return <path key={ann.id} d={d} fill="none" stroke={ann.color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />;
          }
          return null;
        })}
        {/* Live drawing preview */}
        {liveDrawing && liveDrawing.points.length > 1 && (
          <path
            d={liveDrawing.points.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x * scale},${p.y * scale}`).join(' ')}
            fill="none" stroke={annotColor} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" opacity={0.6}
          />
        )}
      </svg>
    );
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100vh', backgroundColor: '#525659' }}>
      <header style={{ display: 'flex', alignItems: 'center', padding: '0.5rem 1rem', backgroundColor: '#323639', color: 'white', borderBottom: '1px solid #dc2626' }}>
        <button onClick={() => navigate('/')} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '0.5rem', marginRight: '1rem', color: 'white' }}>
          <ArrowLeft size={20} />
        </button>
        <span style={{ fontWeight: 500 }}>{externalFile ? externalFile.name : filename || 'PDF Viewer'}</span>
        
        <div style={{ marginLeft: 'auto', display: 'flex', gap: '1rem', alignItems: 'center' }}>
          <button
            onClick={() => { setEditMode(!editMode); if (editMode) { setActiveTool(''); } }}
            style={{
              background: editMode ? '#dc2626' : 'none', color: 'white', border: editMode ? 'none' : '1px solid #888',
              cursor: 'pointer', display: 'flex', gap: '0.25rem', alignItems: 'center',
              padding: '0.3rem 0.6rem', borderRadius: '4px', fontSize: '0.85rem', transition: 'all 0.15s',
            }}
            title="Toggle Edit Mode"
          ><Edit3 size={18} /> {editMode ? 'Exit Edit' : 'Edit'}</button>
          <button onClick={mergePDFs} style={{ background: 'none', color: 'white', border: 'none', cursor: 'pointer', display: 'flex', gap: '0.25rem', alignItems: 'center' }} title="Merge PDFs"><Merge size={18} /> Merge</button>
          <button onClick={splitPDF} style={{ background: 'none', color: 'white', border: 'none', cursor: 'pointer', display: 'flex', gap: '0.25rem', alignItems: 'center' }} title="Split PDF"><SplitSquareHorizontal size={18} /> Split</button>
          <button onClick={downloadPDF} style={{ background: 'none', color: 'white', border: 'none', cursor: 'pointer', display: 'flex', gap: '0.25rem', alignItems: 'center' }} title="Download"><Download size={18} /> Download</button>
          <div style={{ width: '1px', background: '#555', height: '24px', margin: '0 0.5rem' }}></div>
          <button onClick={() => setScale(s => Math.max(0.4, s - 0.2))} style={{ background: 'none', color: 'white', border: 'none', cursor: 'pointer' }}><ZoomOut /></button>
          <span>{Math.round(scale * 100)}%</span>
          <button onClick={() => setScale(s => Math.min(3, s + 0.2))} style={{ background: 'none', color: 'white', border: 'none', cursor: 'pointer' }}><ZoomIn /></button>
        </div>
      </header>

      {/* Edit toolbar - only visible in edit mode */}
      {editMode && (
        <EditToolbar
          activeTool={activeTool}
          onToolChange={setActiveTool}
          color={annotColor}
          onColorChange={setAnnotColor}
          onSaveAnnotations={burnAnnotations}
          onClear={() => setAnnotations([])}
        />
      )}

      <main style={{ flex: 1, overflowY: 'auto', padding: '2rem', display: 'flex', justifyContent: 'center' }}>
        {fileUrl && (
          <Document 
            file={fileUrl} 
            onLoadSuccess={onDocumentLoadSuccess}
            loading={<div style={{ color: 'white' }}>Loading PDF...</div>}
          >
            {Array.from(new Array(numPages), (_, index) => (
              <div
                key={`page_${index + 1}`}
                style={{
                  marginBottom: '1rem', boxShadow: '0 4px 6px rgba(0,0,0,0.3)', position: 'relative',
                  cursor: editMode && activeTool ? (activeTool === 'draw' ? 'crosshair' : activeTool === 'text' ? 'text' : 'crosshair') : 'default',
                }}
                onClick={(e) => handlePageClick(e, index + 1)}
                onMouseDown={(e) => handlePageMouseDown(e, index + 1)}
                onMouseMove={handlePageMouseMove}
                onMouseUp={(e) => handlePageMouseUp(e, index + 1)}
              >
                <Page 
                  pageNumber={index + 1} 
                  scale={scale} 
                  renderTextLayer={true} 
                  renderAnnotationLayer={true} 
                />
                {editMode && renderAnnotations(index + 1)}
              </div>
            ))}
          </Document>
        )}
      </main>
    </div>
  );
}
