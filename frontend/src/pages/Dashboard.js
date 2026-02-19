import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../contexts/AuthContext';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { FileText, MessageSquare, Upload, TrendingUp } from 'lucide-react';
import { Button } from '../components/ui/button';
import { useNavigate } from 'react-router-dom';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const Dashboard = () => {
  const { token } = useAuth();
  const navigate = useNavigate();
  const [stats, setStats] = useState({
    documents: 0,
    questions: 0,
    recent: []
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadStats();
  }, []);

  const loadStats = async () => {
    try {
      const [docsRes, historyRes] = await Promise.all([
        axios.get(`${API}/documents`, {
          headers: { Authorization: `Bearer ${token}` }
        }),
        axios.get(`${API}/history?limit=5`, {
          headers: { Authorization: `Bearer ${token}` }
        })
      ]);

      setStats({
        documents: docsRes.data.length,
        questions: historyRes.data.length,
        recent: historyRes.data.slice(0, 5)
      });
    } catch (error) {
      console.error('Failed to load stats', error);
    } finally {
      setLoading(false);
    }
  };

  const statCards = [
    { 
      title: 'Documents', 
      value: stats.documents, 
      icon: FileText, 
      description: 'PDFs uploaded',
      color: 'text-blue-600 dark:text-blue-400'
    },
    { 
      title: 'Questions', 
      value: stats.questions, 
      icon: MessageSquare, 
      description: 'Questions answered',
      color: 'text-blue-700 dark:text-blue-300'
    },
    { 
      title: 'Accuracy', 
      value: '94%', 
      icon: TrendingUp, 
      description: 'Average confidence',
      color: 'text-blue-800 dark:text-blue-200'
    },
  ];

  return (
    <div className="space-y-8 animate-in fade-in duration-300">
      {/* Header */}
      <div>
        <h1 className="text-4xl font-bold mb-2">Dashboard</h1>
        <p className="text-muted-foreground">Welcome back! Here's an overview of your knowledge base.</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {statCards.map((stat, index) => {
          const Icon = stat.icon;
          return (
            <Card key={index} className="border-blue-200 dark:border-blue-900 hover:shadow-lg hover:border-blue-300 dark:hover:border-blue-800 transition-all duration-200 bg-white dark:bg-slate-800" data-testid={`stat-card-${stat.title.toLowerCase()}`}>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-slate-600 dark:text-slate-400">
                  {stat.title}
                </CardTitle>
                <Icon className={`w-5 h-5 ${stat.color}`} strokeWidth={1.5} />
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-slate-900 dark:text-white mb-1">{stat.value}</div>
                <p className="text-xs text-slate-500 dark:text-slate-400">{stat.description}</p>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Quick Actions */}
      <Card className="border-blue-200 dark:border-blue-900 bg-white dark:bg-slate-800">
        <CardHeader>
          <CardTitle className="text-slate-900 dark:text-white">Quick Actions</CardTitle>
          <CardDescription className="text-slate-600 dark:text-slate-400">Get started with common tasks</CardDescription>
        </CardHeader>
        <CardContent className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Button 
            onClick={() => navigate('/upload-pdf')} 
            className="h-auto py-6 flex flex-col items-center gap-2 bg-blue-50 dark:bg-blue-900/30 hover:bg-blue-100 dark:hover:bg-blue-900/50 text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-800"
            variant="outline"
            data-testid="upload-pdf-button"
          >
            <Upload className="w-6 h-6" strokeWidth={1.5} />
            <div className="text-center">
              <div className="font-medium">Upload PDF</div>
              <div className="text-xs text-slate-600 dark:text-slate-400 mt-1">Add reference documents</div>
            </div>
          </Button>
          <Button 
            onClick={() => navigate('/ask-question')} 
            className="h-auto py-6 flex flex-col items-center gap-2 bg-blue-50 dark:bg-blue-900/30 hover:bg-blue-100 dark:hover:bg-blue-900/50 text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-800"
            variant="outline"
            data-testid="ask-question-button"
          >
            <MessageSquare className="w-6 h-6" strokeWidth={1.5} />
            <div className="text-center">
              <div className="font-medium">Ask Question</div>
              <div className="text-xs text-slate-600 dark:text-slate-400 mt-1">Query your documents</div>
            </div>
          </Button>
          <Button 
            onClick={() => navigate('/excel-questions')} 
            className="h-auto py-6 flex flex-col items-center gap-2 bg-blue-50 dark:bg-blue-900/30 hover:bg-blue-100 dark:hover:bg-blue-900/50 text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-800"
            variant="outline"
            data-testid="excel-upload-button"
          >
            <FileText className="w-6 h-6" strokeWidth={1.5} />
            <div className="text-center">
              <div className="font-medium">Process Excel</div>
              <div className="text-xs text-slate-600 dark:text-slate-400 mt-1">Batch question processing</div>
            </div>
          </Button>
        </CardContent>
      </Card>

      {/* Recent Activity */}
      <Card className="border-blue-200 dark:border-blue-900 bg-white dark:bg-slate-800">
        <CardHeader>
          <CardTitle className="text-slate-900 dark:text-white">Recent Questions</CardTitle>
          <CardDescription className="text-slate-600 dark:text-slate-400">Your latest queries and answers</CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="text-center py-8 text-slate-600 dark:text-slate-400">Loading...</div>
          ) : stats.recent.length === 0 ? (
            <div className="text-center py-8 text-slate-600 dark:text-slate-400">
              No questions yet. Start by asking a question!
            </div>
          ) : (
            <div className="space-y-4">
              {stats.recent.map((item, index) => (
                <div key={index} className="border-b border-blue-100 dark:border-blue-900 last:border-0 pb-4 last:pb-0" data-testid={`recent-question-${index}`}>
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1">
                      <h4 className="font-medium text-slate-900 dark:text-white mb-1">{item.question}</h4>
                      <p className="text-sm text-slate-600 dark:text-slate-400 line-clamp-2">{item.answer}</p>
                    </div>
                    <div className="text-xs font-mono bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 px-2 py-1 rounded">
                      {item.confidence_score}%
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default Dashboard;
