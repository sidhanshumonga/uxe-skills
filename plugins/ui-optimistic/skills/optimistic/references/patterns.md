# Optimistic patterns by stack

## React 19: useOptimistic + action

```tsx
function LikeButton({ post }: { post: Post }) {
  const [optimistic, setOptimistic] = useOptimistic(post, (p, liked: boolean) => ({ ...p, liked, likes: p.likes + (liked ? 1 : -1) }));
  const [error, setError] = useState<string | null>(null);

  async function toggle() {
    const next = !optimistic.liked;
    setError(null);
    startTransition(async () => {
      setOptimistic(next);
      try { await likePost(post.id, next); }            // server action or fetch
      catch { setError("Couldn't save your like. Try again."); } // optimistic state reverts when the transition ends
    });
  }

  return (
    <>
      <button aria-pressed={optimistic.liked} onClick={toggle}>{optimistic.liked ? 'Liked' : 'Like'} · {optimistic.likes}</button>
      {error && <p role="alert">{error}</p>}
    </>
  );
}
```

`useOptimistic` reverts to the real `post` prop automatically when the transition finishes, so the rollback is free; you still owe the user the message.

## TanStack Query: onMutate / onError / onSettled

```ts
const qc = useQueryClient();
const rename = useMutation({
  mutationFn: (v: { id: string; name: string }) => api.rename(v),
  onMutate: async (v) => {
    await qc.cancelQueries({ queryKey: ['files'] });                 // stop stale refetches overwriting us
    const previous = qc.getQueryData<File[]>(['files']);             // 1. snapshot
    qc.setQueryData<File[]>(['files'], (old = []) => old.map((f) => (f.id === v.id ? { ...f, name: v.name, pending: true } : f))); // 2. apply
    return { previous };
  },
  onError: (_err, _v, ctx) => {
    qc.setQueryData(['files'], ctx?.previous);                       // 4. roll back
    toast.error("Couldn't rename the file. Try again.");
  },
  onSettled: () => qc.invalidateQueries({ queryKey: ['files'] }),    // 4. reconcile with the server
});
```

The same options work in every TanStack Query adapter; only the entry point differs: `useMutation({…})` in React, Preact and Vue, `useMutation(() => ({…}))` in Solid, `createMutation(() => ({…}))` in Svelte, `injectMutation(() => ({…}))` in Angular and `createMutationController(this, {…})` in Lit. When several lists share the item, `setQueriesData({ queryKey: ['files'] }, …)` updates them all; snapshot them with `getQueriesData` and restore each one in `onError`.

## SWR

```ts
try {
  await mutate(updateTodo(todo), {
    optimisticData: (current) => current.map((t) => (t.id === todo.id ? todo : t)),
    rollbackOnError: true, // the default; shown for clarity
    populateCache: true,
    revalidate: false,
  });
} catch {
  toast.error("Couldn't update the task. It's back as it was.");
}
```

`rollbackOnError` defaults to `true`, so SWR restores the data by itself, but it says nothing to the user. `throwOnError` also defaults to `true`, so the failure reaches your `catch` (or `toast.promise`'s `error` message): tell the user there. With `useSWRMutation`, catch where you call `trigger`, or pass `onError`. Don't set `rollbackOnError: false` with `optimisticData` unless you retry the request yourself.

## Plain JS

```js
async function toggleDone(item, el) {
  const before = item.done;                 // snapshot
  item.done = !before; render(el, item);    // apply
  el.setAttribute('aria-busy', 'true');
  try {
    const res = await fetch(`/api/todos/${item.id}`, { method: 'PATCH', body: JSON.stringify({ done: item.done }) });
    if (!res.ok) throw new Error(res.status);
  } catch {
    item.done = before; render(el, item);   // roll back
    showInlineError(el, "Couldn't update. Try again.", () => toggleDone(item, el));
  } finally {
    el.removeAttribute('aria-busy');
  }
}
```

## Undo instead of confirm

```ts
function deleteWithUndo(item: Item) {
  const index = items.indexOf(item);
  removeLocally(item);
  const timer = setTimeout(() => api.delete(item.id).catch(() => { insertLocally(item, index); toast.error("Couldn't delete. It's back."); }), 6000);
  toast(`Deleted "${item.name}"`, { action: { label: 'Undo', onClick: () => { clearTimeout(timer); insertLocally(item, index); } }, duration: 6000 });
}
```

Commit on the server after the window, or soft-delete immediately and restore on undo. If the user navigates away, commit right away (`pagehide` / route change) rather than losing the action.

## Temporary IDs for new items

```ts
const tempId = `temp-${crypto.randomUUID()}`;
add({ ...draft, id: tempId, pending: true });
const saved = await api.create(draft);
replace(tempId, saved);           // keep a stable React key: key={item.clientKey ?? item.id}
```

## Autosave status

```ts
type SaveStatus = 'idle' | 'saving' | 'saved' | 'offline' | 'error';
// idle → (debounced edit) → saving → saved
//                                  ↘ offline (navigator.onLine false; keep local draft, retry on 'online')
//                                  ↘ error (show Retry; keep local draft)
```

Render the status as text in a polite live region next to the content, not only as an icon.
