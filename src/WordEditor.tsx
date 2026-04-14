import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Image from '@tiptap/extension-image';
import Table from '@tiptap/extension-table';
import TableRow from '@tiptap/extension-table-row';
import TableCell from '@tiptap/extension-table-cell';
import TableHeader from '@tiptap/extension-table-header';
import { ArrowLeft, Save, Bold, Italic, Strikethrough, Code, List, ListOrdered, Quote, Image as ImageIcon, PenTool, Droplet, Shapes, Table as TableIcon } from 'lucide-react';
import mammoth from 'mammoth';

const API_BASE = 'http://localhost:3001/api/documents';

export default function WordEditor() {
  const { filename } = useParams();
  const navigate = useNavigate();
  const [docName, setDocName] = useState(filename || 'Untitled.txt');
  const [isSaving, setIsSaving] = useState(false);
  const [lastSaved, setLastSaved] = useState<Date | null>(null);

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

  if (!editor) {
    return null;
  }

  return (
    <div className="editor-layout" style={{ display: 'flex', flexDirection: 'column', height: '100vh', backgroundColor: '#f3f4f6' }}>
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
        <ToolbarButton onClick={addImage} active={false} icon={<ImageIcon size={18} />} />
        <ToolbarButton onClick={() => alert('Drawing tool to be implemented (Canvas overlay required)')} active={false} icon={<PenTool size={18} />} />
        <ToolbarButton onClick={() => editor.chain().focus().setContent(editor.getHTML() + '<div style="position:fixed;top:50%;left:50%;transform:translate(-50%,-50%) rotate(-45deg);opacity:0.1;font-size:100px;pointer-events:none;">WATERMARK</div>').run()} active={false} icon={<Droplet size={18} />} />
        <ToolbarButton onClick={() => alert('Shapes functionality to be implemented')} active={false} icon={<Shapes size={18} />} />
        <ToolbarButton onClick={insertTable} active={editor.isActive('table')} icon={<TableIcon size={18} />} />
      </div>

      {/* Editor Canvas */}
      <main style={{ flex: 1, overflowY: 'auto', padding: '2rem' }}>
        <div style={{ maxWidth: '850px', margin: '0 auto', backgroundColor: 'white', minHeight: '800px', padding: '4rem', boxShadow: '0 1px 3px 0 rgba(0, 0, 0, 0.1), 0 1px 2px 0 rgba(0, 0, 0, 0.06)', borderRadius: '2px' }}>
          <EditorContent editor={editor} style={{ outline: 'none', lineHeight: '1.6', fontSize: '1.05rem', color: '#1f2937' }} />
        </div>
      </main>
    </div>
  );
}

function ToolbarButton({ onClick, active, icon, text }: any) {
  return (
    <button
      onClick={onClick}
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
