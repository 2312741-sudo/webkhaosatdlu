import React, { useState, useEffect } from 'react';
import Modal from './Modal';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import { User, Save, Info } from 'lucide-react';

const ENROLLMENT_LABELS = {
  STUDYING: 'Đang học',
  DEFERRED: 'Bảo lưu',
  DROPPED: 'Thôi học'
};

export default function ProfileModal({ isOpen, onClose }) {
  const { user, updateProfile } = useAuth();
  const { success, error: toastError } = useToast();

  const [fullName, setFullName] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (user) {
      setFullName(user.fullName || '');
    }
  }, [user, isOpen]);

  if (!user) return null;

  const isStudent = user.role === 'STUDENT';
  const contactEmail = import.meta.env.VITE_ADMIN_CONTACT_EMAIL || 'khaosat@dlu.edu.vn';

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isStudent) return;
    if (!fullName.trim()) {
      toastError('Vui lòng nhập đầy đủ Họ và Tên của bạn.');
      return;
    }

    setLoading(true);
    try {
      await updateProfile({ fullName: fullName.trim() });
      success('Đã lưu thông tin tài khoản.');
      onClose();
    } catch (err) {
      toastError(err.response?.data?.message || 'Không thể cập nhật hồ sơ.');
    } finally {
      setLoading(false);
    }
  };

  if (isStudent) {
    const statusLabel = ENROLLMENT_LABELS[user.enrollmentStatus] || 'Đang học';
    return (
      <Modal isOpen={isOpen} onClose={onClose} title="Hồ sơ sinh viên" maxWidth="max-w-md">
        <div className="space-y-4 text-xs">
          <div className="grid grid-cols-2 gap-3">
            <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl">
              <div className="text-[11px] font-bold text-slate-500 mb-0.5">MSSV</div>
              <div className="text-sm font-bold text-slate-900">{user.studentCode || '—'}</div>
            </div>
            <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl">
              <div className="text-[11px] font-bold text-slate-500 mb-0.5">Trạng thái</div>
              <div className="text-sm font-bold text-dlu-primary">{statusLabel}</div>
            </div>
          </div>

          <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl">
            <div className="text-[11px] font-bold text-slate-500 mb-0.5">Họ và tên</div>
            <div className="text-sm font-bold text-slate-900">{user.fullName || '—'}</div>
          </div>

          <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl">
            <div className="text-[11px] font-bold text-slate-500 mb-0.5">Email</div>
            <div className="text-sm font-medium text-slate-800">{user.email}</div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl">
              <div className="text-[11px] font-bold text-slate-500 mb-0.5">Lớp</div>
              <div className="text-sm font-bold text-slate-900">{user.className || '—'}</div>
            </div>
            <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl">
              <div className="text-[11px] font-bold text-slate-500 mb-0.5">Khóa</div>
              <div className="text-sm font-bold text-slate-900">{user.academicYear || '—'}</div>
            </div>
          </div>

          <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl">
            <div className="text-[11px] font-bold text-slate-500 mb-0.5">Khoa</div>
            <div className="text-sm font-medium text-slate-800">{user.facultyName || 'Khoa Công nghệ Thông tin'}</div>
          </div>

          <div className="p-3 bg-dlu-bg border border-slate-200 rounded-xl flex items-start gap-2 text-slate-700">
            <Info className="w-4 h-4 text-dlu-primary flex-shrink-0 mt-0.5" />
            <span>
              Thông tin sai? Liên hệ{' '}
              <a href={`mailto:${contactEmail}`} className="font-bold text-dlu-primary underline">
                {contactEmail}
              </a>
            </span>
          </div>

          <div className="pt-2 border-t border-slate-100 flex justify-end">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 text-xs font-bold hover:bg-slate-50 transition cursor-pointer"
            >
              Đóng
            </button>
          </div>
        </div>
      </Modal>
    );
  }

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Thông tin tài khoản" maxWidth="max-w-md">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-[11px] font-bold text-slate-500 mb-1">
            Email DLU
          </label>
          <input
            type="text"
            disabled
            value={user.email}
            className="w-full px-3 py-2 bg-slate-100 border border-slate-200 rounded-xl text-xs text-slate-600 cursor-not-allowed"
          />
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1">
            Họ và tên <span className="text-rose-500">*</span>
          </label>
          <div className="relative">
            <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="VD: Nguyễn Văn Hải"
              className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm font-bold text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-dlu-primary transition"
            />
          </div>
        </div>

        <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 rounded-xl border border-slate-300 text-slate-700 text-xs font-bold hover:bg-slate-50 transition cursor-pointer"
          >
            Đóng
          </button>
          <button
            type="submit"
            disabled={loading}
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-dlu-primary hover:bg-dlu-hover text-white text-xs font-bold shadow-md transition disabled:opacity-50 cursor-pointer"
          >
            {loading ? (
              <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
            ) : (
              <>
                <Save className="w-4 h-4 text-dlu-accent" />
                <span className="text-white font-bold">Lưu thay đổi</span>
              </>
            )}
          </button>
        </div>
      </form>
    </Modal>
  );
}
