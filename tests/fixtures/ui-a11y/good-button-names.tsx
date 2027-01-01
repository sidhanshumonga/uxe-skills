// Buttons named in ways the linter can't read as plain text, all correct.
export function Header({ open, toggle, close, remove, t }) {
  return (
    <div>
      {/* react-intl: the message renders as the button's visible text. */}
      <button type="button" onClick={toggle} aria-expanded={open}>
        <FormattedMessage id="account.handle_help" defaultMessage="Handle unavailable" />
        <Icon icon={QuestionIcon} />
      </button>
      {/* react-i18next / Lingui: same, from a translation key. */}
      <button type="button" onClick={remove}>
        <TrashIcon aria-hidden="true" />
        <Trans i18nKey="invoice.delete" />
      </button>
      {/* A child component renders the label. */}
      <button type="button" onClick={toggle}>
        <Icon size="sm" name="folder" />
        <OutlineNodeLabel name="Row 1" isRenaming={false} onChange={(e) => e.target.value} />
      </button>
      {/* Grafana's IconButton uses a string tooltip, or the older ariaLabel prop, as its aria-label. */}
      <IconButton name="times" tooltip={t('feature-control.close', 'Close')} onClick={close} />
      <IconButton name="copy" ariaLabel="Copy query" onClick={close} />
    </div>
  );
}
