import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Document, Page, pdfjs } from 'react-pdf';
import 'react-pdf/dist/esm/Page/AnnotationLayer.css';
import 'react-pdf/dist/esm/Page/TextLayer.css';
import { ArrowLeft, ZoomIn, ZoomOut, Edit3, Merge, SplitSquareHorizontal, Download } from 'lucide-react';
import { PDFDocument } from 'pdf-lib';

import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

pdfjs.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

export default function PdfViewer({ externalFile }: { externalFile?: File }) {
  const { filename } = useParams();
  const navigate = useNavigate();
  const [numPages, setNumPages] = useState<number | null>(null);
  const [scale, setScale] = useState(1.2);
  const [fileUrl, setFileUrl] = useState<string | File>('');

  useEffect(() => {
    if (externalFile) {
      setFileUrl(externalFile);
      return;
    }
    if (filename) {
      // In a real app we'd fetch the binary BLOB, but since our server returns base64, we can use a data URL.
      // Wait, our server returns JSON {content: "..."}.
      // To properly view PDFs, we need the server to return the raw file.
      // We will point directly to the backend static documents route instead!
      setFileUrl(`http://localhost:3001/api/documents/raw/${encodeURIComponent(filename)}`);
    }
  }, [filename, externalFile]);

  function onDocumentLoadSuccess({ numPages }: { numPages: number }) {
    setNumPages(numPages);
  }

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

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100vh', backgroundColor: '#525659' }}>
      <header style={{ display: 'flex', alignItems: 'center', padding: '0.5rem 1rem', backgroundColor: '#323639', color: 'white', borderBottom: '1px solid #dc2626' }}>
        <button onClick={() => navigate('/')} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '0.5rem', marginRight: '1rem', color: 'white' }}>
          <ArrowLeft size={20} />
        </button>
        <span style={{ fontWeight: 500 }}>{externalFile ? externalFile.name : filename || 'PDF Viewer'}</span>
        
        <div style={{ marginLeft: 'auto', display: 'flex', gap: '1rem', alignItems: 'center' }}>
          <button onClick={() => alert('PDF Text Editing requires a complex UI overlay or OCR. Pro feature coming soon!')} style={{ background: 'none', color: 'white', border: 'none', cursor: 'pointer', display: 'flex', gap: '0.25rem', alignItems: 'center' }} title="Edit PDF"><Edit3 size={18} /> Edit</button>
          <button onClick={mergePDFs} style={{ background: 'none', color: 'white', border: 'none', cursor: 'pointer', display: 'flex', gap: '0.25rem', alignItems: 'center' }} title="Merge PDFs"><Merge size={18} /> Merge</button>
          <button onClick={splitPDF} style={{ background: 'none', color: 'white', border: 'none', cursor: 'pointer', display: 'flex', gap: '0.25rem', alignItems: 'center' }} title="Split PDF"><SplitSquareHorizontal size={18} /> Split</button>
          <button onClick={downloadPDF} style={{ background: 'none', color: 'white', border: 'none', cursor: 'pointer', display: 'flex', gap: '0.25rem', alignItems: 'center' }} title="Download"><Download size={18} /> Download</button>
          <div style={{ width: '1px', background: '#555', height: '24px', margin: '0 0.5rem' }}></div>
          <button onClick={() => setScale(s => s - 0.2)} style={{ background: 'none', color: 'white', border: 'none', cursor: 'pointer' }}><ZoomOut /></button>
          <span>{Math.round(scale * 100)}%</span>
          <button onClick={() => setScale(s => s + 0.2)} style={{ background: 'none', color: 'white', border: 'none', cursor: 'pointer' }}><ZoomIn /></button>
        </div>
      </header>

      <main style={{ flex: 1, overflowY: 'auto', padding: '2rem', display: 'flex', justifyContent: 'center' }}>
        {fileUrl && (
          <Document 
            file={fileUrl} 
            onLoadSuccess={onDocumentLoadSuccess}
            loading={<div style={{ color: 'white' }}>Loading PDF...</div>}
          >
            {Array.from(new Array(numPages), (_, index) => (
              <div key={`page_${index + 1}`} style={{ marginBottom: '1rem', boxShadow: '0 4px 6px rgba(0,0,0,0.3)' }}>
                <Page 
                  pageNumber={index + 1} 
                  scale={scale} 
                  renderTextLayer={true} 
                  renderAnnotationLayer={true} 
                />
              </div>
            ))}
          </Document>
        )}
      </main>
    </div>
  );
}
