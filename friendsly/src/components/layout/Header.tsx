import React, { useState } from 'react';
import { Search, Menu, X, Bell } from 'lucide-react';
import { Button, Input, Avatar } from '../ui';
import { cn } from '@/lib/utils';

interface HeaderProps {
  user?: any;
  onSignOut?: () => void;
  onSearch?: (query: string) => void;
  searchQuery?: string;
  showSearch?: boolean;
}

export function Header({ 
  user, 
  onSignOut, 
  onSearch, 
  searchQuery = '', 
  showSearch = true 
}: HeaderProps) {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [searchValue, setSearchValue] = useState(searchQuery);

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setSearchValue(value);
    onSearch?.(value);
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSearch?.(searchValue);
  };

  return (
    <header className="glass-card-light border-b border-white/10 sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <div className="flex items-center">
            <div className="flex-shrink-0 flex items-center">
              <div className="w-10 h-10 glass-card rounded-2xl flex items-center justify-center shadow-md shadow-purple-500/50">
                <span className="text-gradient font-bold text-lg">F</span>
              </div>
              <span className="ml-2 text-xl font-bold text-gradient-purple">Friendsly</span>
            </div>
          </div>

          {/* Search Bar - Desktop */}
          {showSearch && (
            <div className="hidden md:block flex-1 max-w-lg mx-8">
              <form onSubmit={handleSearchSubmit} className="relative">
                <Input
                  type="text"
                  placeholder="Search creators..."
                  value={searchValue}
                  onChange={handleSearchChange}
                  icon={<Search className="w-4 h-4" />}
                  className="w-full"
                />
              </form>
            </div>
          )}

          {/* Desktop Navigation */}
          <div className="hidden md:flex items-center space-x-4">
            {user ? (
              <>
                {/* Notifications */}
                <Button className="glass-button text-gray-800 relative border-purple-400/30" size="sm">
                  <Bell className="w-5 h-5" />
                  <span className="absolute -top-1 -right-1 w-2 h-2 bg-red-500 rounded-full animate-pulse shadow-lg shadow-red-500/50"></span>
                </Button>

                {/* User Menu */}
                <div className="relative flex items-center space-x-3">
                  <div className="text-right hidden sm:block">
                    <p className="text-sm font-medium text-gray-900">
                      {user.user_metadata?.name || user.email?.split('@')[0]}
                    </p>
                    <p className="text-xs text-purple-600 capitalize font-medium">
                      {user.user_metadata?.role || 'user'}
                    </p>
                  </div>
                  <Avatar
                    name={user.user_metadata?.name || user.email?.split('@')[0] || 'User'}
                    src={user.user_metadata?.avatar_url}
                    verified={true}
                    size="md"
                  />
                </div>

                <Button className="glass-button text-gray-800 border-purple-400/30 hover:border-purple-500/50 font-medium" size="sm" onClick={onSignOut}>
                  Sign Out
                </Button>
              </>
            ) : (
              <div className="flex items-center space-x-2">
                <Button className="glass-button text-gray-800 font-medium" size="sm">
                  Sign In
                </Button>
                <Button className="bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 border-0 shadow-lg shadow-purple-500/50" size="sm">
                  Sign Up
                </Button>
              </div>
            )}
          </div>

          {/* Mobile menu button */}
          <div className="md:hidden">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            >
              {isMobileMenuOpen ? (
                <X className="w-5 h-5" />
              ) : (
                <Menu className="w-5 h-5" />
              )}
            </Button>
          </div>
        </div>

        {/* Mobile Search */}
        {showSearch && (
          <div className="md:hidden pb-4">
            <form onSubmit={handleSearchSubmit}>
              <Input
                type="text"
                placeholder="Search creators..."
                value={searchValue}
                onChange={handleSearchChange}
                icon={<Search className="w-4 h-4" />}
              />
            </form>
          </div>
        )}
      </div>

      {/* Mobile Menu */}
      {isMobileMenuOpen && (
        <div className="md:hidden border-t border-white/10 glass-card-light">
          <div className="px-4 py-6 space-y-4">
            {user ? (
              <>
                <div className="flex items-center space-x-3 pb-4 border-b border-purple-200/50">
                  <Avatar
                    name={user.user_metadata?.name || user.email?.split('@')[0] || 'User'}
                    src={user.user_metadata?.avatar_url}
                    verified={true}
                    size="lg"
                  />
                  <div>
                    <p className="text-base font-medium text-gray-900">
                      {user.user_metadata?.name || user.email?.split('@')[0]}
                    </p>
                    <p className="text-sm text-purple-600 capitalize font-medium">
                      {user.user_metadata?.role || 'user'}
                    </p>
                  </div>
                </div>
                
                <div className="space-y-2">
                  <Button className="w-full justify-start glass-button text-gray-800 border-purple-400/30">
                    <Bell className="w-4 h-4 mr-2" />
                    Notifications
                  </Button>
                  <Button onClick={onSignOut} className="w-full justify-start glass-button text-gray-800 border-purple-400/30">
                    Sign Out
                  </Button>
                </div>
              </>
            ) : (
              <div className="space-y-2">
                <Button className="w-full glass-button text-gray-800 font-medium">
                  Sign In
                </Button>
                <Button className="w-full bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 border-0 shadow-lg shadow-purple-500/50">
                  Sign Up
                </Button>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
