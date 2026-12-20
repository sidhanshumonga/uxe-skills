export function Page() {
  toast.error("Couldn't save your changes. Check your connection and try again.");
  console.error('Something went wrong');
  return (<div><p>No invoices yet. Invoices you send will appear here.</p><button>Delete file</button><span>Saved</span></div>);
}
