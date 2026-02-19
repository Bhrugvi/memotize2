import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../contexts/AuthContext';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Input } from '../components/ui/input';
import { Textarea } from '../components/ui/textarea';
import { Search, FileText, Calendar, Download, Edit2 } from 'lucide-react';
import { Button } from '../components/ui/button';
import { toast } from 'sonner';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const HistoryPage = () => {
  const { token } = useAuth();
  const [history, setHistory] = useState([]);
  const [filteredHistory, setFilteredHistory] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState(null);
  const [editedAnswer, setEditedAnswer] = useState('');

  useEffect(() => {
    loadHistory();
  }, []);

  useEffect(() => {
    if (searchQuery.trim()) {
      const filtered = history.filter(item =>
        item.question.toLowerCase().includes(searchQuery.toLowerCase())
      );
      setFilteredHistory(filtered);
    } else {
      setFilteredHistory(history);
    }
  }, [searchQuery, history]);

  const loadHistory = async () => {
    try {
      const response = await axios.get(`${API}/history`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setHistory(response.data);
      setFilteredHistory(response.data);
    } catch (error) {
      console.error('Failed to load history', error);
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (item) => {
    setEditingId(item.answer_id);
    setEditedAnswer(item.answer);
  };

  const handleSaveEdit = async (item) => {
    try {
      await axios.put(
        `${API}/answers/${item.answer_id}/edit`,
        { answer_text: editedAnswer },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      // Update local state
      const updated = history.map(h => 
        h.answer_id === item.answer_id 
          ? { ...h, answer: editedAnswer, confidence_score: 100, is_edited: true }
          : h
      );
      setHistory(updated);
      setEditingId(null);
      toast.success('Answer updated! Confidence set to 100%');
    } catch (error) {
      toast.error('Failed to save edit');
    }
  };

  const handleCancelEdit = () => {
    setEditingId(null);
    setEditedAnswer('');
  };

  const handleDownload = (item) => {
    const content = `Question: ${item.question}\n\nAnswer: ${item.answer}\n\nConfidence Score: ${item.confidence_score}%\nSource: ${item.document_name || 'N/A'}\nPages: ${item.page_numbers || 'N/A'}\nDate: ${new Date(item.created_at).toLocaleString()}\nEdited: ${item.is_edited ? 'Yes' : 'No'}`;
    
    const blob = new Blob([content], { type: 'text/plain' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `memotize-qa-${item.question_id}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
    toast.success('Downloaded successfully!');
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-300">
      <div>
        <h1 className="text-4xl font-bold text-slate-900 dark:text-white mb-2">History</h1>
        <p className="text-slate-600 dark:text-slate-400">Browse all your previous questions and answers</p>
      </div>

      {/* Search Bar */}
      <Card className="border-blue-200 dark:border-blue-900 bg-white dark:bg-slate-800" data-testid="search-card">
        <CardContent className="pt-6">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-slate-600 dark:text-slate-400" strokeWidth={1.5} />
            <Input
              type="text"
              placeholder="Search questions..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 h-11 bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
              data-testid="search-input"
            />
          </div>
        </CardContent>
      </Card>

      {/* History Items */}
      <Card className="border-blue-200 dark:border-blue-900 bg-white dark:bg-slate-800">
        <CardHeader>
          <CardTitle className="text-slate-900 dark:text-white">Question History</CardTitle>
          <CardDescription className="text-slate-600 dark:text-slate-400">
            {filteredHistory.length} {filteredHistory.length === 1 ? 'result' : 'results'}
            {searchQuery && ` for "${searchQuery}"`}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="text-center py-12 text-slate-600 dark:text-slate-400">Loading history...</div>
          ) : filteredHistory.length === 0 ? (
            <div className="text-center py-12 text-slate-600 dark:text-slate-400">
              {searchQuery ? (
                <>
                  <Search className="w-12 h-12 mx-auto mb-4 opacity-50" strokeWidth={1.5} />
                  <p>No results found for "{searchQuery}"</p>
                </>
              ) : (
                <>
                  <FileText className="w-12 h-12 mx-auto mb-4 opacity-50" strokeWidth={1.5} />
                  <p>No questions in history yet</p>
                </>
              )}
            </div>
          ) : (
            <div className="space-y-4">
              {filteredHistory.map((item, index) => (
                <div
                  key={item.question_id}
                  className="border border-blue-200 dark:border-blue-900 rounded-lg p-5 hover:shadow-md transition-all duration-200 bg-white dark:bg-slate-800"
                  data-testid={`history-item-${index}`}
                >
                  <div className="space-y-3">
                    {/* Question */}
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-xs font-medium text-slate-600 dark:text-slate-400 uppercase tracking-wide">
                          Question
                        </span>
                        <div className="flex items-center gap-3">
                          {item.is_edited && (
                            <span className="text-xs bg-yellow-100 dark:bg-yellow-900 text-yellow-700 dark:text-yellow-300 px-2 py-1 rounded">
                              Edited
                            </span>
                          )}
                          <span className="text-xs font-mono bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 px-2 py-1 rounded">
                            {item.confidence_score}%
                          </span>
                        </div>
                      </div>
                      <p className="font-medium text-base text-slate-900 dark:text-white" data-testid={`question-text-${index}`}>{item.question}</p>
                    </div>

                    {/* Answer */}
                    {item.answer && (
                      <div>
                        <span className="text-xs font-medium text-slate-600 dark:text-slate-400 uppercase tracking-wide block mb-2">
                          Answer
                        </span>
                        {editingId === item.answer_id ? (
                          <div className="space-y-3">
                            <Textarea
                              value={editedAnswer}
                              onChange={(e) => setEditedAnswer(e.target.value)}
                              rows={4}
                              className="resize-none bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
                            />
                            <div className="flex gap-2">
                              <Button
                                onClick={() => handleSaveEdit(item)}
                                className="bg-blue-600 hover:bg-blue-700 text-white"
                                size="sm"
                              >
                                Save
                              </Button>
                              <Button
                                onClick={handleCancelEdit}
                                variant="outline"
                                className="border-slate-300 dark:border-slate-700"
                                size="sm"
                              >
                                Cancel
                              </Button>
                            </div>
                          </div>
                        ) : (
                          <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed" data-testid={`answer-text-${index}`}>
                            {item.answer}
                          </p>
                        )}
                      </div>
                    )}

                    {/* Metadata */}
                    <div className="flex items-center justify-between pt-2">
                      <div className="flex items-center gap-4 text-xs text-slate-600 dark:text-slate-400">
                        {item.document_name && (
                          <div className="flex items-center gap-1">
                            <FileText className="w-3 h-3" strokeWidth={1.5} />
                            <span>{item.document_name}</span>
                            {item.page_numbers && <span> • Pages: {item.page_numbers}</span>}
                          </div>
                        )}
                        {item.created_at && (
                          <div className="flex items-center gap-1">
                            <Calendar className="w-3 h-3" strokeWidth={1.5} />
                            <span>{new Date(item.created_at).toLocaleDateString()}</span>
                          </div>
                        )}
                        <span className="px-2 py-0.5 bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 rounded">
                          {item.source_type}
                        </span>
                      </div>
                      
                      {/* Action Buttons */}
                      {editingId !== item.answer_id && (
                        <div className="flex gap-2">
                          <Button
                            onClick={() => handleEdit(item)}
                            variant="outline"
                            size="sm"
                            className="border-blue-300 dark:border-blue-800 text-blue-700 dark:text-blue-300 hover:bg-blue-50 dark:hover:bg-blue-900/30"
                          >
                            <Edit2 className="w-3 h-3 mr-1" />
                            Edit
                          </Button>
                          <Button
                            onClick={() => handleDownload(item)}
                            variant="outline"
                            size="sm"
                            className="border-blue-300 dark:border-blue-800 text-blue-700 dark:text-blue-300 hover:bg-blue-50 dark:hover:bg-blue-900/30"
                          >
                            <Download className="w-3 h-3 mr-1" />
                            Download
                          </Button>
                        </div>
                      )}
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

export default HistoryPage;
