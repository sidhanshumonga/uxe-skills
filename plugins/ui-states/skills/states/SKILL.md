---
name: states
description: Designs and builds the loading, empty, error, partial and success states of any UI that waits on data or on the user. Use whenever a task fetches data, submits something, renders a list, adds a page or component that depends on a request, or mentions spinners, skeletons, empty states, error messages, retries or Suspense.
---

# UI states

A view that depends on a request is not done until every state below is handled. Work through them in order before calling the task finished.

## 1. List the states

For each data-dependent view, write down which of these apply:

| State | Shows when | Must have |
|---|---|---|
| **Idle** | Nothing requested yet (search before typing, a form before submit) | A prompt for the first action, never a blank area |
| **Loading** | A request is in flight | The rules in section 2 |
| **Empty** | The request succeeded with nothing to show | What this place is for and the one action that fills it |
| **Error** | The request failed | What happened in plain words, a retry, and the user's input kept |
| **Partial** | Some data arrived, some failed or is still coming | The part that worked, with the failed part marked inline |
| **Loaded** | Data is there | The real UI, with no layout jump from the loading state |
| **Stale / refreshing** | Showing cached data while refetching | The cached data, with a quiet refresh indicator, never a full skeleton |

Distinguish **"no results for this filter"** from **"nothing here yet"**. They need different copy and different actions (clear the filter vs create the first item).

## 2. Loading: timing decides what to show

| Expected wait | Show |
|---|---|
| Under ~300 ms | Nothing. Keep the previous content or the pressed button state. A spinner that flashes for 100 ms reads as a glitch. |
| 300 ms – 2 s | A skeleton that matches the real layout for content, or an inline spinner inside the control that started it. |
| 2 – 10 s | The skeleton or spinner plus a label saying what is happening ("Importing 240 contacts"). |
| Over 10 s, or known progress | A real progress indicator with a count or percentage, and a way to leave and come back. |

Rules that apply at every duration:

- **Delay, then hold.** Show the indicator only after ~300 ms, and once it shows, keep it for at least ~400 ms so it doesn't flicker. See `useDelayedFlag` in `references/patterns.md`.
- **Keep the frame.** The page shell, headings, filters and navigation stay rendered. Only the region that is waiting changes.
- **Skeletons match the real layout.** Same heights, same number of rows that fit the viewport, same image aspect ratios. A generic grey box that turns into a different shape causes layout shift.
- **Refetching is not loading.** When cached data exists, show it and indicate the refresh quietly (a small spinner in the header, a dimmed list). Never replace known content with a skeleton.
- **Buttons that start work show it inside themselves**, stay the same width and become disabled for repeat clicks, but keep the label readable.
- **Announce to screen readers once**: `aria-busy="true"` on the region while loading, and a polite live region for the result ("12 results"). Don't announce every spinner tick.

## 3. Empty: tell people what this place is for

An empty state has three parts, in this order:

1. **What goes here**, in one line ("Invoices you send will appear here").
2. **The one action that fills it** as a real button ("Create invoice"), or the import/connect step if that's how data arrives.
3. Optionally, **an example or a sample** that shows what a full state looks like.

For filtered or searched lists: say no items match, echo the query, and offer to clear the filter. Never show a bare "No data".

## 4. Errors: keep the work, offer the way out

- **Say what failed and what to do**, in the user's words: "Couldn't load your invoices. Check your connection and try again." Not "Error 500" and not "Something went wrong" alone.
- **Retry is a button**, right where the content would be. Retry automatically once for network blips, with backoff, before showing the error.
- **Never lose input.** A failed submit keeps every field filled. A failed save keeps the draft and says it is only on this device.
- **Scope the error to what failed.** One failed widget shows an inline error in that widget, not a full-page error. Use error boundaries per region, not one for the whole app.
- **Offline is its own state**: say they're offline, keep what's cached usable, and queue writes when that's safe.
- **Log the technical detail** for developers, show the human message to users. A short error code users can quote to support is fine.

## 5. Success: confirm proportionally

- Inline saves: a quiet "Saved" near the thing that changed.
- Actions that leave the screen (send, publish, delete): a toast, with Undo where possible.
- Milestones (first project, payment complete): a dedicated success state. If the `ui-motion` plugin is installed, `success-check` or `confetti-burst` fit.

## 6. Build it

Use the project's existing data layer and components. Framework patterns, including React Suspense with error boundaries, Next.js App Router `loading.tsx` and `error.tsx`, TanStack Query, SWR and plain fetch, are in `references/patterns.md`. Read only the section you need.

## 7. Verify

- Throttle the network (DevTools "Slow 4G") and reload: no flash, no layout jump between skeleton and content.
- Block the request (DevTools → Network → Block request URL): the error appears in place, with a working retry.
- Return an empty array: the empty state shows with its action.
- Run the scanner on the files you touched: `node scripts/scan-states.js <files or folder>` (path relative to this skill's folder). It is a heuristic; explain any finding you keep.
