import { CERT_STATUS_LABEL, CERT_STATUS_COLOR } from '@/types/certifications';
import type { CertStatus } from '@/types/certifications';

export function CertStatusBadge({ status }: { status: CertStatus }) {
  const { bg, text } = CERT_STATUS_COLOR[status];
  return (
    <span
      className="mono-label px-2 py-0.5 rounded-[4px]"
      style={{ background: bg, color: text }}
    >
      {CERT_STATUS_LABEL[status]}
    </span>
  );
}
