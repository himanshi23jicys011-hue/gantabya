import React, { useState, useEffect, useRef } from 'react';
import { FaCalendarAlt, FaChevronLeft, FaChevronRight } from 'react-icons/fa';
import { formatADDate } from '../utils/nepaliDateConverter';

interface DualDatePickerProps {
  value: string; // ISO date string (YYYY-MM-DD)
  onChange: (isoDate: string) => void;
  label?: string;
  minDate?: string;
  maxDate?: string;
  className?: string;
  disabled?: boolean;
  placeholder?: string;
}

const DualDatePicker: React.FC<DualDatePickerProps> = ({
  value,
  onChange,
  label,
  minDate: _minDate,
  maxDate: _maxDate,
  className = '',
  disabled = false,
  placeholder = 'Select date',
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [viewDate, setViewDate] = useState<Date>(new Date());
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (value) {
      const [year, month, day] = value.split('-').map(Number);
      setViewDate(new Date(year, month - 1, day));
    }
  }, [value]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const getDisplayValue = (): string => {
    if (!value) return '';
    const [year, month, day] = value.split('-').map(Number);
    const adDate = new Date(year, month - 1, day);
    return adDate.toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  };

  const goToPrevMonth = () => {
    setViewDate(new Date(viewDate.getFullYear(), viewDate.getMonth() - 1, 1));
  };

  const goToNextMonth = () => {
    setViewDate(new Date(viewDate.getFullYear(), viewDate.getMonth() + 1, 1));
  };

  const selectADDate = (day: number) => {
    const year = viewDate.getFullYear();
    const month = viewDate.getMonth() + 1;
    const isoDate = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    onChange(isoDate);
    setIsOpen(false);
  };

  const generateCalendarDays = () => {
    const year = viewDate.getFullYear();
    const month = viewDate.getMonth();
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    const days: (number | null)[] = [];
    for (let i = 0; i < firstDay; i++) days.push(null);
    for (let d = 1; d <= daysInMonth; d++) days.push(d);
    return days;
  };

  const isSelected = (day: number): boolean => {
    if (!value) return false;
    const [y, m, d] = value.split('-').map(Number);
    return viewDate.getFullYear() === y && viewDate.getMonth() === m - 1 && day === d;
  };

  const isToday = (day: number): boolean => {
    const today = new Date();
    return (
      viewDate.getFullYear() === today.getFullYear() &&
      viewDate.getMonth() === today.getMonth() &&
      day === today.getDate()
    );
  };

  const months = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];
  const years: number[] = [];
  for (let y = 2020; y <= 2035; y++) years.push(y);

  const days = generateCalendarDays();

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      {label && (
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
          {label}
        </label>
      )}

      <div
        className={`flex items-center border rounded-lg px-3 py-2 cursor-pointer transition ${
          disabled
            ? 'bg-gray-100 cursor-not-allowed'
            : 'bg-white hover:border-yellow-500 focus-within:ring-2 focus-within:ring-yellow-500 dark:bg-gray-700 dark:border-gray-600'
        }`}
        onClick={() => !disabled && setIsOpen(!isOpen)}
      >
        <FaCalendarAlt className="text-gray-400 mr-2" />
        <span className={`flex-1 ${!value ? 'text-gray-400' : 'text-gray-800 dark:text-white'}`}>
          {value ? getDisplayValue() : placeholder}
        </span>
      </div>

      {value && (
        <div className="mt-1 text-xs text-gray-500 dark:text-gray-400">
          {(() => {
            const [y, m, d] = value.split('-').map(Number);
            return <span>{formatADDate(new Date(y, m - 1, d))}</span>;
          })()}
        </div>
      )}

      {isOpen && (
        <div className="absolute z-50 mt-1 bg-white dark:bg-gray-800 border dark:border-gray-700 rounded-lg shadow-xl p-4 w-80">
          <div className="flex items-center justify-between mb-2">
            <button
              type="button"
              onClick={goToPrevMonth}
              className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-full transition"
            >
              <FaChevronLeft className="text-gray-600 dark:text-gray-400" />
            </button>
            <span className="font-medium text-gray-800 dark:text-gray-200">
              {viewDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
            </span>
            <button
              type="button"
              onClick={goToNextMonth}
              className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-full transition"
            >
              <FaChevronRight className="text-gray-600 dark:text-gray-400" />
            </button>
          </div>

          <div className="flex items-center justify-between mb-3">
            <select
              value={viewDate.getMonth()}
              onChange={(e) => setViewDate(new Date(viewDate.getFullYear(), parseInt(e.target.value), 1))}
              className="px-2 py-1 text-sm border rounded bg-white dark:bg-gray-700 dark:border-gray-600"
            >
              {months.map((m, i) => (
                <option key={m} value={i}>{m}</option>
              ))}
            </select>
            <select
              value={viewDate.getFullYear()}
              onChange={(e) => setViewDate(new Date(parseInt(e.target.value), viewDate.getMonth(), 1))}
              className="px-2 py-1 text-sm border rounded bg-white dark:bg-gray-700 dark:border-gray-600"
            >
              {years.map((y) => (
                <option key={y} value={y}>{y}</option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-7 gap-1 mb-2">
            {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map((day) => (
              <div key={day} className="text-center text-xs font-medium text-gray-500 dark:text-gray-400 py-1">
                {day}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1">
            {days.map((day, idx) => (
              <div key={idx} className="aspect-square">
                {day !== null && (
                  <button
                    type="button"
                    onClick={() => selectADDate(day)}
                    className={`w-full h-full flex items-center justify-center rounded-full text-sm transition ${
                      isSelected(day)
                        ? 'bg-yellow-500 text-white font-bold'
                        : isToday(day)
                        ? 'bg-yellow-100 text-yellow-800 font-medium'
                        : 'hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300'
                    }`}
                  >
                    {day}
                  </button>
                )}
              </div>
            ))}
          </div>

          <div className="mt-3 pt-3 border-t dark:border-gray-700">
            <button
              type="button"
              onClick={() => {
                const today = new Date();
                const y = today.getFullYear();
                const m = today.getMonth() + 1;
                const d = today.getDate();
                onChange(`${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`);
                setIsOpen(false);
              }}
              className="w-full py-2 text-sm text-yellow-600 hover:bg-yellow-50 dark:hover:bg-gray-700 rounded-lg transition"
            >
              Today
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default DualDatePicker;
