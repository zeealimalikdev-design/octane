import React, { useState } from 'react';
import {
  LayoutDashboard,
  Car,
  Fuel,
  Wrench,
  Receipt,
  BarChart3,
  ArrowUpDown,
  Settings,
  Plus,
  Menu,
  X,
  Sun,
  Moon,
} from 'lucide-react';
import { OctaneLogo } from './OctaneLogo';

export type NavTab =
  | 'dashboard'
  | 'car'
  | 'fuel'
  | 'maintenance'
  | 'expenses'
  | 'reports'
  | 'import_export'
  | 'settings';

interface NavbarProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  onOpenQuickAdd: () => void;
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
  vehicleName?: string;
  currentOdometer?: number;
}

export const Navbar: React.FC<NavbarProps> = ({
  activeTab,
  onSelectTab,
  onOpenQuickAdd,
  theme,
  onToggleTheme,
  vehicleName,
  currentOdometer,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navItems = [
    { id: 'dashboard' as NavTab, label: 'Dashboard', icon: LayoutDashboard },
    { id: 'car' as NavTab, label: 'My Car', icon: Car },
    { id: 'fuel' as NavTab, label: 'Fuel Log', icon: Fuel },
    { id: 'maintenance' as NavTab, label: 'Maintenance', icon: Wrench },
    { id: 'expenses' as NavTab, label: 'Expenses', icon: Receipt },
    { id: 'reports' as NavTab, label: 'Reports', icon: BarChart3 },
    { id: 'import_export' as NavTab, label: 'Import & Export', icon: ArrowUpDown },
    { id: 'settings' as NavTab, label: 'Settings', icon: Settings },
  ];

  return (
    <header className="sticky top-0 z-40 bg-[var(--bg-surface)]/95 backdrop-blur-md border-b border-[var(--border-subtle)] select-none transition-colors">
      <div className="max-w-7xl mx-auto px-3 sm:px-6">
        <div className="flex items-center justify-between h-16 md:h-18">
          {/* Brand Logo & Vehicle Tag */}
          <div className="flex items-center gap-3">
            <button
              onClick={() => onSelectTab('dashboard')}
              className="flex items-center gap-3 text-left group touch-target"
            >
              <OctaneLogo size={42} animated={true} />
              <div className="hidden sm:block">
                <div className="text-lg font-black tracking-wider text-[var(--text-primary)] flex items-center gap-1.5 font-mono leading-none">
                  <span>OCTANE</span>
                  <span className="text-[10px] px-2 py-0.5 rounded-md bg-[var(--brand-badge-bg)] text-[var(--brand-primary)] font-sans font-extrabold border border-[var(--brand-badge-border)] tracking-wider">
                    SMART WALLET
                  </span>
                </div>
                <div className="text-[11px] text-[var(--text-secondary)] font-medium truncate max-w-[150px] lg:max-w-[200px] mt-1">
                  {vehicleName || 'No Vehicle Configured'}
                  {currentOdometer ? ` • ${currentOdometer.toLocaleString()} km` : ''}
                </div>
              </div>
            </button>
          </div>

          {/* Desktop & Infotainment Wide Navigation */}
          <nav className="hidden xl:flex items-center gap-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => onSelectTab(item.id)}
                  className={`px-3 py-2 rounded-xl text-xs lg:text-sm font-bold flex items-center gap-2 touch-target transition-all ${
                    isActive
                      ? 'bg-[var(--brand-badge-bg)] text-[var(--brand-primary)] border border-[var(--brand-badge-border)] shadow-sm'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-subsurface)]'
                  }`}
                >
                  <Icon className={`w-4 h-4 ${isActive ? 'text-[var(--brand-primary)]' : 'text-[var(--text-secondary)]'}`} />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Right Action Bar */}
          <div className="flex items-center gap-2 sm:gap-3">
            {/* Offline Local Status Pill */}
            <div className="hidden md:flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[var(--bg-subsurface)] border border-[var(--border-subtle)] text-[11px] font-semibold text-emerald-500">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <span>Offline Local DB</span>
            </div>

            {/* Day / Night Cockpit Lighting Toggle */}
            <button
              onClick={onToggleTheme}
              className="p-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subsurface)] hover:bg-[var(--bg-elevated)] text-[var(--text-primary)] touch-target flex items-center justify-center transition-all shadow-sm"
              title={theme === 'dark' ? 'Switch to Day Mode (Sunlight High-Contrast)' : 'Switch to Night Mode (Cockpit Dark)'}
              aria-label="Toggle Day / Night Mode"
            >
              {theme === 'dark' ? (
                <Sun className="w-5 h-5 text-amber-400 stroke-[2.5]" />
              ) : (
                <Moon className="w-5 h-5 text-sky-600 stroke-[2.5]" />
              )}
            </button>

            {/* Persistent "+ Add Record" Action Button */}
            <button
              onClick={onOpenQuickAdd}
              className="btn-brand-primary px-4 sm:px-5 py-2.5 rounded-xl text-sm flex items-center gap-2 touch-target active:scale-95 transition-all"
            >
              <Plus className="w-5 h-5 stroke-[2.5]" />
              <span className="hidden xs:inline sm:inline">+ Add Record</span>
            </button>

            {/* Mobile / Tablet Menu Toggle */}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="xl:hidden p-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subsurface)] text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] touch-target flex items-center justify-center"
              aria-label="Navigation Menu"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>
      </div>

      {/* Responsive Horizontal Bar for Infotainment screens & Tablets (Large Touch targets) */}
      <div className="hidden md:flex xl:hidden overflow-x-auto px-4 py-2 bg-[var(--bg-primary)] border-t border-[var(--border-subtle)] gap-1.5 no-scrollbar">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => onSelectTab(item.id)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap flex items-center gap-2 touch-target shrink-0 transition-all ${
                isActive
                  ? 'bg-[var(--brand-badge-bg)] text-[var(--brand-primary)] border border-[var(--brand-badge-border)] shadow-sm'
                  : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-[var(--border-subtle)]'
              }`}
            >
              <Icon className={`w-4 h-4 ${isActive ? 'text-[var(--brand-primary)]' : 'text-[var(--text-secondary)]'}`} />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="xl:hidden bg-[var(--bg-surface)] border-b border-[var(--border-subtle)] px-4 py-3 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  onSelectTab(item.id);
                  setMobileMenuOpen(false);
                }}
                className={`w-full px-4 py-3 rounded-xl text-sm font-bold flex items-center gap-3 touch-target text-left transition-all ${
                  isActive
                    ? 'bg-[var(--brand-badge-bg)] text-[var(--brand-primary)] border border-[var(--brand-badge-border)]'
                    : 'text-[var(--text-secondary)] hover:bg-[var(--bg-subsurface)] hover:text-[var(--text-primary)]'
                }`}
              >
                <Icon className={`w-5 h-5 ${isActive ? 'text-[var(--brand-primary)]' : 'text-[var(--text-secondary)]'}`} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      )}
    </header>
  );
};
