import { useMutation, useQueryClient } from '@tanstack/react-query';

// Pessimistic: the cache is written only after the server answers, and the v5 callback
// names its fourth-to-last argument onMutateResult. Nothing here is optimistic.
export function useSaveTodo(id: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (name: string) => fetch(`/api/todos/${id}`, { method: 'PUT', body: name }).then((r) => r.json()),
    onSuccess: (todo, _name, _onMutateResult, context) => {
      qc.setQueryData(['todos', id], todo);
      context.client.invalidateQueries({ queryKey: ['todos'] });
    },
  });
}
