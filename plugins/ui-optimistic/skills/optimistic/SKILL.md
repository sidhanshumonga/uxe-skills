---
name: optimistic
description: Makes writes feel instant with optimistic updates, honest rollback, undo and autosave. Use whenever a task adds or changes an action that writes data (like, follow, add to cart, rename, toggle, reorder, move, delete, archive, send, save), mentions useOptimistic, onMutate, mutate, "feels slow", confirmation dialogs or "Are you sure?", or builds autosave.
---

# Optimistic UI

Update the UI the moment the user acts, send the request in the background, and reconcile when it answers. Done well, the app feels instant. Done badly, it lies. These rules keep it honest.

## 1. Decide whether this action can be optimistic

Go optimistic when **all** of these hold:

- The request succeeds almost always (well over 99%): likes, toggles, renames, reorders, adding to a list, marking read.
- The client can predict the result exactly, without server-side computation it can't see.
- A rollback would be understandable: the user can see what reverted and why.

Stay pessimistic (show progress, then the result) when:

- Money moves, or anything legal, medical or irreversible happens: payments, orders, sending to other people outside the app, deleting accounts.
- The server decides the outcome: availability checks, validation the client can't run, generated IDs other things depend on immediately, AI output.
- Failure is common: flaky third-party integrations, uploads of large files.

In between, use a **fast pessimistic** update: keep the old state, show progress inside the control, and swap in under ~300 ms when the server is quick.

## 2. Do the update in four steps

1. **Snapshot** the state you're about to change.
2. **Apply** the predicted result immediately, and mark it pending if it matters (a slightly dimmed row, a "Sending…" label in chat).
3. **Send** the request. Disable repeat submits of the same item, not the whole UI.
4. **Reconcile**: on success, replace the prediction with the server's version (real IDs, timestamps). On failure, **roll back to the snapshot** and tell the user right there what failed, with a retry. Never roll back silently.

Concurrency rules:

- Cancel or ignore in-flight refetches for the same data before applying, so a stale response doesn't overwrite the prediction.
- For rapid toggles (like/unlike five times), send only the final state, or serialize requests per item.
- Use a client-generated temporary ID for new items and swap it for the server's ID on success. Keys must stay stable so React doesn't remount the row.

Patterns for React 19 `useOptimistic`, TanStack Query, SWR and plain JS are in `references/patterns.md`.

## 3. Prefer undo over "Are you sure?"

Confirmation dialogs get clicked through without reading. Undo is faster for the 99% case and actually saves the 1%.

- **Delete, archive, remove, move, send-within-app**: do it immediately, show a toast with **Undo** for 5–10 s, and only commit (or hard-delete) after the window. Soft-delete on the server makes this simple.
- Keep confirmation only for actions undo can't reverse: deleting an account, emailing customers, irreversible payments. Make those dialogs specific: name the thing and the consequence ("Delete the workspace 'Acme' and its 214 files for everyone?"), and label the button with the action ("Delete workspace"), not "OK".
- Undo must restore exactly: same position in the list, same selection, same scroll.
- Keyboard: support `Ctrl/Cmd+Z` for the last action where the app is editor-like.

With `ui-motion` installed, `undo-toast-drain` and `row-dismiss` provide the motion.

## 4. Autosave that tells the truth

- Save on a short debounce after typing stops (~800 ms–1.5 s) and on blur, not on every keystroke.
- Show the real status near the content: **Saving… → Saved** (with time for long sessions) → **Offline, saved on this device** → **Couldn't save. Retry**. Never show "Saved" before the server confirms.
- Warn before the page closes only when there are unsaved changes (`beforeunload`).
- Handle conflicts: if the server version changed, don't silently overwrite. Merge if you can, otherwise show both and let the user pick.
- Keep a local draft (IndexedDB or localStorage) until the server confirms, so a crash or offline period loses nothing.

## 5. Make waiting honest when you can't be optimistic

- Keep the control's size, show progress inside it, and keep the label readable ("Paying…").
- Never block the whole page for one item's request.
- After ~10 s, say what's happening and whether it's safe to leave.

## 6. Verify

- DevTools → Network → **Slow 4G**: the UI responds on click, not on response.
- Block the request URL: the change rolls back, an inline error explains it, retry works, and nothing else on the page changed.
- Click the same action five times quickly: the final state is correct and matches the server after reload.
- Delete then Undo: the item returns to the same place.
- Run `node scripts/scan-optimistic.mjs <files>` (relative to this skill's folder) and explain any finding you keep.
