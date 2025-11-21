import { useState } from 'react';
import { Plus } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '../ui/dialog';
import { Button } from '../ui/button';
import { Card, CardDescription, CardHeader, CardTitle } from '../ui/card';
import { Template } from '@/types';

interface TemplateDialogProps {
  onCreateEnv: (template: Template) => void;
  disabled?: boolean;
}

const templates: { id: Template; name: string; description: string }[] = [
  {
    id: 'siyuan',
    name: 'SiYuan',
    description: 'Personal knowledge management system',
  },
  {
    id: 'light-note',
    name: 'Light Note',
    description: 'Lightweight note-taking tool',
  },
];

export function TemplateDialog({ onCreateEnv, disabled }: TemplateDialogProps) {
  const [open, setOpen] = useState(false);
  const [selectedTemplate, setSelectedTemplate] = useState<Template | null>(
    null
  );

  const handleCreate = () => {
    if (selectedTemplate) {
      onCreateEnv(selectedTemplate);
      setOpen(false);
      setSelectedTemplate(null);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button disabled={disabled}>
          <Plus className="mr-2 h-4 w-4" />
          Create New Environment
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Select Template</DialogTitle>
          <DialogDescription>
            Select a template to create a new environment.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 py-4">
          {templates.map((template) => (
            <Card
              key={template.id}
              className={`cursor-pointer transition-colors ${
                selectedTemplate === template.id
                  ? 'border-primary'
                  : 'hover:border-muted-foreground'
              }`}
              onClick={() => setSelectedTemplate(template.id)}
            >
              <CardHeader>
                <CardTitle className="text-base">{template.name}</CardTitle>
                <CardDescription>{template.description}</CardDescription>
              </CardHeader>
            </Card>
          ))}
        </div>
        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => {
              setOpen(false);
              setSelectedTemplate(null);
            }}
          >
            Cancel
          </Button>
          <Button onClick={handleCreate} disabled={!selectedTemplate}>
            Create
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
