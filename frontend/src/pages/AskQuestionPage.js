import React, { useState } from 'react';
import axios from 'axios';
import { useAuth } from '../contexts/AuthContext';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Textarea } from '../components/ui/textarea';
import { MessageSquare, Sparkles, FileText } from 'lucide-react';
import { toast } from 'sonner';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const AskQuestionPage = () => {
  const { token } = useAuth();
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState(null);
  const [loading, setLoading] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editedAnswer, setEditedAnswer] = useState('');

  const handleAsk = async () => {
    if (!question.trim()) {
      toast.error('Please enter a question');
      return;
    }

    setLoading(true);
    setAnswer(null);

    try {
      const response = await axios.post(
        `${API}/questions/ask`,
        { question },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setAnswer(response.data);
      if (response.data.from_history) {
        toast.success('Answer found in history!');
      } else {
        toast.success('Answer generated successfully!');
      }
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to get answer');
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = () => {
    setIsEditing(true);
    setEditedAnswer(answer.answer);
  };

  const handleSaveEdit = async () => {
    try {
      await axios.put(
        `${API}/answers/${answer.answer_id}/edit`,
        { answer_text: editedAnswer },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setAnswer({ ...answer, answer: editedAnswer, confidence_score: 100, is_edited: true });
      setIsEditing(false);
      toast.success('Answer updated! Confidence set to 100%');
    } catch (error) {
      toast.error('Failed to save edit');
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-300 max-w-4xl mx-auto">
      <div>
        <h1 className="text-4xl font-bold text-slate-900 dark:text-white mb-2">Ask a Question</h1>
        <p className="text-slate-600 dark:text-slate-400">Query your documents with natural language</p>
      </div>

      {/* Question Input */}
      <Card className="border-blue-200 dark:border-blue-900 bg-white dark:bg-slate-800" data-testid="question-card">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-slate-900 dark:text-white">
            <MessageSquare className="w-5 h-5 text-blue-600" strokeWidth={1.5} />
            Your Question
          </CardTitle>
          <CardDescription className="text-slate-600 dark:text-slate-400">Ask anything about your uploaded documents</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <Textarea
            placeholder="What would you like to know?"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            rows={4}
            className="resize-none bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
            data-testid="question-input"
          />
          <Button
            onClick={handleAsk}
            disabled={loading || !question.trim()}
            className="w-full h-11 bg-blue-600 hover:bg-blue-700 text-white"
            data-testid="ask-button"
          >
            {loading ? (
              <span className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 animate-pulse" />
                Analyzing...
              </span>
            ) : (
              'Get Answer'
            )}
          </Button>
        </CardContent>
      </Card>

      {/* Answer Display */}
      {answer && (
        <Card className="border-blue-200 dark:border-blue-900 border-l-4 border-l-blue-600 bg-white dark:bg-slate-800" data-testid="answer-card">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-2 text-slate-900 dark:text-white">
                <Sparkles className="w-5 h-5 text-blue-600" strokeWidth={1.5} />
                Answer
              </CardTitle>
              <div className="flex items-center gap-4">
                {answer.from_history && (
                  <span className="text-xs bg-blue-100 dark:bg-blue-900 text-blue-700 dark:text-blue-300 px-2 py-1 rounded">
                    From History
                  </span>
                )}
                <div className="text-sm font-mono bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 px-3 py-1 rounded">
                  {answer.confidence_score}% confidence
                </div>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            {isEditing ? (
              <div className="space-y-3">
                <Textarea
                  value={editedAnswer}
                  onChange={(e) => setEditedAnswer(e.target.value)}
                  rows={6}
                  className="resize-none bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700"
                  data-testid="edit-answer-input"
                />
                <div className="flex gap-2">
                  <Button onClick={handleSaveEdit} className="bg-blue-600 hover:bg-blue-700 text-white" data-testid="save-edit-button">Save Changes</Button>
                  <Button variant="outline" onClick={() => setIsEditing(false)} className="border-slate-300 dark:border-slate-700" data-testid="cancel-edit-button">Cancel</Button>
                </div>
              </div>
            ) : (
              <>
                <p className="text-base leading-relaxed text-slate-900 dark:text-white" data-testid="answer-text">{answer.answer}</p>
                {answer.document_name && (
                  <div className="flex items-start gap-2 p-4 bg-blue-50 dark:bg-blue-900/20 rounded-md border border-blue-200 dark:border-blue-900">
                    <FileText className="w-4 h-4 mt-0.5 text-blue-600 dark:text-blue-400" strokeWidth={1.5} />
                    <div className="text-sm text-slate-700 dark:text-slate-300">
                      <span className="font-medium">Source:</span> {answer.document_name}
                      {answer.page_numbers && (
                        <span className="text-slate-600 dark:text-slate-400"> • Pages: {answer.page_numbers}</span>
                      )}
                    </div>
                  </div>
                )}
                <Button variant="outline" onClick={handleEdit} className="border-blue-300 dark:border-blue-800 text-blue-700 dark:text-blue-300 hover:bg-blue-50 dark:hover:bg-blue-900/30" data-testid="edit-answer-button">
                  Edit Answer
                </Button>
              </>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default AskQuestionPage;
