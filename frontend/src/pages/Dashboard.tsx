import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useUserId } from '@/hooks/use-user-id';
import { envsApi } from '@/api/client';
import { Template } from '@/types';
import { EnvCard } from '@/components/dashboard/env-card';
import { EmptyState } from '@/components/dashboard/empty-state';
import { TemplateDialog } from '@/components/dashboard/template-dialog';
import { ExitInterceptor } from '@/components/dashboard/exit-interceptor';
import { useToast } from '@/components/ui/use-toast';

export function Dashboard() {
  const userId = useUserId();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: envs = [], isLoading } = useQuery({
    queryKey: ['envs', userId],
    queryFn: async () => {
      if (!userId) return [];
      const response = await envsApi.list(userId);
      return response.data;
    },
    enabled: !!userId,
    refetchInterval: 5000, // Poll every 5 seconds
  });

  const createEnvMutation = useMutation({
    mutationFn: async (template: Template) => {
      if (!userId) throw new Error('User ID not found');
      const response = await envsApi.create({ userId, template });
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['envs', userId] });
      toast({
        title: 'Creating Environment',
        description: 'A new environment is being created.',
      });
    },
    onError: (error: any) => {
      const errorMessage = error.response?.data?.error?.message;

      toast({
        variant: 'destructive',
        title: 'Failed to Create Environment',
        description: errorMessage || 'Unable to create environment.',
      });
    },
  });

  const deleteEnvMutation = useMutation({
    mutationFn: async (envId: string) => {
      if (!userId) throw new Error('User ID not found');
      await envsApi.delete({ envId, userId });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['envs', userId] });
      toast({
        title: 'Deleting Environment',
        description: 'The environment is being deleted.',
      });
    },
    onError: () => {
      toast({
        variant: 'destructive',
        title: 'Failed to Delete',
        description: 'Unable to delete environment.',
      });
    },
  });

  const handleCreateEnv = (template: Template) => {
    createEnvMutation.mutate(template);
  };

  const handleDeleteEnv = (envId: string) => {
    deleteEnvMutation.mutate(envId);
  };

  const hasActiveEnvs = envs.some(
    (env) => env.status === 'creating' || env.status === 'ready'
  );

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <p className="text-muted-foreground">Loading...</p>
      </div>
    );
  }

  return (
    <>
      <ExitInterceptor
        enabled={true} // Can be controlled by env var
        hasActiveEnvs={hasActiveEnvs}
        userId={userId}
      />
      <div className="container mx-auto py-8">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold">Lynq Demo</h1>
            <p className="text-muted-foreground mt-1">
              Template-based Demo Environment Management
            </p>
          </div>
          {envs.length > 0 && (
            <TemplateDialog
              onCreateEnv={handleCreateEnv}
              disabled={createEnvMutation.isPending}
            />
          )}
        </div>

        {envs.length === 0 ? (
          <EmptyState onCreateEnv={handleCreateEnv} />
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {envs.map((env) => (
              <EnvCard key={env.id} env={env} onDelete={handleDeleteEnv} />
            ))}
          </div>
        )}
      </div>
    </>
  );
}
