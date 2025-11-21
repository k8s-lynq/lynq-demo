import { Package } from 'lucide-react';
import { TemplateDialog } from './template-dialog';
import { Template } from '@/types';

interface EmptyStateProps {
  onCreateEnv: (template: Template) => void;
}

export function EmptyState({ onCreateEnv }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] text-center">
      <Package className="h-16 w-16 text-muted-foreground mb-4" />
      <h2 className="text-2xl font-semibold mb-2">No Environments</h2>
      <p className="text-muted-foreground mb-6 max-w-md">
        Create a new environment using a template!
      </p>
      <TemplateDialog onCreateEnv={onCreateEnv} />
    </div>
  );
}
