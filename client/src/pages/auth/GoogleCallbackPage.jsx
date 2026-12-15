import React, { useEffect, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useToast } from '../../contexts/ToastContext';
import DLULogo from '../../assets/DLULogo';
import api from '../../services/api';
import { AlertCircle, CheckCircle2, Mail } from 'lucide-react';

// Giải mã an toàn JWT payload tương thích mọi trình duyệt
function parseJwtPayload(token) {
  if (!token || typeof token !== 'string') return null;
  try {
    const parts = token.split('.');
    if (parts.length < 2) return null;
    let b64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    while (b64.length % 4 !== 0) {
      b64 += '=';
    }
    const binary = atob(b64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    const jsonStr = new TextDecoder('utf-8').decode(bytes);
    return JSON.parse(jsonStr);
  } catch (e) {
    console.warn('Lỗi giải mã JWT client-side:', e);
    return null;
  }
}

export default function GoogleCallbackPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { success, error: toastError } = useToast();
  const [errorMessage, setErrorMessage] = useState('');
  const [rejectedInfo, setRejectedInfo] = useState(null);
  const [loading, setLoading] = useState(true);
  const [retryCount, setRetryCount] = useState(0);

  const handleUseAnotherAccount = () => {
    localStorage.removeItem('dlu_survey_token');
    localStorage.removeItem('dlu_survey_user');
    navigate('/login');
  };

  const handleGoogleResponse = async () => {
    setLoading(true);
    setErrorMessage('');
    setRejectedInfo(null);
    try {
      const rawHash = location.hash.startsWith('#') ? location.hash.substring(1) : location.hash;
      const rawSearch = location.search.startsWith('?') ? location.search.substring(1) : location.search;
      const hashParams = new URLSearchParams(rawHash);
      const searchParams = new URLSearchParams(rawSearch);

      const idToken = hashParams.get('id_token') || searchParams.get('id_token');
      const accessToken = hashParams.get('access_token') || searchParams.get('access_token');
      const code = hashParams.get('code') || searchParams.get('code');
      const error = hashParams.get('error') || searchParams.get('error') || hashParams.get('error_description');

      if (error) {
        throw new Error(`Google trả về lỗi xác thực: ${error}`);
      }

      let userEmail = '';
      let userFullName = '';
      const credential = idToken || accessToken;

      if (idToken) {
        const payload = parseJwtPayload(idToken);
        if (payload) {
          userEmail = payload.email || '';
          userFullName = payload.name || `${payload.family_name || ''} ${payload.given_name || ''}`.trim();
        }
      }

      if (!userEmail && accessToken) {
        const userinfoEndpoints = [
          'https://openidconnect.googleapis.com/v1/userinfo',
          'https://www.googleapis.com/oauth2/v3/userinfo'
        ];
        for (const endpoint of userinfoEndpoints) {
          try {
            const userInfoRes = await fetch(endpoint, {
              headers: { Authorization: `Bearer ${accessToken}` }
            });
            if (userInfoRes.ok) {
              const info = await userInfoRes.json();
              if (info.email) {
                userEmail = info.email;
                userFullName = info.name || `${info.family_name || ''} ${info.given_name || ''}`.trim() || userFullName;
                break;
              }
            }
          } catch (e) {
            console.warn(`Không thể lấy userinfo từ ${endpoint}:`, e);
          }
        }
      }

      if (userEmail && !userEmail.toLowerCase().endsWith('@dlu.edu.vn')) {
        setErrorMessage(`Email ${userEmail} không thuộc tên miền @dlu.edu.vn của Trường Đại học Đà Lạt.`);
        setLoading(false);
        return;
      }

      if (credential || accessToken || userEmail || code) {
        const res = await api.post('/auth/google-dlu', {
          idToken: idToken || credential,
          credential: credential,
          accessToken: accessToken || null,
          email: userEmail,
          fullName: userFullName,
          code
        });

        if (res.data.success) {
          const { token, user: userData } = res.data.data;
          localStorage.setItem('dlu_survey_token', token);
          localStorage.setItem('dlu_survey_user', JSON.stringify(userData));
          success(`Đã đăng nhập. Chào ${userData.fullName}.`);
          window.location.href = userData.role === 'STUDENT' ? '/student/surveys' : '/staff/surveys';
          return;
        }
      }

      throw new Error('Không nhận được thông tin xác thực hợp lệ từ Google.');
    } catch (err) {
      console.error('Lỗi xác thực Google:', err);
      const resData = err.response?.data;
      if (resData?.code === 'NOT_IN_ROSTER' || resData?.code === 'STUDENT_DROPPED') {
        const fallbackContact = import.meta.env.VITE_ADMIN_CONTACT_EMAIL || 'khaosat@dlu.edu.vn';
        setRejectedInfo({
          code: resData.code,
          message: resData.message,
          contactEmail: resData.contactEmail || fallbackContact
        });
        setLoading(false);
        return;
      }

      let msg = resData?.message || err.message || 'Đăng nhập Google thất bại.';
      if (err.isVercelRewriteError) {
        msg = err.message;
      } else if (err.message === 'Network Error' || !err.response) {
        msg = 'Không thể kết nối đến Backend Server (Network Error). Nếu Backend trên Render đang ở chế độ ngủ (free tier cold start), máy chủ cần khoảng 30-50 giây để khởi động lại. Bạn có thể bấm "Thử kết nối lại" bên dưới.';
      }
      setErrorMessage(msg);
      toastError(msg);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    handleGoogleResponse();
  }, [location, retryCount]);

  const mailtoSubject = encodeURIComponent('Xin thêm vào danh sách khảo sát');
  const mailtoBody = encodeURIComponent(
    'Kính gửi Quản trị viên,\n\nEm xin đề nghị bổ sung thông tin vào danh sách sinh viên khảo sát:\n- Họ và tên:\n- MSSV:\n- Lớp:\n- Email DLU:\n\nEm xin cảm ơn.'
  );

  return (
    <div className="min-h-[calc(100vh-140px)] flex items-center justify-center py-12 px-4 bg-dlu-bg">
      <div className="max-w-md w-full bg-white p-8 rounded-3xl shadow-xl border border-slate-200 text-center">
        <div className="flex justify-center mb-4">
          <DLULogo className="w-16 h-16" />
        </div>

        {loading ? (
          <div>
            <div className="w-10 h-10 border-4 border-dlu-primary border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
            <h3 className="text-base font-bold text-slate-800">Đang đồng bộ tài khoản Google DLU...</h3>
            <p className="text-xs text-slate-500 mt-1">
              Hệ thống đang kết nối máy chủ và xác minh thông tin sinh viên Trường Đại học Đà Lạt.
            </p>
          </div>
        ) : rejectedInfo ? (
          <div className="space-y-4 text-left">
            <div className="text-center">
              <div className="w-12 h-12 bg-amber-50 text-amber-700 rounded-full flex items-center justify-center mx-auto mb-3">
                <AlertCircle className="w-6 h-6" />
              </div>
              <h3 className="text-base font-bold text-slate-900">Chưa thể đăng nhập</h3>
            </div>

            <div className="text-xs text-slate-700 leading-relaxed bg-amber-50 p-3.5 rounded-xl border border-amber-200 space-y-2">
              <p className="font-semibold text-slate-900">{rejectedInfo.message}</p>
              <p>
                Nếu bạn là sinh viên Khoa CNTT, hãy gửi email cho quản trị viên tại{' '}
                <a
                  href={`mailto:${rejectedInfo.contactEmail}?subject=${mailtoSubject}&body=${mailtoBody}`}
                  className="inline-flex items-center gap-1 font-bold text-dlu-primary underline hover:text-dlu-dark"
                >
                  <Mail className="w-3.5 h-3.5" />
                  <span>{rejectedInfo.contactEmail}</span>
                </a>{' '}
                kèm MSSV và lớp để được thêm vào danh sách.
              </p>
            </div>

            <div className="pt-1">
              <button
                type="button"
                onClick={handleUseAnotherAccount}
                className="w-full py-2.5 px-4 rounded-xl bg-dlu-primary text-white text-xs font-bold hover:bg-dlu-hover transition shadow cursor-pointer"
              >
                Đăng nhập bằng tài khoản khác
              </button>
            </div>
          </div>
        ) : errorMessage ? (
          <div className="space-y-4">
            <div className="w-12 h-12 bg-rose-50 text-rose-600 rounded-full flex items-center justify-center mx-auto">
              <AlertCircle className="w-6 h-6" />
            </div>
            <h3 className="text-base font-bold text-rose-700">Chưa thể đăng nhập</h3>
            <p className="text-xs text-slate-600 leading-relaxed font-medium bg-rose-50 p-3 rounded-xl border border-rose-200 text-left">
              {errorMessage}
            </p>
            <div className="space-y-2 pt-2">
              <button
                onClick={() => setRetryCount(c => c + 1)}
                className="w-full py-2.5 px-4 rounded-xl bg-dlu-primary text-white text-xs font-bold hover:bg-dlu-hover transition shadow cursor-pointer active:scale-95"
              >
                Thử kết nối lại
              </button>
              <button
                onClick={() => navigate('/login')}
                className="w-full py-2.5 px-4 rounded-xl border border-slate-300 text-slate-700 text-xs font-bold hover:bg-slate-50 transition cursor-pointer"
              >
                Quay lại trang Đăng nhập
              </button>
            </div>
          </div>
        ) : (
          <div>
            <div className="w-12 h-12 bg-emerald-50 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-3">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <h3 className="text-base font-bold text-slate-800">Đã đăng nhập</h3>
            <p className="text-xs text-slate-500 mt-1">Đang chuyển hướng vào hệ thống...</p>
          </div>
        )}
      </div>
    </div>
  );
}
