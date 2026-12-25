/**
 * Optimistic SWR updates that roll back by default (rollbackOnError defaults to true)
 * and tell the user when the request fails.
 */
async function addTodo(todo: Todo) {
  try {
    await mutate(createTodo(todo), {
      optimisticData: (list: Todo[] = []) => [...list, todo],
      populateCache: true,
      revalidate: false,
    });
  } catch {
    toast.error("Couldn't add the task. It's been removed.");
  }
}

// toast.promise shows the error message when the mutation rejects.
export function useOptimisticUpdate<T>(url: string) {
  const { data, mutate } = useSWR<T>(url, fetcher);
  return {
    data,
    update: (fn: (data: T) => Promise<T>, optimisticData: T) =>
      toast.promise(mutate(fn(data as T), { optimisticData, revalidate: true }), {
        loading: 'Saving…',
        success: 'Saved',
        error: "Couldn't save. Your change was undone.",
      }),
  };
}

// useSWRMutation: the trigger's caller handles the error.
function RenameButton({ id }: { id: string }) {
  const { trigger } = useSWRMutation(`/api/files/${id}`, renameFile, {
    optimisticData: (file: File) => ({ ...file, pending: true }),
  });
  return <button onClick={() => trigger(name).catch(() => toast.error("Couldn't rename."))}>Rename</button>;
}
