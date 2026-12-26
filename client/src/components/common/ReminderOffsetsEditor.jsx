import React, { useState } from 'react';
import { Edit3, Plus, X } from 'lucide-react';

const MAX_MILESTONES = 5;
const MIN_HOURS = 1;
const MAX_HOURS = 720;

const QUICK_PRESETS = [
  { hours: 168, label: '7 ngày' },
  { hours: 120, label: '5 ngày' },
  { hours: 72, label: '3 ngày' },
  { hours: 48, label: '2 ngày' },
  { hours: 24, label: '1 ngày' },
  { hours: 12, label: '12 giờ' },
  { hours: 6, label: '6 giờ' },
  { hours: 3, label: '3 giờ' },
  { hours: 1, label: '1 giờ' }
];

function formatMilestoneChip(hours) {
  const h = Number(hours);
  if (h >= 24 && h % 24 === 0) {
    return `${h / 24} ngày (${h} giờ) trước hạn`;
  }
  return `${h} giờ trước hạn`;
}

export default function ReminderOffsetsEditor({
  enabled,
  onToggleEnabled,
  offsets = [],
  onChangeOffsets,
  onValidationError
}) {
  const [inputValue, setInputValue] = useState('');
  const [unit, setUnit] = useState('hours'); // 'hours' | 'days'
  const [editingHours, setEditingHours] = useState(null);

  const sortedOffsets = [...offsets]
    .map(Number)
    .filter((n) => Number.isInteger(n) && n >= MIN_HOURS && n <= MAX_HOURS)
    .sort((a, b) => b - a);

  const reportError = (msg) => {
    if (typeof onValidationError === 'function') {
      onValidationError(msg);
    }
  };

  const resetInput = () => {
    setInputValue('');
    setUnit('hours');
    setEditingHours(null);
  };

  const handleApplyInput = () => {
    const trimmed = String(inputValue).trim();
    if (!trimmed) {
      reportError('Vui lòng nhập số giờ hoặc số ngày trước hạn.');
      return;
    }

    const num = Number(trimmed);
    if (!Number.isInteger(num) || num < 1) {
      reportError('Giá trị mốc nhắc hạn phải là số nguyên dương.');
      return;
    }

    const computedHours = unit === 'days' ? num * 24 : num;
    if (computedHours < MIN_HOURS || computedHours > MAX_HOURS) {
      reportError('Mỗi mốc nhắc hạn phải từ 1 đến 720 giờ (tối đa 30 ngày).');
      return;
    }

    const baseList = editingHours !== null
      ? sortedOffsets.filter((h) => h !== editingHours)
      : sortedOffsets;

    if (baseList.includes(computedHours)) {
      reportError(`Mốc nhắc hạn ${computedHours} giờ đã có trong danh sách.`);
      return;
    }

    if (editingHours === null && baseList.length >= MAX_MILESTONES) {
      reportError(`Chỉ được cấu hình tối đa ${MAX_MILESTONES} mốc nhắc hạn.`);
      return;
    }

    const next = [...baseList, computedHours].sort((a, b) => b - a);
    onChangeOffsets(next);
    resetInput();
  };

  const handleStartEdit = (hours) => {
    if (hours >= 24 && hours % 24 === 0) {
      setInputValue(String(hours / 24));
      setUnit('days');
    } else {
      setInputValue(String(hours));
      setUnit('hours');
    }
    setEditingHours(hours);
  };

  const handleRemove = (hours) => {
    const next = sortedOffsets.filter((h) => h !== hours);
    onChangeOffsets(next);
    if (editingHours === hours) {
      resetInput();
    }
  };

  const handleTogglePreset = (hours) => {
    if (sortedOffsets.includes(hours)) {
      handleRemove(hours);
      return;
    }
    if (sortedOffsets.length >= MAX_MILESTONES) {
      reportError(`Chỉ được cấu hình tối đa ${MAX_MILESTONES} mốc nhắc hạn.`);
      return;
    }
    const next = [...sortedOffsets, hours].sort((a, b) => b - a);
    onChangeOffsets(next);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleApplyInput();
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 p-3 bg-slate-50 border border-slate-200 rounded-xl">
        <label className="flex items-center gap-2.5 cursor-pointer">
          <input
            type="checkbox"
            checked={Boolean(enabled)}
            onChange={(e) => onToggleEnabled(e.target.checked)}
            className="w-4 h-4 text-dlu-primary rounded"
          />
          <span className="text-xs font-semibold text-slate-800">
            Tự động nhắc sinh viên chưa làm
          </span>
        </label>
        <span className="text-[11px] font-bold text-slate-600 bg-white border border-slate-200 px-2.5 py-0.5 rounded-full tabular-nums">
          Đang chọn {sortedOffsets.length} / {MAX_MILESTONES} mốc
        </span>
      </div>

      {enabled && (
        <div className="space-y-3 pl-1">
          {/* Danh sách mốc đang áp dụng */}
          <div>
            <div className="text-[11px] font-bold text-slate-500 uppercase mb-1.5">
              Các mốc nhắc đang áp dụng (sắp xếp xa tới gần hạn)
            </div>
            {sortedOffsets.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {sortedOffsets.map((hours) => {
                  const isEditingThis = editingHours === hours;
                  return (
                    <div
                      key={hours}
                      className={`inline-flex items-center gap-1.5 pl-3 pr-1.5 py-1.5 rounded-xl border text-xs font-semibold transition ${
                        isEditingThis
                          ? 'bg-amber-50 border-amber-400 text-amber-900'
                          : 'bg-emerald-50 border-dlu-primary/30 text-dlu-primary'
                      }`}
                    >
                      <span className="tabular-nums">{formatMilestoneChip(hours)}</span>
                      <button
                        type="button"
                        onClick={() => handleStartEdit(hours)}
                        title="Sửa mốc này"
                        className="p-1 rounded-lg hover:bg-black/5 text-slate-600 hover:text-dlu-primary cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRemove(hours)}
                        title="Xóa mốc này"
                        className="p-1 rounded-lg hover:bg-rose-100 text-slate-500 hover:text-rose-700 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="text-xs text-rose-600 font-semibold">
                Chưa có mốc nào. Hãy thêm ít nhất 1 mốc nhắc hạn (1–720 giờ).
              </div>
            )}
          </div>

          {/* Ô thêm / sửa mốc tùy chỉnh */}
          <div className="flex flex-wrap items-center gap-2 p-3 rounded-xl bg-white border border-slate-200">
            <input
              type="number"
              min="1"
              max={unit === 'days' ? 30 : 720}
              step="1"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={unit === 'days' ? 'VD: 5 (1–30 ngày)' : 'VD: 12 (1–720 giờ)'}
              className="w-36 px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-dlu-primary tabular-nums"
            />
            <select
              value={unit}
              onChange={(e) => setUnit(e.target.value)}
              className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-slate-50 text-xs font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-dlu-primary"
            >
              <option value="hours">Giờ trước hạn</option>
              <option value="days">Ngày trước hạn</option>
            </select>
            <button
              type="button"
              onClick={handleApplyInput}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-dlu-primary hover:bg-dlu-hover text-white text-xs font-bold transition cursor-pointer"
            >
              {editingHours !== null ? (
                <span>Cập nhật mốc</span>
              ) : (
                <>
                  <Plus className="w-3.5 h-3.5" />
                  <span>Thêm mốc</span>
                </>
              )}
            </button>
            {editingHours !== null && (
              <button
                type="button"
                onClick={resetInput}
                className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold cursor-pointer"
              >
                Hủy
              </button>
            )}
          </div>

          {/* Gợi ý chọn nhanh */}
          <div className="space-y-1.5">
            <div className="text-[11px] font-semibold text-slate-500">
              Chọn nhanh (tối đa {MAX_MILESTONES} mốc, từ 1 giờ đến 30 ngày):
            </div>
            <div className="flex flex-wrap gap-1.5">
              {QUICK_PRESETS.map((preset) => {
                const active = sortedOffsets.includes(preset.hours);
                return (
                  <button
                    key={preset.hours}
                    type="button"
                    onClick={() => handleTogglePreset(preset.hours)}
                    className={`px-2.5 py-1 rounded-lg border text-[11px] font-semibold cursor-pointer transition ${
                      active
                        ? 'bg-dlu-primary text-white border-dlu-primary'
                        : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
