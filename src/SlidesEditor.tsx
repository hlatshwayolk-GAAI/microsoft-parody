import { useState, useEffect, useCallback, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Save, Plus, Type, Square, Circle as CircleIcon, Image as ImageIcon, PenTool, Droplet, Video, AlignLeft, Frame, Stamp, X, Trash2 } from 'lucide-react';
import { Stage, Layer, Rect, Text, Circle as KonvaCircle, Line, Image as KonvaImage } from 'react-konva';

const API_BASE = 'http://localhost:3001/api/documents';

/* ─── Drawing Layer ──────────────────────────────────────────── */
function DrawingModal({ onClose, onInsertLines }: { onClose: () => void; onInsertLines: (lines: any[]) => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const isDrawing = useRef(false);
  const [color, setColor] = useState('#ea580c');
  const [lineWidth, setLineWidth] = useState(3);
  const allPoints = useRef<{ points: number[]; color: string; width: number }[]>([]);
  const currentPoints = useRef<number[]>([]);

  const getPos = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = canvasRef.current!.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  };

  const startDraw = (e: React.MouseEvent<HTMLCanvasElement>) => {
    isDrawing.current = true;
    const pos = getPos(e);
    currentPoints.current = [pos.x, pos.y];
    const ctx = canvasRef.current!.getContext('2d')!;
    ctx.beginPath();
    ctx.moveTo(pos.x, pos.y);
  };

  const draw = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isDrawing.current) return;
    const ctx = canvasRef.current!.getContext('2d')!;
    const pos = getPos(e);
    currentPoints.current.push(pos.x, pos.y);
    ctx.strokeStyle = color;
    ctx.lineWidth = lineWidth;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineTo(pos.x, pos.y);
    ctx.stroke();
  };

  const stopDraw = () => {
    if (isDrawing.current && currentPoints.current.length > 2) {
      allPoints.current.push({ points: [...currentPoints.current], color, width: lineWidth });
    }
    isDrawing.current = false;
    currentPoints.current = [];
  };

  const clearCanvas = () => {
    const ctx = canvasRef.current!.getContext('2d')!;
    ctx.clearRect(0, 0, 800, 450);
    allPoints.current = [];
  };

  const insertLines = () => {
    const lines = allPoints.current.map(l => ({
      id: Date.now() + Math.random(),
      type: 'line' as const,
      points: l.points,
      stroke: l.color,
      strokeWidth: l.width,
      x: 0, y: 0,
    }));
    onInsertLines(lines);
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
          width={800}
          height={450}
          onMouseDown={startDraw}
          onMouseMove={draw}
          onMouseUp={stopDraw}
          onMouseLeave={stopDraw}
          style={{ border: '1px solid #e5e7eb', borderRadius: '6px', cursor: 'crosshair', backgroundColor: '#ffffff' }}
        />
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
          <button onClick={onClose} style={{ padding: '0.4rem 1rem', border: '1px solid #d1d5db', borderRadius: '6px', background: 'white', cursor: 'pointer' }}>Cancel</button>
          <button onClick={insertLines} style={{ padding: '0.4rem 1rem', border: 'none', borderRadius: '6px', background: '#ea580c', color: 'white', cursor: 'pointer', fontWeight: 500 }}>Insert Drawing</button>
        </div>
      </div>
    </div>
  );
}

/* ─── Video Embed Dialog ──────────────────────────────────────── */
function VideoDialog({ onClose, onInsert }: { onClose: () => void; onInsert: (url: string) => void }) {
  const [url, setUrl] = useState('');

  const extractEmbedUrl = (raw: string) => {
    // Convert YouTube watch URLs to embed URLs
    const ytMatch = raw.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([a-zA-Z0-9_-]+)/);
    if (ytMatch) return `https://www.youtube.com/embed/${ytMatch[1]}`;
    // If already an embed or other URL
    return raw;
  };

  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 1000, backgroundColor: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ background: 'white', borderRadius: '12px', padding: '1.5rem', width: '460px', boxShadow: '0 25px 50px -12px rgba(0,0,0,0.25)', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 600 }}>Insert Video</h3>
          <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer' }}><X size={18} /></button>
        </div>
        <label style={{ fontSize: '0.85rem' }}>YouTube or Video URL
          <input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://www.youtube.com/watch?v=..." style={{ display: 'block', width: '100%', padding: '0.4rem', border: '1px solid #d1d5db', borderRadius: '6px', marginTop: '0.25rem' }} />
        </label>
        {url && (
          <div style={{ border: '1px solid #e5e7eb', borderRadius: '6px', overflow: 'hidden', height: '200px', backgroundColor: '#000' }}>
            <iframe src={extractEmbedUrl(url)} width="100%" height="200" style={{ border: 'none' }} title="Video Preview" allowFullScreen />
          </div>
        )}
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
          <button onClick={onClose} style={{ padding: '0.4rem 1rem', border: '1px solid #d1d5db', borderRadius: '6px', background: 'white', cursor: 'pointer' }}>Cancel</button>
          <button
            disabled={!url}
            onClick={() => { onInsert(extractEmbedUrl(url)); onClose(); }}
            style={{ padding: '0.4rem 1rem', border: 'none', borderRadius: '6px', background: !url ? '#d1d5db' : '#ea580c', color: 'white', cursor: url ? 'pointer' : 'default', fontWeight: 500 }}
          >Insert</button>
        </div>
      </div>
    </div>
  );
}

/* ─── Main Slides Editor ─────────────────────────────────────── */
export default function SlidesEditor() {
  const { filename } = useParams();
  const navigate = useNavigate();
  const [docName, setDocName] = useState(filename || 'Untitled.slides');
  const [isSaving, setIsSaving] = useState(false);
  const [lastSaved, setLastSaved] = useState<Date | null>(null);
  
  // Slides data structure
  const [slides, setSlides] = useState<any[]>([{ id: 1, elements: [] }]);
  const [activeSlide, setActiveSlide] = useState(0);
  const [showDraw, setShowDraw] = useState(false);
  const [showVideo, setShowVideo] = useState(false);
  const [selectedElementId, setSelectedElementId] = useState<number | null>(null);

  useEffect(() => {
    if (filename) {
      fetch(`${API_BASE}/${filename}`)
        .then(res => res.json())
        .then(data => {
          if (data.content) {
            try {
              const parsed = JSON.parse(data.content);
              if (Array.isArray(parsed)) setSlides(parsed);
              setDocName(data.name);
            } catch (e) {
              console.error("Failed to parse slides data");
            }
          }
        })
        .catch(err => console.error('Failed to load document', err));
    }
  }, [filename]);

  const saveDocument = useCallback(async () => {
    setIsSaving(true);
    try {
      const finalName = docName.includes('.') ? docName : `${docName}.slides`;
      const res = await fetch(API_BASE, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: finalName, content: JSON.stringify(slides) }),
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
  }, [docName, slides]);

  const addElement = (type: string) => {
    const newSlides = [...slides];
    let newEl: any = {
      id: Date.now(),
      type,
      x: 100, y: 100,
      width: type === 'text' ? undefined : 100,
      height: type === 'text' ? undefined : 100,
      fill: type === 'text' ? '#333' : '#ea580c',
      text: type === 'text' ? 'Double click to edit' : undefined,
    };

    if (type === 'image') {
      const url = window.prompt('Enter image URL');
      if (!url) return;
      newEl.src = url;
    }

    if (type === 'stamp') {
      newEl.text = 'APPROVED';
      newEl.fill = '#dc2626';
      newEl.fontSize = 28;
    }

    if (type === 'watermark') {
      const wmText = window.prompt('Enter watermark text:', 'CONFIDENTIAL');
      if (!wmText) return;
      newEl.text = wmText;
      newEl.fill = 'rgba(0,0,0,0.08)';
      newEl.fontSize = 80;
      newEl.rotation = -45;
      newEl.x = 150;
      newEl.y = 250;
    }

    if (type === 'frame') {
      newEl.fill = 'transparent';
      newEl.stroke = '#ea580c';
      newEl.strokeWidth = 3;
      newEl.width = 200;
      newEl.height = 150;
    }

    newSlides[activeSlide].elements.push(newEl);
    setSlides(newSlides);
    setSelectedElementId(newEl.id);
  };

  const handleInsertDrawLines = (lines: any[]) => {
    const newSlides = [...slides];
    lines.forEach(l => newSlides[activeSlide].elements.push(l));
    setSlides(newSlides);
  };

  const handleInsertVideo = (embedUrl: string) => {
    const newSlides = [...slides];
    newSlides[activeSlide].elements.push({
      id: Date.now(),
      type: 'video',
      x: 100, y: 80,
      width: 560, height: 315,
      src: embedUrl,
    });
    setSlides(newSlides);
  };

  const handleDeleteSelected = () => {
    if (selectedElementId === null) return;
    const newSlides = [...slides];
    newSlides[activeSlide].elements = newSlides[activeSlide].elements.filter((el: any) => el.id !== selectedElementId);
    setSlides(newSlides);
    setSelectedElementId(null);
  };

  const handleDeleteSlide = (index: number) => {
    if (slides.length <= 1) return;
    const newSlides = slides.filter((_, i) => i !== index);
    setSlides(newSlides);
    if (activeSlide >= newSlides.length) setActiveSlide(newSlides.length - 1);
  };

  const handleDragEnd = (elId: number, x: number, y: number) => {
    const newSlides = [...slides];
    const el = newSlides[activeSlide].elements.find((e: any) => e.id === elId);
    if (el) {
      el.x = x;
      el.y = y;
      setSlides(newSlides);
    }
  };

  const handleTextDblClick = (elId: number) => {
    const el = slides[activeSlide].elements.find((e: any) => e.id === elId);
    if (!el) return;
    const newText = window.prompt('Edit text:', el.text || '');
    if (newText !== null) {
      const newSlides = [...slides];
      const target = newSlides[activeSlide].elements.find((e: any) => e.id === elId);
      target.text = newText;
      setSlides(newSlides);
    }
  };

  const currentElements = slides[activeSlide]?.elements || [];

  // Load images for Konva
  const [loadedImages, setLoadedImages] = useState<Record<string, HTMLImageElement>>({});
  useEffect(() => {
    const imgElements = currentElements.filter((el: any) => el.type === 'image' && el.src);
    imgElements.forEach((el: any) => {
      if (!loadedImages[el.src]) {
        const img = new window.Image();
        img.crossOrigin = 'anonymous';
        img.src = el.src;
        img.onload = () => {
          setLoadedImages(prev => ({ ...prev, [el.src]: img }));
        };
      }
    });
  }, [currentElements]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100vh', backgroundColor: '#f3f4f6' }}>
      {/* Modals */}
      {showDraw && <DrawingModal onClose={() => setShowDraw(false)} onInsertLines={handleInsertDrawLines} />}
      {showVideo && <VideoDialog onClose={() => setShowVideo(false)} onInsert={handleInsertVideo} />}

      <header style={{ display: 'flex', alignItems: 'center', padding: '0.5rem 1rem', backgroundColor: '#ffffff', borderBottom: '1px solid #ea580c' }}>
        <button onClick={() => navigate('/')} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '0.5rem', marginRight: '1rem', borderRadius: '4px' }}>
          <ArrowLeft size={20} color="#ea580c" />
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
             style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', background: '#ea580c', color: 'white', border: 'none', padding: '0.5rem 1rem', borderRadius: '4px', cursor: 'pointer' }}
          >
            <Save size={16} /> {isSaving ? 'Saving...' : 'Save'}
          </button>
        </div>
      </header>

      <div style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>
        {/* Sidebar */}
        <div style={{ width: '200px', backgroundColor: '#fff', borderRight: '1px solid #e5e7eb', padding: '1rem', overflowY: 'auto' }}>
          <button 
            onClick={() => setSlides([...slides, { id: Date.now(), elements: [] }])}
            style={{ width: '100%', padding: '0.5rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem', background: '#fef2f2', color: '#ea580c', border: '1px dashed #ea580c', borderRadius: '4px', cursor: 'pointer', marginBottom: '1rem' }}
          >
             <Plus size={16} /> Add Slide
          </button>
          
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {slides.map((s, i) => (
              <div 
                 key={s.id} 
                 onClick={() => setActiveSlide(i)}
                 style={{
                   height: '100px', backgroundColor: i === activeSlide ? '#ffedd5' : '#f9fafb',
                   border: `2px solid ${i === activeSlide ? '#ea580c' : '#e5e7eb'}`,
                   borderRadius: '4px', cursor: 'pointer', display: 'flex', alignItems: 'center',
                   justifyContent: 'center', color: '#9ca3af', fontSize: '1.5rem', position: 'relative',
                 }}
              >
                {i + 1}
                {slides.length > 1 && (
                  <button
                    onClick={(e) => { e.stopPropagation(); handleDeleteSlide(i); }}
                    style={{ position: 'absolute', top: '4px', right: '4px', background: 'none', border: 'none', cursor: 'pointer', color: '#f87171', opacity: 0.6 }}
                    title="Delete slide"
                  ><Trash2 size={14} /></button>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Toolbar & Canvas */}
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
          <div style={{ display: 'flex', gap: '0.5rem', padding: '0.5rem 2rem', backgroundColor: '#fff', borderBottom: '1px solid #e5e7eb', flexWrap: 'wrap', alignItems: 'center' }}>
            <SlideToolBtn icon={<Type size={18}/>} label="Text" onClick={() => addElement('text')} />
            <SlideToolBtn icon={<Square size={18}/>} label="Rectangle" onClick={() => addElement('rect')} />
            <SlideToolBtn icon={<CircleIcon size={18}/>} label="Circle" onClick={() => addElement('circle')} />
            
            <div style={{ width: '1px', backgroundColor: '#d1d5db', margin: '0 0.25rem', alignSelf: 'stretch' }}></div>
            <SlideToolBtn icon={<ImageIcon size={18}/>} label="Image" onClick={() => addElement('image')} />
            <SlideToolBtn icon={<PenTool size={18}/>} label="Draw" onClick={() => setShowDraw(true)} />
            <SlideToolBtn icon={<Droplet size={18}/>} label="Watermark" onClick={() => addElement('watermark')} />
            <SlideToolBtn icon={<Video size={18}/>} label="Video" onClick={() => setShowVideo(true)} />
            <SlideToolBtn icon={<Frame size={18}/>} label="Frame" onClick={() => addElement('frame')} />
            <SlideToolBtn icon={<Stamp size={18}/>} label="Stamp" onClick={() => addElement('stamp')} />
            
            {selectedElementId !== null && (
              <>
                <div style={{ width: '1px', backgroundColor: '#d1d5db', margin: '0 0.25rem', alignSelf: 'stretch' }}></div>
                <button
                  onClick={handleDeleteSelected}
                  style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', background: '#fef2f2', color: '#dc2626', border: '1px solid #fecaca', padding: '0.3rem 0.5rem', borderRadius: '4px', cursor: 'pointer', fontSize: '0.85rem' }}
                ><Trash2 size={16} /> Delete</button>
              </>
            )}
          </div>

          <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: '#e5e7eb', padding: '2rem', position: 'relative' }}>
            <div style={{ width: '800px', height: '450px', backgroundColor: 'white', boxShadow: '0 10px 15px -3px rgba(0,0,0,0.1)', position: 'relative', overflow: 'hidden' }}>
              <Stage width={800} height={450} onClick={() => setSelectedElementId(null)}>
                <Layer>
                  {currentElements.map((el: any) => {
                     if (el.type === 'text' || el.type === 'stamp' || el.type === 'watermark') {
                        return (
                          <Text
                            key={el.id}
                            x={el.x} y={el.y}
                            text={el.text}
                            fill={el.fill}
                            fontSize={el.fontSize || 24}
                            fontStyle={el.type === 'stamp' ? 'bold' : undefined}
                            rotation={el.rotation || 0}
                            draggable
                            onClick={() => setSelectedElementId(el.id)}
                            onDblClick={() => handleTextDblClick(el.id)}
                            onDragEnd={(e) => handleDragEnd(el.id, e.target.x(), e.target.y())}
                          />
                        );
                     }
                     if (el.type === 'rect' || el.type === 'frame') {
                        return (
                          <Rect
                            key={el.id}
                            x={el.x} y={el.y}
                            width={el.width} height={el.height}
                            fill={el.type === 'frame' ? 'transparent' : el.fill}
                            stroke={el.stroke || (el.type === 'frame' ? '#ea580c' : undefined)}
                            strokeWidth={el.strokeWidth || (el.type === 'frame' ? 3 : 0)}
                            draggable
                            onClick={() => setSelectedElementId(el.id)}
                            onDragEnd={(e) => handleDragEnd(el.id, e.target.x(), e.target.y())}
                          />
                        );
                     }
                     if (el.type === 'circle') {
                        return (
                          <KonvaCircle
                            key={el.id}
                            x={el.x} y={el.y}
                            radius={el.width/2}
                            fill={el.fill}
                            draggable
                            onClick={() => setSelectedElementId(el.id)}
                            onDragEnd={(e) => handleDragEnd(el.id, e.target.x(), e.target.y())}
                          />
                        );
                     }
                     if (el.type === 'line' && el.points) {
                        return (
                          <Line
                            key={el.id}
                            points={el.points}
                            stroke={el.stroke || '#333'}
                            strokeWidth={el.strokeWidth || 2}
                            lineCap="round"
                            lineJoin="round"
                            draggable
                            onClick={() => setSelectedElementId(el.id)}
                            onDragEnd={(e) => handleDragEnd(el.id, e.target.x(), e.target.y())}
                          />
                        );
                     }
                     if (el.type === 'image' && el.src && loadedImages[el.src]) {
                        return (
                          <KonvaImage
                            key={el.id}
                            x={el.x} y={el.y}
                            image={loadedImages[el.src]}
                            width={el.width || 200}
                            height={el.height || 150}
                            draggable
                            onClick={() => setSelectedElementId(el.id)}
                            onDragEnd={(e) => handleDragEnd(el.id, e.target.x(), e.target.y())}
                          />
                        );
                     }
                     return null;
                  })}
                </Layer>
              </Stage>

              {/* Video elements rendered as HTML overlays on top of the Konva canvas */}
              {currentElements.filter((el: any) => el.type === 'video').map((el: any) => (
                <div
                  key={el.id}
                  style={{
                    position: 'absolute', left: el.x, top: el.y,
                    width: el.width || 400, height: el.height || 225,
                    border: selectedElementId === el.id ? '2px solid #ea580c' : '2px solid transparent',
                    borderRadius: '4px', overflow: 'hidden', cursor: 'move',
                    boxShadow: '0 2px 8px rgba(0,0,0,0.15)',
                  }}
                  onClick={() => setSelectedElementId(el.id)}
                >
                  <iframe
                    src={el.src}
                    width="100%"
                    height="100%"
                    style={{ border: 'none', pointerEvents: selectedElementId === el.id ? 'auto' : 'none' }}
                    title="Video embed"
                    allowFullScreen
                  />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function SlideToolBtn({ icon, label, onClick }: { icon: React.ReactNode; label: string; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      style={{ background: 'none', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.25rem', color: '#4b5563', padding: '0.3rem 0.5rem', borderRadius: '4px', fontSize: '0.85rem', transition: 'color 0.15s' }}
      onMouseEnter={(e) => (e.currentTarget.style.color = '#ea580c')}
      onMouseLeave={(e) => (e.currentTarget.style.color = '#4b5563')}
    >{icon} {label}</button>
  );
}
