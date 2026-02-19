import React, { useState } from 'react';
import axios from 'axios';
import { useAuth } from '../contexts/AuthContext';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Upload, FileSpreadsheet, CheckCircle, Sparkles } from 'lucide-react';
import { toast } from 'sonner';
import { Progress } from '../components/ui/progress';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const ExcelQuestionsPage = () => {
  const { token } = useAuth();
  const [file, setFile] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [answers, setAnswers] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [progress, setProgress] = useState(0);

  const handleFileChange = (e) => {
    const selectedFile = e.target.files[0];
    if (selectedFile && (selectedFile.name.endsWith('.xlsx') || selectedFile.name.endsWith('.xls'))) {
      setFile(selectedFile);
      setQuestions([]);
      setAnswers([]);
    } else {
      toast.error('Please select an Excel file (.xlsx or .xls)');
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
      const response = await axios.post(`${API}/excel/upload`, formData, {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'multipart/form-data'
        }
      });
      setQuestions(response.data.questions);
      toast.success(`${response.data.count} questions extracted!`);
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Upload failed');
    } finally {
      setUploading(false);
    }
  };

  const handleProcess = async () => {
    if (questions.length === 0) {
      toast.error('No questions to process');
      return;
    }

    setProcessing(true);
    setProgress(0);

    try {
      const response = await axios.post(
        `${API}/excel/process`,
        { questions },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setAnswers(response.data.results);
      setProgress(100);
      toast.success('All questions processed!');
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Processing failed');
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-300">
      <div>
        <h1 className="text-4xl font-bold mb-2">Excel Questions</h1>
        <p className="text-muted-foreground">Upload Excel files with questions for batch processing</p>
      </div>

      {/* Upload Section */}
      <Card className="border-border border-2 border-dashed" data-testid="excel-upload-card">
        <CardHeader>
          <CardTitle>Upload Excel File</CardTitle>
          <CardDescription>Questions should be in the first column</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-center w-full">
            <label
              htmlFor="excel-upload"
              className="flex flex-col items-center justify-center w-full h-48 border-2 border-border border-dashed rounded-lg cursor-pointer bg-muted/30 hover:bg-muted/50 transition-colors"
              data-testid="excel-drop-zone"
            >
              <div className="flex flex-col items-center justify-center pt-5 pb-6">
                {file ? (
                  <>
                    <CheckCircle className="w-10 h-10 text-success mb-3" strokeWidth={1.5} />
                    <p className="mb-2 text-sm font-medium">{file.name}</p>
                  </>
                ) : (
                  <>
                    <FileSpreadsheet className="w-10 h-10 text-muted-foreground mb-3" strokeWidth={1.5} />
                    <p className="mb-2 text-sm font-medium">Click to upload Excel file</p>
                    <p className="text-xs text-muted-foreground">.xlsx or .xls files</p>
                  </>
                )}
              </div>
              <input
                id="excel-upload"
                type="file"
                className="hidden"
                accept=".xlsx,.xls"
                onChange={handleFileChange}
                data-testid="excel-file-input"
              />
            </label>
          </div>
          <Button
            onClick={handleUpload}
            disabled={!file || uploading}
            className="w-full h-11"
            data-testid="extract-questions-button"
          >
            {uploading ? 'Extracting...' : 'Extract Questions'}
          </Button>
        </CardContent>
      </Card>

      {/* Questions List */}
      {questions.length > 0 && (
        <Card className="border-border">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Extracted Questions</CardTitle>
                <CardDescription>{questions.length} questions found</CardDescription>
              </div>
              <Button
                onClick={handleProcess}
                disabled={processing}
                data-testid="process-all-button"
              >
                {processing ? 'Processing...' : 'Process All Questions'}
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {processing && (
              <div className="mb-4">
                <Progress value={progress} className="h-2" />
              </div>
            )}
            <div className="space-y-3 max-h-96 overflow-y-auto">
              {questions.map((q, index) => (
                <div
                  key={index}
                  className="p-3 border border-border rounded-md"
                  data-testid={`question-item-${index}`}
                >
                  <p className="text-sm">{q}</p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Answers Display */}
      {answers.length > 0 && (
        <Card className="border-border">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-blue-600" strokeWidth={1.5} />
              Generated Answers
            </CardTitle>
            <CardDescription>Review and export your results</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-6">
              {answers.map((item, index) => (
                <div
                  key={index}
                  className="border border-border rounded-lg p-4 space-y-3"
                  data-testid={`answer-item-${index}`}
                >
                  <div>
                    <span className="text-xs font-medium text-muted-foreground">Question {index + 1}</span>
                    <p className="font-medium mt-1">{item.question}</p>
                  </div>
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-medium text-muted-foreground">Answer</span>
                      <span className="text-xs font-mono bg-muted px-2 py-1 rounded">
                        {item.confidence_score}%
                      </span>
                    </div>
                    <p className="text-sm">{item.answer}</p>
                  </div>
                  {item.document_name && (
                    <div className="text-xs text-muted-foreground">
                      Source: {item.document_name} • Pages: {item.page_numbers}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default ExcelQuestionsPage;
