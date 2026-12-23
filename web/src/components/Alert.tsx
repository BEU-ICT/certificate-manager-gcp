import type { HTMLAttributes, ReactNode, Ref } from 'react';
import { CircleAlert, CircleCheck, Info, TriangleAlert, type LucideIcon } from 'lucide-react';
import { cx } from './cx';

export type AlertTone = 'info' | 'success' | 'warning' | 'danger';

const tones: Record<AlertTone, { icon: LucideIcon; box: string; mark: string }> = {
  info: { icon: Info, box: 'bg-primary-soft text-ink', mark: 'text-primary' },
  success: { icon: CircleCheck, box: 'bg-success-soft text-ink', mark: 'text-success' },
  warning: { icon: TriangleAlert, box: 'bg-warning-soft text-ink', mark: 'text-warning' },
  danger: { icon: CircleAlert, box: 'bg-danger-soft text-danger', mark: 'text-danger' },
};

export interface AlertProps extends HTMLAttributes<HTMLDivElement> {
  tone?: AlertTone;
  children: ReactNode;
  ref?: Ref<HTMLDivElement>;
}

/** Inline message box. The caller picks the live-region role (`alert`, `status` or none). */
export function Alert({ tone = 'info', className, children, ...rest }: AlertProps) {
  const { icon: Icon, box, mark } = tones[tone];
  return (
    <div className={cx('flex items-start gap-2.5 rounded-control p-3', box, className)} {...rest}>
      <Icon aria-hidden="true" className={cx('mt-0.5 size-5 shrink-0', mark)} />
      <div className="min-w-0 flex-1 break-words">{children}</div>
    </div>
  );
}
