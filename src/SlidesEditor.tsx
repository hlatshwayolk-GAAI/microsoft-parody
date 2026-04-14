import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Save, Plus, Type, Square, Circle as CircleIcon, Image as ImageIcon, PenTool, Droplet, Video, AlignLeft, Frame, Stamp } from 'lucide-react';
import { Stage, Layer, Rect, Text, Circle as KonvaCircle } from 'react-konva';

const API_BASE = 'http://localhost:3001/api/documents';

export default function SlidesEditor() {
  const { filename } = useParams();
  const navigate = useNavigate();
  const [docName, setDocName] = useState(filename || 'Untitled.slides');
  const [isSaving, setIsSaving] = useState(false);
  const [lastSaved, setLastSaved] = useState<Date | null>(null);
  
  // Slides data structure
  const [slides, setSlides] = useState<any[]>([{ id: 1, elements: [] }]);
  const [activeSlide, setActiveSlide] = useState(0);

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
    }

    if (type === 'watermark') {
      newEl.text = 'CONFIDENTIAL';
      newEl.fill = 'rgba(0,0,0,0.1)';
      newEl.fontSize = 80;
      newEl.rotation = -45;
    }

    newSlides[activeSlide].elements.push(newEl);
    setSlides(newSlides);
  };

  const currentElements = slides[activeSlide]?.elements || [];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100vh', backgroundColor: '#f3f4f6' }}>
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
                 style={{ height: '100px', backgroundColor: i === activeSlide ? '#ffedd5' : '#f9fafb', border: `1px solid ${i === activeSlide ? '#ea580c' : '#e5e7eb'}`, borderRadius: '4px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#9ca3af', fontSize: '2rem' }}
              >
                {i + 1}
              </div>
            ))}
          </div>
        </div>

        {/* Toolbar & Canvas */}
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
          <div style={{ display: 'flex', gap: '1rem', padding: '0.5rem 2rem', backgroundColor: '#fff', borderBottom: '1px solid #e5e7eb', flexWrap: 'wrap' }}>
            <button onClick={() => addElement('text')} style={{ background: 'none', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.25rem', color: '#4b5563' }}><Type size={18}/> Text</button>
            <button onClick={() => addElement('rect')} style={{ background: 'none', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.25rem', color: '#4b5563' }}><Square size={18}/> Rectangle</button>
            <button onClick={() => addElement('circle')} style={{ background: 'none', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.25rem', color: '#4b5563' }}><CircleIcon size={18}/> Circle</button>
            
            <div style={{ width: '1px', backgroundColor: '#d1d5db', margin: '0 0.5rem' }}></div>
            <button onClick={() => addElement('image')} style={{ background: 'none', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.25rem', color: '#4b5563' }}><ImageIcon size={18}/> Image</button>
            <button onClick={() => alert('Freehand Draw tool requires a dedicated drawing layer. Pro feature!')} style={{ background: 'none', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.25rem', color: '#4b5563' }}><PenTool size={18}/> Draw</button>
            <button onClick={() => addElement('watermark')} style={{ background: 'none', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.25rem', color: '#4b5563' }}><Droplet size={18}/> Watermark</button>
            <button onClick={() => alert('Video requires a custom HTML overlay for Konva.')} style={{ background: 'none', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.25rem', color: '#4b5563' }}><Video size={18}/> Video</button>
            <button onClick={() => addElement('rect')} style={{ background: 'none', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.25rem', color: '#4b5563' }}><Frame size={18}/> Frame</button>
            <button onClick={() => addElement('stamp')} style={{ background: 'none', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.25rem', color: '#4b5563' }}><Stamp size={18}/> Stamp</button>
          </div>

          <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: '#e5e7eb', padding: '2rem' }}>
            <div style={{ width: '800px', height: '450px', backgroundColor: 'white', boxShadow: '0 10px 15px -3px rgba(0,0,0,0.1)', position: 'relative' }}>
              <Stage width={800} height={450}>
                <Layer>
                  {currentElements.map((el: any, i: number) => {
                     if (el.type === 'text' || el.type === 'stamp' || el.type === 'watermark') {
                        return <Text key={i} x={el.x} y={el.y} text={el.text} fill={el.fill} fontSize={el.fontSize || 24} rotation={el.rotation || 0} draggable />;
                     }
                     if (el.type === 'rect') {
                        return <Rect key={i} x={el.x} y={el.y} width={el.width} height={el.height} fill={el.fill} draggable />;
                     }
                     if (el.type === 'circle') {
                        return <KonvaCircle key={i} x={el.x} y={el.y} radius={el.width/2} fill={el.fill} draggable />;
                     }
                     return null;
                  })}
                </Layer>
              </Stage>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
