// title: Toasts on screen
// description: A plain report, one with a second line and an action, an error (role alert, stays longer). Drawn in place here, so the code below is only that picture; in an app they float at the bottom above the nav and come from toast() calls, as in the next example.
// layout: open
// A picture of what <Toasts> renders, for this page only: an app never writes this markup, it
// calls toast('Gespeichert') and toast('Entwurf gelöscht', { undo }) and mounts <Toasts> once.
export default function Example() {
  return (
    <div className="ds-stack" inert>
      <div className="ds-toast" data-tone="info"><span>Gespeichert</span></div>
      <div className="ds-toast" data-tone="success"><span>Rechnung gesendet</span><small>An Anna Muster</small></div>
      <div className="ds-toast" data-tone="info"><span>Entwurf gelöscht</span><button type="button">Rückgängig</button></div>
      <div className="ds-toast" data-tone="error" data-role="alert"><span>Konnte nicht laden</span><small>Der Server antwortet nicht.</small></div>
    </div>
  );
}
