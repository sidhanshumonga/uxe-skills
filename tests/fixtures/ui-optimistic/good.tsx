const m = useMutation({
  mutationFn: rename,
  onMutate: async (v) => { const previous = qc.getQueryData(['files']); qc.setQueryData(['files'], next(v)); return { previous }; },
  onError: (_e, _v, ctx) => { qc.setQueryData(['files'], ctx.previous); toast.error("Couldn't rename."); },
});
