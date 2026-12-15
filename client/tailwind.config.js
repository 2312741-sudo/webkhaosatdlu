/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#F0F7F4',
          100: '#E3EFEA',
          600: '#236350',
          700: '#1B4D3E',
          800: '#123A2D',
        },
        surface: {
          page: '#FFFFFF',
          subtle: '#F6F7F6',
          hover: '#EEF0EF',
        },
        ink: {
          primary: '#181D1B',
          secondary: '#4B5551',
          muted: '#646F6A',
        },
        line: {
          default: '#E1E5E3',
          strong: '#C7CFCC',
        },
        success: {
          50: '#ECFDF3',
          200: '#BBF7D0',
          700: '#166534',
        },
        warn: {
          50: '#FFF7ED',
          200: '#FED7AA',
          600: '#B45309',
          700: '#9A3412',
        },
        danger: {
          50: '#FEF2F2',
          200: '#FECACA',
          600: '#DC2626',
          700: '#B91C1C',
        },
        // Tạm giữ bộ màu dlu cũ trong lúc làm nghiệp vụ (Giai đoạn 2-7); sẽ gỡ ở Giai đoạn 9.
        dlu: {
          // Tông màu chính: Xanh lá đậm (rêu) thương hiệu DLU
          primary: '#1B4D3E',      // Xanh lá đậm / Rêu chính
          green: '#1B4D3E',        // Alias cho dlu-green
          dark: '#0F5132',         // Xanh rêu đậm sâu
          hover: '#143D31',        // Hover xanh rêu
          light: '#E8F3EE',        // Nền xanh nhạt
          
          // Tông màu nhấn: Vàng đất / Vàng đồng (Ochre)
          accent: '#C9A227',       // Vàng đất / Vàng đồng chính
          gold: '#B8860B',         // Vàng đồng đậm
          'gold-light': '#FDF6E2', // Nền vàng nhạt
          
          // Tông màu cờ / điểm nhấn cảnh báo
          red: '#C0392B',          // Đỏ cờ / đỏ biểu trưng
          'red-dark': '#962D22',
          
          // Tông màu nền
          bg: '#F7F7F5',           // Nền xám rất nhạt chuẩn công lập
          card: '#FFFFFF',
          sidebar: '#143D31',
        }
      },
      borderRadius: {
        control: '6px',
        panel: '8px',
      },
      boxShadow: {
        overlay: '0 8px 24px rgba(24, 29, 27, 0.08)',
      },
      fontFamily: {
        sans: ['"Be Vietnam Pro"', 'system-ui', 'sans-serif'],
      }
    },
  },
  plugins: [],
}
