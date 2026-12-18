import { useEffect, useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import type { Project, ProjectColor } from '../types/teamflow';
import { validateProjectInput, type ValidationErrors } from '../utils/taskMetrics';

interface ProjectModalProps {
  open: boolean;
  editingProject: Project | null;
  busy?: boolean;
  onSave: (data: {
    name: string;
    description: string;
    color: ProjectColor;
  }) => Promise<void> | void;
  onClose: () => void;
}

const COLOR_OPTIONS: Array<{ value: ProjectColor; label: string; dot: string }> = [
  { value: 'indigo', label: 'Signal Orange', dot: 'bg-[#FF5B1F]' },
  { value: 'cyan', label: 'Cobalt', dot: 'bg-[#3B5BFF]' },
  { value: 'emerald', label: 'Emerald', dot: 'bg-[#22C55E]' },
  { value: 'amber', label: 'Amber', dot: 'bg-[#FFC53D]' },
  { value: 'sky', label: 'Violet', dot: 'bg-[#8B5CF6]' },
  { value: 'violet', label: 'Amber Orange', dot: 'bg-[#FF8A3D]' },
];

export function ProjectModal({
  open,
  editingProject,
  busy = false,
  onSave,
  onClose,
}: ProjectModalProps) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [color, setColor] = useState<ProjectColor>('indigo');
  const [errors, setErrors] = useState<ValidationErrors>({});

  useEffect(() => {
    if (!open) return;
    if (editingProject) {
      setName(editingProject.name);
      setDescription(editingProject.description);
      setColor(editingProject.color);
    } else {
      setName('');
      setDescription('');
      setColor('indigo');
    }
    setErrors({});
  }, [open, editingProject]);

  if (!open) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const validation = validateProjectInput({ name, description });
    if (Object.keys(validation).length > 0) {
      setErrors(validation);
      return;
    }
    await onSave({
      name: name.trim(),
      description: description.trim(),
      color,
    });
  };

  return (
    <div
      className="animate-modal-backdrop fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="project-modal-title"
    >
      <div className="animate-modal-panel slab-panel w-full max-w-lg p-6 max-h-[92vh] overflow-y-auto">
        <div className="flex items-center justify-between gap-4 border-b border-white/[0.08] pb-4">
          <h2 id="project-modal-title" className="text-lg font-bold text-[#F5F5F7]">
            {editingProject ? 'Edit Project' : 'Create Project'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            aria-label="Close project dialog"
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-[#9A9AAE] hover:bg-white/10 hover:text-[#F5F5F7] transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4" noValidate>
          <div>
            <label
              htmlFor="project-name-input"
              className="block text-xs font-semibold text-[#9A9AAE]"
            >
              Project Name *
            </label>
            <input
              id="project-name-input"
              type="text"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (errors.name) setErrors({ ...errors, name: '' });
              }}
              placeholder="e.g., Telemetry Gateway"
              className="mt-1.5 min-h-[46px] w-full rounded-xl border border-white/12 bg-[#0B0B0F] px-3.5 py-2.5 text-sm text-[#F5F5F7] placeholder:text-[#9A9AAE]/60 focus:border-[#FF5B1F] focus:outline-none"
            />
            {errors.name && (
              <p className="mt-1 text-xs text-[#FF5D7A]">{errors.name}</p>
            )}
          </div>

          <div>
            <label
              htmlFor="project-desc-input"
              className="block text-xs font-semibold text-[#9A9AAE]"
            >
              Description *
            </label>
            <textarea
              id="project-desc-input"
              rows={3}
              value={description}
              onChange={(e) => {
                setDescription(e.target.value);
                if (errors.description) setErrors({ ...errors, description: '' });
              }}
              placeholder="Describe what your team is working on..."
              className="mt-1.5 w-full rounded-xl border border-white/12 bg-[#0B0B0F] px-3.5 py-2.5 text-sm text-[#F5F5F7] placeholder:text-[#9A9AAE]/60 focus:border-[#FF5B1F] focus:outline-none"
            />
            {errors.description && (
              <p className="mt-1 text-xs text-[#FF5D7A]">{errors.description}</p>
            )}
          </div>

          <div>
            <span className="block text-xs font-semibold text-[#9A9AAE]">
              Accent Marker
            </span>
            <div className="mt-2 flex flex-wrap gap-2">
              {COLOR_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setColor(opt.value)}
                  className={`btn-motion inline-flex min-h-[44px] items-center gap-2 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    color === opt.value
                      ? 'border-[#FF5B1F]/70 bg-[#FF5B1F]/15 text-[#F5F5F7]'
                      : 'border-white/[0.08] bg-[#1C1C26] text-[#9A9AAE] hover:text-[#F5F5F7]'
                  }`}
                >
                  <span className={`h-2.5 w-2.5 rounded-sm ${opt.dot}`} />
                  <span>{opt.label}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-white/[0.08] pt-4">
            <button
              type="button"
              onClick={onClose}
              disabled={busy}
              className="btn-raised-secondary min-h-[44px] rounded-xl px-4 py-2 text-sm font-semibold whitespace-nowrap shrink-0"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={busy}
              className="btn-raised-primary min-h-[44px] rounded-xl px-4 py-2 text-sm font-extrabold whitespace-nowrap shrink-0 disabled:opacity-60"
            >
              {busy
                ? 'Saving...'
                : editingProject
                ? 'Save Project'
                : 'Create Project'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
