import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../contexts/AuthContext';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Upload, FileText, CheckCircle } from 'lucide-react';
import { toast } from 'sonner';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const UploadPDFPage = () => {
  const { token } = useAuth();
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [documents, setDocuments] = useState([]);

  useEffect(() => {
    loadDocuments();
  }, []);

  const loadDocuments = async () => {
    try {
      const response = await axios.get(`${API}/documents`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setDocuments(response.data);
    } catch (error) {
      console.error('Failed to load documents', error);
    }
  };

  const handleFileChange = (e) => {
    const selectedFile = e.target.files[0];
    if (selectedFile && selectedFile.type === 'application/pdf') {
      setFile(selectedFile);
    } else {
      toast.error('Please select a PDF file');
    }
  };

  const handleUpload = async () => {
    if (!file) {
      toast.error('Please select a file first');
      return;
    }

    setUploading(true);
    const formData = new FormData();
    formData.append('file', file);

    try {
      await axios.post(`${API}/documents/upload`, formData, {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'multipart/form-data'
        }
      });
      toast.success('Document uploaded and processed successfully!');
      setFile(null);
      loadDocuments();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Upload failed');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-300">
      <div>
        <h1 className="text-4xl font-bold text-slate-900 dark:text-white mb-2">Upload Documents</h1>
        <p className="text-slate-600 dark:text-slate-400">Add PDF documents to your knowledge base</p>
      </div>

      {/* Upload Section */}
      <Card className="border-blue-200 dark:border-blue-900 border-2 border-dashed bg-white dark:bg-slate-800" data-testid="upload-card">
        <CardHeader>
          <CardTitle className="text-slate-900 dark:text-white">Upload PDF Document</CardTitle>
          <CardDescription className="text-slate-600 dark:text-slate-400">Select a PDF file to process and add to your library</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-center w-full">
            <label
              htmlFor="pdf-upload"
              className="flex flex-col items-center justify-center w-full h-64 border-2 border-blue-300 dark:border-blue-800 border-dashed rounded-lg cursor-pointer bg-blue-50 dark:bg-blue-900/20 hover:bg-blue-100 dark:hover:bg-blue-900/30 transition-colors"
              data-testid="file-drop-zone"
            >
              <div className="flex flex-col items-center justify-center pt-5 pb-6">
                {file ? (
                  <>
                    <CheckCircle className="w-12 h-12 text-blue-600 dark:text-blue-400 mb-4" strokeWidth={1.5} />
                    <p className="mb-2 text-sm font-medium text-slate-900 dark:text-white">{file.name}</p>
                    <p className="text-xs text-slate-600 dark:text-slate-400">{(file.size / 1024 / 1024).toFixed(2)} MB</p>
                  </>
                ) : (
                  <>
                    <Upload className="w-12 h-12 text-blue-600 dark:text-blue-400 mb-4" strokeWidth={1.5} />
                    <p className="mb-2 text-sm font-medium text-slate-900 dark:text-white">Click to upload or drag and drop</p>
                    <p className="text-xs text-slate-600 dark:text-slate-400">PDF files only</p>
                  </>
                )}
              </div>
              <input
                id="pdf-upload"
                type="file"
                className="hidden"
                accept=".pdf"
                onChange={handleFileChange}
                data-testid="file-input"
              />
            </label>
          </div>
          <Button
            onClick={handleUpload}
            disabled={!file || uploading}
            className="w-full h-11 bg-blue-600 hover:bg-blue-700 text-white"
            data-testid="upload-submit-button"
          >
            {uploading ? 'Processing...' : 'Upload and Process'}
          </Button>
        </CardContent>
      </Card>

      {/* Documents List */}
      <Card className="border-blue-200 dark:border-blue-900 bg-white dark:bg-slate-800">
        <CardHeader>
          <CardTitle className="text-slate-900 dark:text-white">Your Documents</CardTitle>
          <CardDescription className="text-slate-600 dark:text-slate-400">Previously uploaded PDF files</CardDescription>
        </CardHeader>
        <CardContent>
          {documents.length === 0 ? (
            <div className="text-center py-12 text-slate-600 dark:text-slate-400">
              <FileText className="w-12 h-12 mx-auto mb-4 opacity-50" strokeWidth={1.5} />
              <p>No documents uploaded yet</p>
            </div>
          ) : (
            <div className="space-y-3">
              {documents.map((doc, index) => (
                <div
                  key={doc.id}
                  className="flex items-center justify-between p-4 border border-blue-200 dark:border-blue-900 rounded-md hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-colors"
                  data-testid={`document-item-${index}`}
                >
                  <div className="flex items-center gap-3">
                    <FileText className="w-5 h-5 text-blue-600 dark:text-blue-400" strokeWidth={1.5} />
                    <div>
                      <p className="font-medium text-slate-900 dark:text-white">{doc.filename}</p>
                      <p className="text-xs text-slate-600 dark:text-slate-400">
                        {doc.page_count} pages • Uploaded {new Date(doc.upload_date).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default UploadPDFPage;
