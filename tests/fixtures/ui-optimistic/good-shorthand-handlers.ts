import { useMutation, useQueryClient } from '@tanstack/vue-query';

export function useToggle(notify: (msg: string) => void) {
  const qc = useQueryClient();
  const onError = (_e: Error, _v: number, ctx?: { previous?: unknown }) => {
    qc.setQueryData(['todos'], ctx?.previous);
    notify("Couldn't update the todo. Try again.");
  };
  return useMutation({
    mutationFn: (id: number) => fetch(`/api/todos/${id}/toggle`, { method: 'POST' }),
    onMutate: async (id: number) => {
      const previous = qc.getQueryData(['todos']);
      qc.setQueryData(['todos'], (old: { id: number; done: boolean }[] = []) => old.map((t) => (t.id === id ? { ...t, done: !t.done } : t)));
      return { previous };
    },
    onError,
  });
}
