import React from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';
import { Button } from './ui/button';
import { Moon, Sun, LogOut, User } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';

const Header = () => {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/');
    toast.success('Logged out successfully');
  };

  return (
    <header className="h-16 border-b border-slate-200 dark:border-slate-700 bg-white/90 dark:bg-slate-800/90 backdrop-blur-md sticky top-0 z-10" data-testid="header">
      <div className="h-full px-8 flex items-center justify-between">
        <div className="flex-1"></div>
        
        <div className="flex items-center gap-4">
          {/* Theme Toggle */}
          <Button
            variant="ghost"
            size="icon"
            onClick={toggleTheme}
            data-testid="theme-toggle"
            className="rounded-full hover:bg-blue-50 dark:hover:bg-slate-700"
          >
            {theme === 'light' ? (
              <Moon className="w-5 h-5" strokeWidth={1.5} />
            ) : (
              <Sun className="w-5 h-5" strokeWidth={1.5} />
            )}
          </Button>

          {/* User Info */}
          <div className="flex items-center gap-2 px-3 py-2 rounded-md bg-slate-100 dark:bg-slate-700">
            <User className="w-4 h-4 text-slate-600 dark:text-slate-400" strokeWidth={1.5} />
            <span className="text-sm font-medium">{user?.email}</span>
          </div>

          {/* Logout */}
          <Button
            variant="ghost"
            size="icon"
            onClick={handleLogout}
            data-testid="logout-button"
            className="rounded-full hover:bg-blue-50 dark:hover:bg-slate-700"
          >
            <LogOut className="w-5 h-5" strokeWidth={1.5} />
          </Button>
        </div>
      </div>
    </header>
  );
};

export default Header;
