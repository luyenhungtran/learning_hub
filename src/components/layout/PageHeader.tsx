import * as React from 'react';
import { Link } from 'react-router-dom';

/** Consistent page header: title, description and an optional action slot. */
export function PageHeader({
  title,
  description,
  action,
  backTo,
  backLabel = 'Quay lại',
  children,
}: {
  title: React.ReactNode;
  description?: React.ReactNode;
  action?: React.ReactNode;
  backTo?: string;
  backLabel?: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="space-y-3">
      {backTo && (
        <Link to={backTo} className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground transition hover:text-foreground">
          ← {backLabel}
        </Link>
      )}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-xl font-semibold tracking-tight sm:text-2xl">{title}</h1>
          {description && <p className="mt-1 max-w-2xl text-sm text-muted-foreground">{description}</p>}
        </div>
        {action && <div className="flex shrink-0 flex-wrap items-center gap-2">{action}</div>}
      </div>
      {children}
    </div>
  );
}
