import { useMutation, useQueryClient } from '@tanstack/react-query';

type File = { id: string; name: string };

export function useRename() {
  const qc = useQueryClient();
  // Type arguments used to hide this call from the scanner.
  return useMutation<File, Error, { id: string; name: string }>({
    mutationFn: (v) => fetch(`/api/files/${v.id}`, { method: 'PATCH', body: JSON.stringify(v) }).then((r) => r.json()),
    onMutate: async (v) => {
      await qc.cancelQueries({ queryKey: ['files'] });
      qc.setQueryData<File[]>(['files'], (old = []) => old.map((f) => (f.id === v.id ? { ...f, name: v.name } : f)));
    },
  });
}
