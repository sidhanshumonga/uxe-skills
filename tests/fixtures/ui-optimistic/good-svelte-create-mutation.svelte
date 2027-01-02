<script lang="ts">
  import { createMutation, useQueryClient } from '@tanstack/svelte-query'

  const client = useQueryClient()
  let message = $state('')

  const addTodo = createMutation(() => ({
    mutationFn: (text: string) => fetch('/api/todos', { method: 'POST', body: text }),
    onMutate: async (text: string) => {
      await client.cancelQueries({ queryKey: ['todos'] })
      const previous = client.getQueryData<string[]>(['todos'])
      client.setQueryData(['todos'], (old: string[] = []) => [...old, text])
      return { previous }
    },
    onError: (_err, _text, context) => {
      client.setQueryData(['todos'], context?.previous)
      message = "Couldn't add that todo. Try again."
    },
    onSettled: () => client.invalidateQueries({ queryKey: ['todos'] }),
  }))
</script>

<button onclick={() => addTodo.mutate('Buy milk')}>Add</button>
<p role="status">{message}</p>
