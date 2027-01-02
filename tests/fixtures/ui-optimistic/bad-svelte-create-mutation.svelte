<script lang="ts">
  import { createMutation, useQueryClient } from '@tanstack/svelte-query'

  const client = useQueryClient()

  // Optimistic add with no onError: a failed request leaves the fake todo in the list.
  const addTodo = createMutation(() => ({
    mutationFn: (text: string) => fetch('/api/todos', { method: 'POST', body: text }),
    onMutate: async (text: string) => {
      await client.cancelQueries({ queryKey: ['todos'] })
      client.setQueryData(['todos'], (old: string[] = []) => [...old, text])
    },
    onSettled: () => client.invalidateQueries({ queryKey: ['todos'] }),
  }))
</script>

<button onclick={() => addTodo.mutate('Buy milk')}>Add</button>
