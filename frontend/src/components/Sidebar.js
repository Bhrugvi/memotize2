import React from 'react';
import { NavLink } from 'react-router-dom';
import { FileText, LayoutDashboard, MessageSquare, Upload, History, FileSpreadsheet } from 'lucide-react';
import { cn } from '../lib/utils';

const Sidebar = () => {
  const navItems = [
    { path: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { path: '/upload-pdf', label: 'Upload PDF', icon: Upload },
    { path: '/ask-question', label: 'Ask Question', icon: MessageSquare },
    { path: '/excel-questions', label: 'Excel Questions', icon: FileSpreadsheet },
    { path: '/history', label: 'History', icon: History },
  ];

  return (
    <aside className="w-64 bg-card border-r border-border flex flex-col" data-testid="sidebar">
      {/* Logo */}
      <div className="p-6 border-b border-border">
        <div className="flex items-center gap-3">
          <FileText className="w-8 h-8 text-primary" strokeWidth={1.5} />
          <span className="text-2xl font-bold">Memotize</span>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 p-4 space-y-1">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) =>
                cn(
                  'flex items-center gap-3 px-4 py-3 rounded-md transition-colors duration-200',
                  isActive
                    ? 'bg-primary text-primary-foreground'
                    : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                )
              }
              data-testid={`nav-${item.label.toLowerCase().replace(' ', '-')}`}
            >
              <Icon className="w-5 h-5" strokeWidth={1.5} />
              <span className="font-medium">{item.label}</span>
            </NavLink>
          );
        })}
      </nav>
    </aside>
  );
};

export default Sidebar;
