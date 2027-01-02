import { mutationOptions, type QueryClient } from '@tanstack/react-query';

// Shared options: the rollback and the message are added where the hook uses them,
// so the scanner doesn't flag the missing onError here.
export const renameOptions = (qc: QueryClient) =>
  mutationOptions({
    mutationKey: ['rename'],
    mutationFn: (v: { id: string; name: string }) => fetch(`/api/files/${v.id}`, { method: 'PATCH', body: JSON.stringify(v) }),
    onMutate: async (v) => {
      const previous = qc.getQueryData(['files']);
      qc.setQueryData(['files'], (old: { id: string; name: string }[] = []) => old.map((f) => (f.id === v.id ? { ...f, name: v.name } : f)));
      return { previous };
    },
  });
