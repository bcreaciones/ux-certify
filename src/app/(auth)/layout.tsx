export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div
      className="min-h-screen flex flex-col items-center justify-center px-4 py-12"
      style={{ background: 'var(--bg-page)' }}
    >
      {/* Logo */}
      <div className="mb-8 flex items-center gap-2">
        <div
          className="w-8 h-8 rounded-[8px] flex items-center justify-center"
          style={{ background: 'var(--accent)' }}
        >
          <span className="text-white font-bold text-[14px]">U</span>
        </div>
        <span className="font-semibold text-[16px]" style={{ color: 'var(--text-primary)' }}>
          UX Certify
        </span>
      </div>

      {children}
    </div>
  );
}
