const m = useMutation({
  mutationFn: rename,
  onMutate: async (v) => { qc.setQueryData(['files'], (old) => old.map((f) => f.id === v.id ? { ...f, name: v.name } : f)); },
});
function remove(item) { if (window.confirm('Delete this file?')) api.delete(item.id); }
