import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../contexts/AuthContext';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Input } from '../components/ui/input';
import { Search, FileText, Calendar } from 'lucide-react';
import { Button } from '../components/ui/button';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const HistoryPage = () => {
  const { token } = useAuth();
  const [history, setHistory] = useState([]);
  const [filteredHistory, setFilteredHistory] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);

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

  return (
    <div className="space-y-8 animate-in fade-in duration-300">
      <div>
        <h1 className="text-4xl font-bold mb-2">History</h1>
        <p className="text-muted-foreground">Browse all your previous questions and answers</p>
      </div>

      {/* Search Bar */}
      <Card className="border-border" data-testid="search-card">
        <CardContent className="pt-6">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground" strokeWidth={1.5} />
            <Input
              type="text"
              placeholder="Search questions..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 h-11"
              data-testid="search-input"
            />
          </div>
        </CardContent>
      </Card>

      {/* History Items */}
      <Card className="border-border">
        <CardHeader>
          <CardTitle>Question History</CardTitle>
          <CardDescription>
            {filteredHistory.length} {filteredHistory.length === 1 ? 'result' : 'results'}
            {searchQuery && ` for "${searchQuery}"`}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="text-center py-12 text-muted-foreground">Loading history...</div>
          ) : filteredHistory.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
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
                  className="border border-border rounded-lg p-5 hover:shadow-md transition-all duration-200"
                  data-testid={`history-item-${index}`}
                >
                  <div className="space-y-3">
                    {/* Question */}
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
                          Question
                        </span>
                        <div className="flex items-center gap-3">
                          {item.is_edited && (
                            <span className="text-xs bg-yellow-100 dark:bg-yellow-900 text-yellow-700 dark:text-yellow-300 px-2 py-1 rounded">
                              Edited
                            </span>
                          )}
                          <span className="text-xs font-mono bg-muted px-2 py-1 rounded">
                            {item.confidence_score}%
                          </span>
                        </div>
                      </div>
                      <p className="font-medium text-base" data-testid={`question-text-${index}`}>{item.question}</p>
                    </div>

                    {/* Answer */}
                    {item.answer && (
                      <div>
                        <span className="text-xs font-medium text-muted-foreground uppercase tracking-wide block mb-2">
                          Answer
                        </span>
                        <p className="text-sm text-muted-foreground leading-relaxed" data-testid={`answer-text-${index}`}>
                          {item.answer}
                        </p>
                      </div>
                    )}

                    {/* Metadata */}
                    <div className="flex items-center gap-4 pt-2 text-xs text-muted-foreground">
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
                          <span>{new Date(item.created_at).toLocaleString()}</span>
                        </div>
                      )}
                      <span className="px-2 py-0.5 bg-muted rounded">
                        {item.source_type}
                      </span>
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
