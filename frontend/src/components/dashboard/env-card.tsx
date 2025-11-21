import { useState, useEffect } from 'react';
import { ExternalLink, Trash2, Clock } from 'lucide-react';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '../ui/card';
import { Button } from '../ui/button';
import { Badge } from '../ui/badge';
import { Environment } from '@/types';

interface EnvCardProps {
  env: Environment;
  onDelete: (envId: string) => void;
}

function getStatusVariant(status: Environment['status']) {
  switch (status) {
    case 'ready':
      return 'default';
    case 'creating':
      return 'secondary';
    case 'expired':
    case 'failed':
      return 'destructive';
    default:
      return 'outline';
  }
}

function getStatusLabel(status: Environment['status']) {
  switch (status) {
    case 'ready':
      return 'Ready';
    case 'creating':
      return 'Creating';
    case 'expired':
      return 'Expired';
    case 'deleting':
      return 'Deleting';
    case 'failed':
      return 'Failed';
    default:
      return status;
  }
}

function useTimeRemaining(expiresAt: string) {
  const [timeRemaining, setTimeRemaining] = useState<string>('');

  useEffect(() => {
    const updateTime = () => {
      const now = new Date().getTime();
      const expires = new Date(expiresAt).getTime();
      const diff = expires - now;

      if (diff <= 0) {
        setTimeRemaining('Expired');
        return;
      }

      const minutes = Math.floor(diff / 1000 / 60);
      const seconds = Math.floor((diff / 1000) % 60);
      setTimeRemaining(`${minutes}m ${seconds}s`);
    };

    updateTime();
    const interval = setInterval(updateTime, 1000);

    return () => clearInterval(interval);
  }, [expiresAt]);

  return timeRemaining;
}

export function EnvCard({ env, onDelete }: EnvCardProps) {
  const timeRemaining = useTimeRemaining(env.expiresAt);

  return (
    <Card>
      <CardHeader>
        <div className="flex items-start justify-between">
          <div>
            <CardTitle className="text-lg">{env.name}</CardTitle>
            <CardDescription className="mt-1">
              <Badge variant="outline">{env.template}</Badge>
            </CardDescription>
          </div>
          <Badge variant={getStatusVariant(env.status)}>
            {getStatusLabel(env.status)}
          </Badge>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-2">
          {env.status === 'ready' && (
            <div className="text-sm">
              <span className="text-muted-foreground">Domain:</span>{' '}
              <a
                href={`https://${env.domain}`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-primary hover:underline"
              >
                {env.domain}
              </a>
            </div>
          )}
          {env.status === 'ready' && (
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Clock className="h-4 w-4" />
              <span>Time remaining: {timeRemaining}</span>
            </div>
          )}
        </div>
      </CardContent>
      <CardFooter className="gap-2">
        {env.status === 'ready' && (
          <Button size="sm" asChild>
            <a
              href={`https://${env.domain}`}
              target="_blank"
              rel="noopener noreferrer"
            >
              <ExternalLink className="mr-2 h-4 w-4" />
              Open
            </a>
          </Button>
        )}
        <Button
          size="sm"
          variant="destructive"
          onClick={() => onDelete(env.id)}
          disabled={env.status === 'deleting' || env.status === 'deleted'}
        >
          <Trash2 className="mr-2 h-4 w-4" />
          Delete
        </Button>
      </CardFooter>
    </Card>
  );
}
