/**
 * The band across the top of a preview tab (`../app/preview.ts`): what it is, "Make it live", and back to the desk.
 * Drawn only while the tab is a preview the desk's Skin pane opened; never on the live site, never in a slot.
 */
import { tr } from "../i18n/tr.ts";
import { askMakeLive, closePreview, usePreview } from "../app/preview.ts";
import { Icon } from "./dom.tsx";

export function PreviewBand() {
  const preview = usePreview();
  if (preview === null) return null;
  const line =
    preview.state === "live"
      ? tr("It is live. Guests see it now.")
      : preview.state === "failed"
        ? tr("It could not be made live. Try again from the desk.")
        : tr("Your unsaved skin, in this tab only. Guests still see the live one.");
  return (
    <div className="wh-preview" role="region" aria-label={tr("Preview: not live")}>
      <div className="wh-preview-in">
        <span className="wh-preview-badge">
          <span data-icon="info" className="wh-preview-icon">
            <Icon name="info" />
          </span>
          {tr("Preview: not live")}
        </span>
        <span className="wh-preview-line" role="status">
          {line}
        </span>
        <span className="wh-preview-acts">
          {preview.state === "live" ? null : (
            <button type="button" className="wh-preview-btn" data-primary="" disabled={preview.state === "saving"} onClick={askMakeLive}>
              {preview.state === "saving" ? tr("Making it live…") : tr("Make it live")}
            </button>
          )}
          <button type="button" className="wh-preview-btn" onClick={closePreview}>
            {tr("Close preview")}
          </button>
        </span>
      </div>
    </div>
  );
}
