// SWR rolls optimisticData back by default, but try/finally has no catch: the edit reverts and nobody says why.
async function restore(doc: Doc) {
  setBusy(true);
  try {
    await mutate(`/api/docs/${doc.id}`, restoreDoc(doc), {
      optimisticData: (current: Doc[] = []) => current.filter((d) => d.version <= doc.version),
    });
  } finally {
    setBusy(false);
  }
}

// Rollback switched off: a failed request leaves the predicted list on screen.
async function addTodo(todo: Todo) {
  try {
    await mutate(createTodo(todo), { optimisticData: (list: Todo[] = []) => [...list, todo], rollbackOnError: false });
  } catch {
    toast.error("Couldn't add the task.");
  }
}
