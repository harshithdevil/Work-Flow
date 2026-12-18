import { useEffect, useState, type FormEvent } from 'react';
import { Mail, X } from 'lucide-react';
import type { Project } from '../types/teamflow';
import { validateEmailInput } from '../utils/taskMetrics';

interface MemberModalProps {
  open: boolean;
  project: Project | null;
  onAddByEmail: (projectId: string, email: string) => Promise<string | null>;
  onClose: () => void;
}

export function MemberModal({
  open,
  project,
  onAddByEmail,
  onClose,
}: MemberModalProps) {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    setEmail('');
    setError('');
    setSubmitting(false);
  }, [open, project?.id]);

  if (!open || !project) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const validation = validateEmailInput(email);
    if (validation.email) {
      setError(validation.email);
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      const errMsg = await onAddByEmail(project.id, email.trim().toLowerCase());
      if (errMsg) {
        setError(errMsg);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="animate-modal-backdrop fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="member-modal-title"
    >
      <div className="animate-modal-panel slab-panel w-full max-w-md p-6 max-h-[92vh] overflow-y-auto">
        <div className="flex items-center justify-between gap-4 border-b border-white/[0.08] pb-4">
          <div>
            <h2 id="member-modal-title" className="text-lg font-bold text-[#F5F5F7]">
              Add Member by Email
            </h2>
            <p className="mt-0.5 text-xs text-[#9A9AAE]">
              Project: <span className="text-[#F5F5F7] font-semibold">{project.name}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            aria-label="Close member dialog"
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-[#9A9AAE] hover:bg-white/10 hover:text-[#F5F5F7] transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4" noValidate>
          <div>
            <label
              htmlFor="member-email-input"
              className="block text-xs font-semibold text-[#9A9AAE]"
            >
              Teammate Email Address *
            </label>
            <div className="relative mt-1.5">
              <Mail
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#9A9AAE]"
                aria-hidden="true"
              />
              <input
                id="member-email-input"
                type="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (error) setError('');
                }}
                placeholder="teammate@example.com"
                className="min-h-[46px] w-full rounded-xl border border-white/12 bg-[#0B0B0F] pl-10 pr-3.5 py-2.5 text-sm text-[#F5F5F7] placeholder:text-[#9A9AAE]/60 focus:border-[#FF5B1F] focus:outline-none"
              />
            </div>
            <p className="mt-1.5 text-[11px] text-[#9A9AAE]">
              Your teammate must already have a TeamFlow account to be added.
            </p>
            {error && (
              <p className="mt-2 rounded-xl border border-[#FF3B5C]/40 bg-[#FF3B5C]/15 px-3 py-2 text-xs text-[#F5F5F7]">
                {error}
              </p>
            )}
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-white/[0.08] pt-4">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="btn-raised-secondary min-h-[44px] rounded-xl px-4 py-2 text-sm font-semibold whitespace-nowrap shrink-0"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="btn-raised-primary min-h-[44px] rounded-xl px-4 py-2 text-sm font-extrabold whitespace-nowrap shrink-0 disabled:opacity-60"
            >
              {submitting ? 'Looking up...' : 'Add Member'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
