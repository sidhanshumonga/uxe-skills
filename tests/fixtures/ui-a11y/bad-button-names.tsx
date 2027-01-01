// Look-alikes of good-button-names.tsx that still have no accessible name.
export function Header({ toggle, close, saving }) {
  return (
    <div>
      {/* Only icons and a spinner: nothing renders text. */}
      <button type="button" onClick={toggle}>
        <Icon name="angle-down" />
      </button>
      <button type="button" onClick={close}>
        <SaveIcon aria-hidden="true" />
        <Spinner size="sm" />
      </button>
      {/* A tooltip-less IconButton. */}
      <IconButton name="times" variant="secondary" onClick={close} />
    </div>
  );
}
