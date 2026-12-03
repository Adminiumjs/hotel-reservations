// Drawn from the Wren House design (its template ported to JSX): the layout, as drawn.
// Every value comes from the screens' values bag `v` (../app/vals/*.ts).
import { Fragment } from "react";

import { tr } from "../i18n/tr.ts";
import { CodeField, CodeRows } from "./CodeBox.tsx";
import { ContractButton } from "./ContractButton.tsx";
import { fx, Icon, st, trx } from "./dom.tsx";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function GuestView({ v }: { v: any }) {
  return (
    <>
    {v.isGuest ? (
      <>
        <header style={st("position:sticky;inset-block-start:0;z-index:30;background:var(--surface);border-block-end:1px solid var(--border)")}>
          <div style={st("max-inline-size:1120px;margin-inline:auto;padding:13px 22px;display:flex;align-items:center;gap:12px 18px;flex-wrap:wrap")}>
            <button onClick={v.goHome} style={st("display:flex;align-items:center;gap:11px;border:0;background:transparent;padding:0;cursor:pointer;text-align:start")}>
              <span style={st("inline-size:32px;block-size:32px;border-radius:var(--radius-control);display:grid;place-items:center;background:var(--wh-mark);color:var(--wh-mark-fg)")}>
                <span data-icon="bird" style={st("display:inline-flex;inline-size:17px;block-size:17px")}><Icon name={"bird"} /></span>
              </span>
              {" "}
              <span style={st("font-size:var(--text-lg);font-weight:var(--weight-heavy);letter-spacing:-.015em")}>
                {v.houseName}
              </span>
            </button>
            {" "}
            <nav style={st("display:flex;gap:2px;margin-inline-start:auto;align-items:center;flex-wrap:wrap")}>
              {(v.guestNav ?? []).map((g: any, i_g: number) => (
                <Fragment key={i_g}>
                  <button onClick={g.go} aria-current={g.current} style={st(`padding:8px 12px;border:0;border-radius:calc(var(--radius-control) - 1px);background:${g.bg};color:${g.fg};font-size:calc(var(--text-sm) + 0.5px);font-weight:${g.weight};cursor:pointer;transition:background .14s`)} className={fx("background:var(--surface-3)", null)}>
                    {g.label}
                  </button>
                </Fragment>
              ))}
            </nav>
            {" "}
            <button onClick={v.toggleTheme} aria-label={tr("Switch between light and dark")} title={v.themeTitle} style={st("inline-size:33px;block-size:33px;display:grid;place-items:center;border:1px solid var(--border-control);border-radius:calc(var(--radius-control) - 1px);background:var(--surface-2);cursor:pointer;color:var(--fg-muted);transition:filter .14s")} className={fx("filter:brightness(.97)", "transform:scale(.97)")}>
              <span data-icon={v.themeIcon} style={st("display:inline-flex;inline-size:16px;block-size:16px")}><Icon name={v.themeIcon} /></span>
            </button>
          </div>
        </header>
        {" "}
        <main style={st("flex:1")}>
          <div style={st(`max-inline-size:1120px;margin-inline:auto;padding:${v.guestPad}`)}>
            {v.loading ? (
              <>
                <div style={st("display:flex;flex-direction:column;gap:16px")}>
                  <div style={st("block-size:30px;inline-size:min(280px,60%);border-radius:calc(var(--radius-control) - 1px);background:linear-gradient(90deg,var(--surface-3),var(--surface-2),var(--surface-3));background-size:200% 100%;animation:wh-shimmer 1.15s linear infinite")}></div>
                  {" "}
                  <div style={st("block-size:190px;border-radius:var(--radius-card);background:linear-gradient(90deg,var(--surface-3),var(--surface-2),var(--surface-3));background-size:200% 100%;animation:wh-shimmer 1.15s linear infinite")}></div>
                  {" "}
                  <div style={st("display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:14px")}>
                    <div style={st("block-size:120px;border-radius:calc(var(--radius-card) - 2px);background:linear-gradient(90deg,var(--surface-3),var(--surface-2),var(--surface-3));background-size:200% 100%;animation:wh-shimmer 1.15s linear infinite")}></div>
                    {" "}
                    <div style={st("block-size:120px;border-radius:calc(var(--radius-card) - 2px);background:linear-gradient(90deg,var(--surface-3),var(--surface-2),var(--surface-3));background-size:200% 100%;animation:wh-shimmer 1.15s linear infinite")}></div>
                    {" "}
                    <div style={st("block-size:120px;border-radius:calc(var(--radius-card) - 2px);background:linear-gradient(90deg,var(--surface-3),var(--surface-2),var(--surface-3));background-size:200% 100%;animation:wh-shimmer 1.15s linear infinite")}></div>
                  </div>
                </div>
              </>
            ) : null}
            {" "}
            {v.loadError ? (
              <>
                <div role="alert" style={st("display:flex;align-items:center;gap:10px;flex-wrap:wrap;padding:14px 16px;border-radius:calc(var(--radius-control) + 2px);background:var(--warn-soft);color:var(--warn);font-size:calc(var(--text-sm) + 0.5px);font-weight:var(--weight-bold);line-height:1.5")}>
                  <span data-icon="wifi-off" style={st("display:inline-flex;inline-size:17px;block-size:17px;flex:0 0 auto")}><Icon name={"wifi-off"} /></span>
                  {" "}
                  <span style={st("flex:1;min-inline-size:200px")}>
                    {tr("We could not reach the house just now.")}
                  </span>
                  {" "}
                  <button onClick={v.retryLoad} style={st("padding:8px 14px;border:1px solid var(--warn);border-radius:calc(var(--radius-control) - 1px);background:transparent;color:var(--warn);font-size:calc(var(--text-xs) + 0.5px);font-weight:var(--weight-bold);cursor:pointer")} className={fx("background:var(--surface)", null)}>
                    {tr("Try again")}
                  </button>
                </div>
              </>
            ) : null}
            {" "}
            {v.showHome ? (
              <>
                <section style={st("animation:wh-fade .22s ease-out")}>
                  <div style={st(`position:relative;border-radius:calc(var(--radius-card) + 4px);overflow:hidden;background:var(--wh-hero);padding:${v.heroPad};min-block-size:${v.heroH};display:flex;flex-direction:column;justify-content:flex-end`)}>
                    <span data-icon="bird" style={st("position:absolute;inset-block-start:-18px;inset-inline-end:-14px;inline-size:210px;block-size:210px;color:var(--wh-hero-bird);display:inline-flex")}><Icon name={"bird"} /></span>
                    {" "}
                    <span style={st("position:absolute;inset-block-end:14px;inset-inline-start:20px;font-family:var(--font-mono);font-size:calc(var(--text-2xs) - 0.5px);font-weight:var(--weight-semibold);letter-spacing:.06em;color:var(--wh-hero-mark)")}>
                      {v.heroMark}
                    </span>
                    {" "}
                    <div style={st("position:relative")}>
                      <h1 style={st(`margin:0;font-size:${v.heroSize};font-weight:var(--weight-heavy);letter-spacing:-.03em;line-height:1;color:var(--wh-on-picture)`)}>
                        {v.houseName}
                      </h1>
                      {" "}
                      <p style={st("margin:12px 0 30px;max-inline-size:44ch;font-size:calc(var(--text-base) + 0.5px);line-height:1.55;color:var(--wh-hero-line);text-wrap:pretty")}>
                        {v.heroLine}
                      </p>
                    </div>
                  </div>
                  {" "}
                  <div style={st("margin-block-start:-38px;position:relative;z-index:2;background:var(--surface);border:1px solid var(--border-strong);border-radius:var(--radius-card);box-shadow:var(--shadow-lift);padding:18px")}>
                    <div style={st("display:flex;align-items:baseline;justify-content:space-between;gap:12px;flex-wrap:wrap;margin-block-end:14px")}>
                      <h2 style={st("margin:0;font-size:var(--text-lg);font-weight:var(--weight-heavy);letter-spacing:-.01em")}>
                        {tr("When would you like to come?")}
                      </h2>
                      {" "}
                      <span style={st("font-size:calc(var(--text-xs) + 0.5px);color:var(--fg-subtle)")}>
                        {tr("Arrive from {from} · leave by {by}", { from: v.arriveFrom, by: v.leaveBy })}
                      </span>
                    </div>
                    {" "}
                    <div style={st(`display:grid;grid-template-columns:${v.searchCols};gap:12px;align-items:end`)}>
                      <label style={st("display:flex;flex-direction:column;gap:6px")}>
                        <span style={st("font-size:var(--text-xs);font-weight:var(--weight-bold);color:var(--fg-muted)")}>
                          {tr("Arriving")}
                        </span>
                        {" "}
                        <input id="s-arrive" type="date" value={v.sArrive ?? ""} min={v.minDate} onChange={v.onArrive} style={st("padding:10px 12px;border:1px solid var(--border-control);border-radius:var(--radius-control);background:var(--surface-2);font-size:calc(var(--text-sm) + 0.5px)")} />
                      </label>
                      {" "}
                      <label style={st("display:flex;flex-direction:column;gap:6px")}>
                        <span style={st("font-size:var(--text-xs);font-weight:var(--weight-bold);color:var(--fg-muted)")}>
                          {tr("Leaving")}
                        </span>
                        {" "}
                        <input type="date" value={v.sDepart ?? ""} min={v.minDepart} onChange={v.onDepart} style={st("padding:10px 12px;border:1px solid var(--border-control);border-radius:var(--radius-control);background:var(--surface-2);font-size:calc(var(--text-sm) + 0.5px)")} />
                      </label>
                      {" "}
                      <label style={st("display:flex;flex-direction:column;gap:6px")}>
                        <span style={st("font-size:var(--text-xs);font-weight:var(--weight-bold);color:var(--fg-muted)")}>
                          {tr("Guests")}
                        </span>
                        {" "}
                        <select value={v.sGuests} onChange={v.onGuests} style={st("padding:10px 12px;border:1px solid var(--border-control);border-radius:var(--radius-control);background:var(--surface-2);font-size:calc(var(--text-sm) + 0.5px);cursor:pointer")}>
                          {[1, 2, 3, 4].map((g) => (
                            <option key={g} value={String(g)}>
                              {tr("{n} guest|{n} guests", { n: g })}
                            </option>
                          ))}
                        </select>
                      </label>
                      {" "}
                      <button onClick={v.doSearch} disabled={v.searchBad} style={st(`padding:11px 20px;border:0;border-radius:var(--radius-control);background:${v.searchBtnBg};color:${v.searchBtnFg};font-size:var(--text-md);font-weight:var(--weight-bold);cursor:${v.searchCursor};transition:filter .14s`)} className={fx("filter:brightness(1.08)", "transform:scale(.97)")}>
                        {tr("See what is open")}
                      </button>
                    </div>
                    {" "}
                    <div style={st("display:flex;align-items:center;gap:14px;flex-wrap:wrap;margin-block-start:14px;padding-block-start:13px;border-block-start:1px solid var(--border)")}>
                      <span style={st("font-family:var(--font-mono);font-size:var(--text-md);font-weight:var(--weight-bold);padding:5px 11px;border-radius:calc(var(--radius-control) - 1px);background:var(--accent-soft);color:var(--accent)")}>
                        {v.searchNights}
                      </span>
                      {" "}
                      <span style={st("font-size:calc(var(--text-xs) + 0.5px);color:var(--fg-muted)")}>
                        {tr("A stay here runs from one night to {n}.", { n: v.maxNights })}
                      </span>
                    </div>
                    {" "}
                    <div style={st("display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-block-start:12px")}>
                      <span style={st("font-size:var(--text-2xs);font-weight:var(--weight-bold);letter-spacing:.06em;text-transform:uppercase;color:var(--fg-subtle)")}>
                        {v.openTonightLabel}
                      </span>
                      {" "}
                      {(v.openTonight ?? []).map((o: any, i_o: number) => (
                        <Fragment key={i_o}>
                          <span style={st(`display:flex;align-items:center;gap:7px;padding:5px 11px;border:1px solid var(--border);border-radius:var(--radius-pill);background:var(--surface-2);font-size:var(--text-xs);font-weight:var(--weight-semibold);color:${o.fg};opacity:${o.opacity}`)}>
                            <span style={st(`inline-size:8px;block-size:8px;border-radius:calc(var(--radius-chip) - 3px);background:${o.flat}`)}></span>
                            {o.name}{" "}
                            <span style={st("font-family:var(--font-mono);font-weight:var(--weight-bold)")}>
                              {o.count}
                            </span>
                          </span>
                        </Fragment>
                      ))}
                    </div>
                    {" "}
                    {v.searchMsgOn ? (
                      <>
                        <div style={st("display:flex;align-items:flex-start;gap:9px;margin-block-start:12px;padding:11px 13px;border-radius:calc(var(--radius-control) + 1px);background:var(--warn-soft);color:var(--warn);font-size:var(--text-sm);font-weight:var(--weight-semibold);line-height:1.5")}>
                          <span data-icon="info" style={st("display:inline-flex;inline-size:16px;block-size:16px;flex:0 0 auto;margin-block-start:1px")}><Icon name={"info"} /></span>
                          {v.searchMsg}
                        </div>
                      </>
                    ) : null}
                  </div>
                  {" "}
                  <div style={st(`display:grid;grid-template-columns:${v.triCols};gap:14px;margin-block-start:26px`)}>
                    <div style={st("background:var(--surface);border:1px solid var(--border);border-radius:calc(var(--radius-card) - 1px);padding:18px;transition:transform .16s,box-shadow .16s")} className={fx("transform:translateY(-3px);box-shadow:var(--shadow-lift)", null)}>
                      <span style={st("inline-size:34px;block-size:34px;border-radius:var(--radius-control);background:var(--surface-3);color:var(--fg-muted);display:grid;place-items:center")}>
                        <span data-icon="house" style={st("display:inline-flex;inline-size:18px;block-size:18px")}><Icon name={"house"} /></span>
                      </span>
                      {" "}
                      <h3 style={st("margin:13px 0 7px;font-size:calc(var(--text-base) + 0.5px);font-weight:var(--weight-heavy)")}>
                        {tr("The house")}
                      </h3>
                      {" "}
                      <p style={st("margin:0 0 12px;font-size:calc(var(--text-sm) + 0.5px);line-height:1.6;color:var(--fg-muted);text-wrap:pretty")}>
                        {v.houseLine}
                      </p>
                      {" "}
                      <div style={st("display:flex;flex-wrap:wrap;gap:6px")}>
                        {(v.typeChips ?? []).map((c: any, i_c: number) => (
                          <Fragment key={i_c}>
                            <span style={st("display:flex;align-items:center;gap:6px;font-size:calc(var(--text-2xs) + 0.5px);font-weight:var(--weight-bold);padding:4px 9px;border-radius:var(--radius-pill);background:var(--surface-2);border:1px solid var(--border-strong)")}>
                              <span style={st(`inline-size:9px;block-size:9px;border-radius:calc(var(--radius-chip) - 3px);background:${c.flat}`)}></span>
                              {c.label}
                            </span>
                          </Fragment>
                        ))}
                      </div>
                    </div>
                    {" "}
                    <div style={st("background:var(--surface);border:1px solid var(--border);border-radius:calc(var(--radius-card) - 1px);padding:18px;transition:transform .16s,box-shadow .16s")} className={fx("transform:translateY(-3px);box-shadow:var(--shadow-lift)", null)}>
                      <span style={st("inline-size:34px;block-size:34px;border-radius:var(--radius-control);background:var(--surface-3);color:var(--fg-muted);display:grid;place-items:center")}>
                        <span data-icon="sunrise" style={st("display:inline-flex;inline-size:18px;block-size:18px")}><Icon name={"sunrise"} /></span>
                      </span>
                      {" "}
                      <h3 style={st("margin:13px 0 7px;font-size:calc(var(--text-base) + 0.5px);font-weight:var(--weight-heavy)")}>
                        {tr("In the morning")}
                      </h3>
                      {" "}
                      <p style={st("margin:0 0 12px;font-size:calc(var(--text-sm) + 0.5px);line-height:1.6;color:var(--fg-muted);text-wrap:pretty")}>
                        {v.morningLine}
                      </p>
                      {" "}
                      <div style={st("font-size:var(--text-sm);color:var(--fg-subtle);line-height:1.6")}>
                        {trx("A proper breakfast in the dining room is {how} — add it when you reserve or later on.", { how: <strong style={st("color:var(--fg-muted);font-weight:var(--weight-bold)")}>{v.breakfastHow}</strong> })}
                      </div>
                    </div>
                    {" "}
                    <div style={st("background:var(--surface);border:1px solid var(--border);border-radius:calc(var(--radius-card) - 1px);overflow:hidden;transition:transform .16s,box-shadow .16s")} className={fx("transform:translateY(-3px);box-shadow:var(--shadow-lift)", null)}>
                      <div style={st("position:relative;block-size:118px;background:var(--wh-map)")}>
                        <span data-icon="map-pin" style={st("position:absolute;inset-block-start:-8px;inset-inline-end:6px;inline-size:104px;block-size:104px;color:var(--wh-map-pin);display:inline-flex")}><Icon name={"map-pin"} /></span>
                      </div>
                      {" "}
                      <div style={st("padding:16px 18px 18px")}>
                        <h3 style={st("margin:0 0 7px;font-size:calc(var(--text-base) + 0.5px);font-weight:var(--weight-heavy)")}>
                          {tr("Finding us")}
                        </h3>
                        {" "}
                        <p style={st("margin:0;font-size:calc(var(--text-sm) + 0.5px);line-height:1.6;color:var(--fg-muted);text-wrap:pretty")}>
                          {v.findingLine}
                        </p>
                      </div>
                    </div>
                  </div>
                </section>
              </>
            ) : null}
            {" "}
            {v.showRooms ? (
              <>
                <section style={st("animation:wh-fade .22s ease-out")}>
                  <h1 style={st(`margin:0;font-size:${v.h1Size};font-weight:var(--weight-heavy);letter-spacing:-.02em`)}>
                    {tr("The rooms")}
                  </h1>
                  {" "}
                  <p style={st("margin:8px 0 0;max-inline-size:64ch;font-size:calc(var(--text-md) + 0.5px);line-height:1.6;color:var(--fg-muted);text-wrap:pretty")}>
                    {v.roomsIntro}
                  </p>
                  {v.vatNote ? (
                    <p data-legal="vat-note" style={st("margin:6px 0 0;font-size:var(--text-sm);font-weight:var(--weight-semibold);color:var(--fg-muted)")}>
                      {v.vatNote}
                    </p>
                  ) : null}
                  {" "}
                  <div style={st("display:flex;flex-direction:column;gap:16px;margin-block-start:22px")}>
                    {(v.roomsList ?? []).map((r: any, i_r: number) => (
                      <Fragment key={i_r}>
                        <article style={st("background:var(--surface);border:1px solid var(--border);border-radius:var(--radius-card);overflow:hidden;transition:transform .16s,box-shadow .16s")} className={fx("transform:translateY(-3px);box-shadow:var(--shadow-lift)", null)}>
                          <div style={st(`display:grid;grid-template-columns:${v.roomsCols}`)}>
                            <div style={st(`position:relative;min-block-size:190px;background:${r.tint}`)}>
                              <span data-icon={r.icon} style={st("position:absolute;inset-block-start:50%;inset-inline:0;margin-inline:auto;transform:translateY(-50%);inline-size:96px;block-size:96px;color:var(--wh-room-icon);display:inline-flex")}><Icon name={r.icon} /></span>
                              {" "}
                              <span style={st("position:absolute;inset-block-end:10px;inset-inline-start:10px;font-family:var(--font-mono);font-size:calc(var(--text-2xs) - 1px);font-weight:var(--weight-semibold);letter-spacing:.05em;padding:3px 8px;border-radius:var(--radius-chip);background:var(--wh-tag-shade);color:var(--wh-tag-fg)")}>
                                {r.code}
                              </span>
                              {" "}
                              <span style={st("position:absolute;inset-block-start:10px;inset-inline-end:10px;font-family:var(--font-mono);font-size:calc(var(--text-2xs) - 1px);font-weight:var(--weight-semibold);padding:3px 8px;border-radius:var(--radius-chip);background:var(--wh-tag-shade);color:var(--wh-tag-fg)")}>
                                {r.count}
                              </span>
                            </div>
                            {" "}
                            <div style={st("padding:20px 22px")}>
                              <div style={st("display:flex;align-items:baseline;gap:10px;flex-wrap:wrap")}>
                                <h2 style={st("margin:0;font-size:calc(var(--text-xl) - 1px);font-weight:var(--weight-heavy);letter-spacing:-.02em")}>
                                  {r.name}
                                </h2>
                                {" "}
                                <span style={st("font-size:calc(var(--text-xs) + 0.5px);font-weight:var(--weight-semibold);color:var(--fg-subtle)")}>
                                  {r.sleeps}
                                </span>
                              </div>
                              {" "}
                              <p style={st("margin:9px 0 0;font-size:var(--text-md);line-height:1.65;color:var(--fg-muted);max-inline-size:60ch;text-wrap:pretty")}>
                                {r.long}
                              </p>
                              {" "}
                              <div style={st("display:flex;flex-wrap:wrap;gap:7px;margin-block-start:14px")}>
                                {(r.has ?? []).map((h: any, i_h: number) => (
                                  <Fragment key={i_h}>
                                    <span style={st("display:flex;align-items:center;gap:6px;padding:5px 10px;border:1px solid var(--border);border-radius:var(--radius-pill);background:var(--surface-2);font-size:var(--text-xs);font-weight:var(--weight-semibold);color:var(--fg-muted)")}>
                                      <span data-icon={h.icon} style={st("display:inline-flex;inline-size:13px;block-size:13px;color:var(--fg-subtle)")}><Icon name={h.icon} /></span>
                                      {h.label}
                                    </span>
                                  </Fragment>
                                ))}
                              </div>
                              {" "}
                              <div style={st("display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-block-start:14px;font-size:var(--text-xs);color:var(--fg-subtle)")}>
                                <span style={st("font-weight:var(--weight-semibold)")}>
                                  {r.floors}
                                </span>
                                {" "}
                                <span style={st("font-family:var(--font-mono);letter-spacing:.02em")}>
                                  {r.numbers}
                                </span>
                              </div>
                              {" "}
                              <div style={st("display:flex;align-items:flex-end;gap:16px;flex-wrap:wrap;margin-block-start:18px;padding-block-start:15px;border-block-start:1px solid var(--border)")}>
                                <div>
                                  <div style={st("font-size:calc(var(--text-xs) + 0.5px);font-weight:var(--weight-semibold);color:var(--fg-subtle)")}>
                                    {trx("from {price} a night", { price: <span style={st("font-family:var(--font-mono);font-size:var(--text-xl);font-weight:var(--weight-bold);letter-spacing:-.02em;color:var(--fg)")}>{r.from}</span> })}
                                  </div>
                                  {" "}
                                  <div style={st("font-size:var(--text-xs);color:var(--fg-subtle);margin-block-start:3px")}>
                                    {r.fromNote}
                                  </div>
                                </div>
                                {" "}
                                <div style={st("display:flex;align-items:center;gap:11px;margin-inline-start:auto")}>
                                  {r.hasOpenNote ? (
                                    <>
                                      <span style={st("font-family:var(--font-mono);font-size:var(--text-xs);font-weight:var(--weight-semibold);color:var(--fg-subtle)")}>
                                        {r.openNote}
                                      </span>
                                    </>
                                  ) : null}
                                  {" "}
                                  <button onClick={r.goType} style={st("padding:10px 17px;border:0;border-radius:var(--radius-control);background:var(--accent);color:var(--accent-fg);font-size:calc(var(--text-sm) + 0.5px);font-weight:var(--weight-bold);cursor:pointer;white-space:nowrap;transition:filter .14s")} className={fx("filter:brightness(1.08)", "transform:scale(.97)")}>
                                    {tr("Look at this room")}
                                  </button>
                                </div>
                              </div>
                            </div>
                          </div>
                        </article>
                      </Fragment>
                    ))}
                  </div>
                  {" "}
                  <div style={st("display:flex;align-items:center;gap:12px;flex-wrap:wrap;margin-block-start:20px;padding:16px 18px;background:var(--surface-2);border:1px solid var(--border);border-radius:calc(var(--radius-card) - 2px)")}>
                    <span style={st("font-size:calc(var(--text-sm) + 0.5px);color:var(--fg-muted)")}>
                      {v.roomsSearchLine}
                    </span>
                    {" "}
                    <button onClick={v.goSearch} style={st("margin-inline-start:auto;display:flex;align-items:center;gap:7px;padding:9px 15px;border:1px solid var(--border-strong);border-radius:var(--radius-control);background:var(--surface);font-size:var(--text-sm);font-weight:var(--weight-bold);cursor:pointer")} className={fx("filter:brightness(.97)", null)}>
                      <span data-icon="calendar-search" style={st("display:inline-flex;inline-size:14px;block-size:14px")}><Icon name={"calendar-search"} /></span>
                      {tr("Search your dates")}
                    </button>
                  </div>
                </section>
              </>
            ) : null}
            {" "}
            {v.showFind ? (
              <>
                <section style={st("animation:wh-fade .22s ease-out;max-inline-size:860px;margin-inline:auto")}>
                  <div style={st("position:relative;border-radius:calc(var(--radius-card) + 2px);overflow:hidden;min-block-size:170px;background:var(--wh-map);padding:24px 26px;display:flex;flex-direction:column;justify-content:flex-end")}>
                    <span data-icon="map-pin" style={st("position:absolute;inset-block-start:-14px;inset-inline-end:8px;inline-size:150px;block-size:150px;color:var(--wh-find-pin);display:inline-flex")}><Icon name={"map-pin"} /></span>
                    {" "}
                    <div style={st("position:relative")}>
                      <h1 style={st("margin:0;font-size:calc(var(--text-2xs) + 0.5px);font-weight:var(--weight-bold);letter-spacing:.08em;text-transform:uppercase;color:var(--wh-find-label)")}>
                        {tr("Find us")}
                      </h1>
                      {" "}
                      <div style={st("font-size:calc(var(--text-2xl) + 2px);font-weight:var(--weight-heavy);letter-spacing:-.02em;color:var(--wh-on-picture);margin-block-start:6px")}>
                        {v.address}
                      </div>
                    </div>
                  </div>
                  {" "}
                  <div style={st(`display:grid;grid-template-columns:${v.triCols};gap:14px;margin-block-start:16px`)}>
                    <div style={st("background:var(--surface);border:1px solid var(--border);border-radius:calc(var(--radius-card) - 1px);padding:18px;transition:transform .16s,box-shadow .16s")} className={fx("transform:translateY(-3px);box-shadow:var(--shadow-lift)", null)}>
                      <span style={st("inline-size:34px;block-size:34px;border-radius:var(--radius-control);background:var(--surface-3);color:var(--fg-muted);display:grid;place-items:center")}>
                        <span data-icon="train-front" style={st("display:inline-flex;inline-size:18px;block-size:18px")}><Icon name={"train-front"} /></span>
                      </span>
                      {" "}
                      <h3 style={st("margin:13px 0 7px;font-size:calc(var(--text-base) + 0.5px);font-weight:var(--weight-heavy)")}>
                        {tr("By train")}
                      </h3>
                      {" "}
                      <p style={st("margin:0;font-size:calc(var(--text-sm) + 0.5px);line-height:1.6;color:var(--fg-muted);text-wrap:pretty")}>
                        {v.trainLine}
                      </p>
                    </div>
                    {" "}
                    <div style={st("background:var(--surface);border:1px solid var(--border);border-radius:calc(var(--radius-card) - 1px);padding:18px;transition:transform .16s,box-shadow .16s")} className={fx("transform:translateY(-3px);box-shadow:var(--shadow-lift)", null)}>
                      <span style={st("inline-size:34px;block-size:34px;border-radius:var(--radius-control);background:var(--surface-3);color:var(--fg-muted);display:grid;place-items:center")}>
                        <span data-icon="car-front" style={st("display:inline-flex;inline-size:18px;block-size:18px")}><Icon name={"car-front"} /></span>
                      </span>
                      {" "}
                      <h3 style={st("margin:13px 0 7px;font-size:calc(var(--text-base) + 0.5px);font-weight:var(--weight-heavy)")}>
                        {tr("By car")}
                      </h3>
                      {" "}
                      <p style={st("margin:0;font-size:calc(var(--text-sm) + 0.5px);line-height:1.6;color:var(--fg-muted);text-wrap:pretty")}>
                        {v.carLine}
                      </p>
                    </div>
                    {" "}
                    <div style={st("background:var(--surface);border:1px solid var(--border);border-radius:calc(var(--radius-card) - 1px);padding:18px;transition:transform .16s,box-shadow .16s")} className={fx("transform:translateY(-3px);box-shadow:var(--shadow-lift)", null)}>
                      <span style={st("inline-size:34px;block-size:34px;border-radius:var(--radius-control);background:var(--surface-3);color:var(--fg-muted);display:grid;place-items:center")}>
                        <span data-icon="footprints" style={st("display:inline-flex;inline-size:18px;block-size:18px")}><Icon name={"footprints"} /></span>
                      </span>
                      {" "}
                      <h3 style={st("margin:13px 0 7px;font-size:calc(var(--text-base) + 0.5px);font-weight:var(--weight-heavy)")}>
                        {tr("On foot")}
                      </h3>
                      {" "}
                      <p style={st("margin:0;font-size:calc(var(--text-sm) + 0.5px);line-height:1.6;color:var(--fg-muted);text-wrap:pretty")}>
                        {v.footLine2}
                      </p>
                    </div>
                  </div>
                  {" "}
                  <div style={st("margin-block-start:16px;background:var(--surface);border:1px solid var(--border);border-radius:calc(var(--radius-card) - 1px);overflow:hidden")}>
                    <div style={st("padding:16px 20px;border-block-end:1px solid var(--border)")}>
                      <h2 style={st("margin:0;font-size:calc(var(--text-base) + 0.5px);font-weight:var(--weight-heavy)")}>
                        {tr("The day, roughly")}
                      </h2>
                    </div>
                    {" "}
                    <div style={st(`display:grid;grid-template-columns:${v.triCols}`)}>
                      <div style={st("padding:16px 20px;border-inline-end:1px solid var(--border)")}>
                        <div style={st("font-size:calc(var(--text-2xs) + 0.5px);font-weight:var(--weight-bold);letter-spacing:.06em;text-transform:uppercase;color:var(--fg-subtle)")}>
                          {tr("Arrive")}
                        </div>
                        {" "}
                        <div style={st("font-family:var(--font-mono);font-size:var(--text-lg);font-weight:var(--weight-bold);margin-block-start:6px")}>
                          {tr("from {time}", { time: v.arriveFrom })}
                        </div>
                        {" "}
                        <div style={st("font-size:var(--text-sm);color:var(--fg-muted);margin-block-start:4px")}>
                          {tr("Earlier is usually fine — leave your bags with us.")}
                        </div>
                      </div>
                      {" "}
                      <div style={st("padding:16px 20px;border-inline-end:1px solid var(--border)")}>
                        <div style={st("font-size:calc(var(--text-2xs) + 0.5px);font-weight:var(--weight-bold);letter-spacing:.06em;text-transform:uppercase;color:var(--fg-subtle)")}>
                          {tr("Leave")}
                        </div>
                        {" "}
                        <div style={st("font-family:var(--font-mono);font-size:var(--text-lg);font-weight:var(--weight-bold);margin-block-start:6px")}>
                          {tr("by {time}", { time: v.leaveBy })}
                        </div>
                        {" "}
                        <div style={st("font-size:var(--text-sm);color:var(--fg-muted);margin-block-start:4px")}>
                          {v.lateLine}
                        </div>
                      </div>
                      {" "}
                      <div style={st("padding:16px 20px")}>
                        <div style={st("font-size:calc(var(--text-2xs) + 0.5px);font-weight:var(--weight-bold);letter-spacing:.06em;text-transform:uppercase;color:var(--fg-subtle)")}>
                          {tr("The morning")}
                        </div>
                        {" "}
                        <div style={st("font-family:var(--font-mono);font-size:var(--text-lg);font-weight:var(--weight-bold);margin-block-start:6px")}>
                          {v.breakfastHours}
                        </div>
                        {" "}
                        <div style={st("font-size:var(--text-sm);color:var(--fg-muted);margin-block-start:4px")}>
                          {v.morningLine}
                        </div>
                      </div>
                    </div>
                    {" "}
                    <div style={st("padding:16px 20px;border-block-start:1px solid var(--border);background:var(--surface-2);display:flex;flex-wrap:wrap;gap:10px")}>
                      {(v.notes ?? []).map((n: any, i_n: number) => (
                        <Fragment key={i_n}>
                          <span style={st("display:flex;align-items:center;gap:7px;padding:6px 12px;border:1px solid var(--border);border-radius:var(--radius-pill);background:var(--surface);font-size:calc(var(--text-xs) + 0.5px);font-weight:var(--weight-semibold);color:var(--fg-muted)")}>
                            <span data-icon={n.icon} style={st("display:inline-flex;inline-size:14px;block-size:14px;color:var(--fg-subtle)")}><Icon name={n.icon} /></span>
                            {n.text}
                          </span>
                          {" "}
                        </Fragment>
                      ))}
                      <span style={st("display:flex;align-items:center;gap:7px;padding:6px 12px;border:1px solid var(--border);border-radius:var(--radius-pill);background:var(--surface);font-size:calc(var(--text-xs) + 0.5px);font-weight:var(--weight-semibold);color:var(--fg-muted)")}>
                        <span data-icon="phone" style={st("display:inline-flex;inline-size:14px;block-size:14px;color:var(--fg-subtle)")}><Icon name={"phone"} /></span>
                        <a href={v.telHref} style={st("font-family:var(--font-mono);color:var(--fg-muted)")}>
                          {v.phone}
                        </a>
                      </span>
                    </div>
                  </div>
                  {" "}
                  <div style={st("display:flex;align-items:center;gap:12px;flex-wrap:wrap;margin-block-start:16px")}>
                    <button onClick={v.goSearchFocus} style={st("padding:11px 18px;border:0;border-radius:var(--radius-control);background:var(--accent);color:var(--accent-fg);font-size:calc(var(--text-sm) + 0.5px);font-weight:var(--weight-bold);cursor:pointer;transition:filter .14s")} className={fx("filter:brightness(1.08)", "transform:scale(.97)")}>
                      {tr("See what is open")}
                    </button>
                    {" "}
                    <button onClick={v.goRooms} style={st("padding:11px 18px;border:1px solid var(--border-strong);border-radius:var(--radius-control);background:var(--surface);font-size:calc(var(--text-sm) + 0.5px);font-weight:var(--weight-bold);cursor:pointer")} className={fx("filter:brightness(.97)", null)}>
                      {tr("Look at the rooms")}
                    </button>
                  </div>
                </section>
              </>
            ) : null}
            {" "}
            {v.showResults ? (
              <>
                <section style={st("animation:wh-fade .22s ease-out")}>
                  <div style={st("display:flex;align-items:flex-end;justify-content:space-between;gap:16px;flex-wrap:wrap;margin-block-end:6px")}>
                    <div>
                      <h1 style={st(`margin:0;font-size:${v.h1Size};font-weight:var(--weight-heavy);letter-spacing:-.02em`)}>
                        {tr("What is open")}
                      </h1>
                      {" "}
                      <div style={st("margin-block-start:6px;font-size:var(--text-md);color:var(--fg-muted)")}>
                        <span style={st("font-family:var(--app-font-mono);font-weight:var(--weight-semibold);color:var(--fg)")}>
                          {v.resRange}
                        </span>
                        {" · "}{v.resNights}{" · "}{v.resGuests}
                      </div>
                      {v.vatNote ? (
                        <div data-legal="vat-note" style={st("margin-block-start:4px;font-size:calc(var(--text-xs) + 0.5px);font-weight:var(--weight-semibold);color:var(--fg-subtle)")}>
                          {v.vatNote}
                        </div>
                      ) : null}
                    </div>
                    {" "}
                    <button onClick={v.goHome} style={st("display:flex;align-items:center;gap:7px;padding:9px 14px;border:1px solid var(--border-strong);border-radius:var(--radius-control);background:var(--surface);font-size:var(--text-sm);font-weight:var(--weight-bold);cursor:pointer")} className={fx("background:var(--surface-2)", null)}>
                      <span data-icon="calendar-days" style={st("display:inline-flex;inline-size:15px;block-size:15px")}><Icon name={"calendar-days"} /></span>
                      {tr("Change the dates")}
                    </button>
                  </div>
                  {" "}
                  {v.satRuleOn ? (
                    <>
                      <div style={st("display:flex;align-items:flex-start;gap:9px;margin-block-start:14px;padding:12px 14px;border-radius:calc(var(--radius-control) + 2px);background:var(--warn-soft);color:var(--warn);font-size:calc(var(--text-sm) + 0.5px);font-weight:var(--weight-semibold);line-height:1.5")}>
                        <span data-icon="info" style={st("display:inline-flex;inline-size:16px;block-size:16px;flex:0 0 auto;margin-block-start:1px")}><Icon name={"info"} /></span>
                        <span style={st("flex:1;min-inline-size:0")}>
                          {tr("A Saturday arrival needs at least two nights — we would rather you had the whole weekend.")}
                        </span>
                        <button onClick={v.satFixGo} style={st("flex:0 0 auto;padding:6px 11px;border:1px solid var(--warn);border-radius:calc(var(--radius-control) - 1px);background:transparent;color:var(--warn);font-size:calc(var(--text-xs) + 0.5px);font-weight:var(--weight-bold);cursor:pointer;white-space:nowrap")} className={fx("background:var(--surface)", null)}>
                          {tr("Try leaving on {day}", { day: v.satFix })}
                        </button>
                      </div>
                    </>
                  ) : null}
                  {" "}
                  {v.lenRuleOn ? (
                    <>
                      <div style={st("display:flex;align-items:flex-start;gap:9px;margin-block-start:14px;padding:12px 14px;border-radius:calc(var(--radius-control) + 2px);background:var(--warn-soft);color:var(--warn);font-size:calc(var(--text-sm) + 0.5px);font-weight:var(--weight-semibold);line-height:1.5")}>
                        <span data-icon="info" style={st("display:inline-flex;inline-size:16px;block-size:16px;flex:0 0 auto;margin-block-start:1px")}><Icon name={"info"} /></span>
                        {v.lenRuleMsg}
                      </div>
                    </>
                  ) : null}
                  {" "}
                  {v.houseDownOn ? (
                    <>
                      <div role="alert" style={st("display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-block-start:14px;padding:14px 16px;border-radius:calc(var(--radius-control) + 2px);background:var(--warn-soft);color:var(--warn);font-size:calc(var(--text-sm) + 0.5px);font-weight:var(--weight-bold);line-height:1.5")}>
                        <span data-icon="wifi-off" style={st("display:inline-flex;inline-size:17px;block-size:17px;flex:0 0 auto")}><Icon name={"wifi-off"} /></span>
                        {" "}
                        <span style={st("flex:1;min-inline-size:200px")}>
                          {tr("We could not reach the house just now.")}
                        </span>
                        {" "}
                        <button onClick={v.retryHouse} style={st("padding:8px 14px;border:1px solid var(--warn);border-radius:calc(var(--radius-control) - 1px);background:transparent;color:var(--warn);font-size:calc(var(--text-xs) + 0.5px);font-weight:var(--weight-bold);cursor:pointer")} className={fx("background:var(--surface)", null)}>
                          {tr("Try again")}
                        </button>
                      </div>
                    </>
                  ) : null}
                  {" "}
                  {v.rangeSum.on ? (
                    <>
                      <div style={st("display:flex;flex-wrap:wrap;gap:10px;margin-block-start:14px;padding:13px 16px;background:var(--surface);border:1px solid var(--border);border-radius:calc(var(--radius-control) + 3px);align-items:center")}>
                        <span style={st("font-family:var(--app-font-mono);font-size:var(--text-sm);font-weight:var(--weight-bold);padding:4px 10px;border-radius:calc(var(--radius-chip) + 2px);background:var(--surface-3)")}>
                          {v.rangeSum.nights}
                        </span>
                        {" "}
                        <span style={st("font-size:calc(var(--text-xs) + 0.5px);font-weight:var(--weight-semibold);color:var(--fg-muted)")}>
                          {v.rangeSum.kinds}
                        </span>
                        {" "}
                        {v.rangeSum.bandOn ? (
                          <>
                            <span style={st("font-size:calc(var(--text-xs) + 0.5px);color:var(--fg-subtle)")}>
                              {tr("Nightly rates")}{" "}
                              <span style={st("font-family:var(--app-font-mono);font-weight:var(--weight-bold);color:var(--fg)")}>
                                {v.rangeSum.band}
                              </span>
                            </span>
                          </>
                        ) : null}
                        {" "}
                        <span style={st("flex-basis:100%;font-size:var(--text-xs);color:var(--fg-subtle);text-wrap:pretty")}>
                          {v.rangeSum.weekendNote}
                        </span>
                      </div>
                    </>
                  ) : null}
                  {" "}
                  {v.noneFits.on ? (
                    <>
                      <div role="status" style={st("margin-block-start:18px;padding:20px;border-radius:var(--radius-card);background:var(--surface);border:1px solid var(--border-strong)")}>
                        <div style={st("display:flex;align-items:center;gap:9px;font-size:calc(var(--text-base) + 1px);font-weight:var(--weight-heavy);letter-spacing:-.01em")}>
                          <span data-icon="calendar-x" style={st("display:inline-flex;inline-size:18px;block-size:18px;color:var(--fg-muted)")}><Icon name={"calendar-x"} /></span>
                          {v.noneFits.title}
                        </div>
                        {v.noneFits.twoOn ? (
                          <p style={st("margin:9px 0 0;font-size:calc(var(--text-sm) + 0.5px);line-height:1.6;color:var(--fg-muted);text-wrap:pretty")}>
                            {v.noneFits.twoLine}
                          </p>
                        ) : null}
                        {" "}
                        {v.noneFits.hasEarliest ? (
                          <>
                            <p style={st("margin:9px 0 0;font-size:calc(var(--text-sm) + 0.5px);line-height:1.6;color:var(--fg-muted)")}>
                              {trx("The earliest we could take you for {nights} is {day}.", { nights: v.noneFits.nights, day: <span style={st("font-family:var(--app-font-mono);font-weight:var(--weight-bold);color:var(--fg)")}>{v.noneFits.earliest}</span> })}
                            </p>
                          </>
                        ) : null}
                        {" "}
                        {v.noneFits.noEarliest ? (
                          <>
                            <p style={st("margin:9px 0 0;font-size:calc(var(--text-sm) + 0.5px);line-height:1.6;color:var(--fg-muted)")}>
                              {trx("Nothing in the next six weeks. Ring us on {phone} and we will see what we can do.", { phone: <a href={v.telHref} style={st("font-family:var(--app-font-mono)")}>{v.phone}</a> })}
                            </p>
                          </>
                        ) : null}
                        {" "}
                        <div style={st("display:flex;gap:9px;flex-wrap:wrap;margin-block-start:14px")}>
                          {v.noneFits.twoOn ? (
                            <button onClick={v.noneFits.reserveTwo} style={st("display:flex;align-items:center;gap:7px;padding:10px 16px;border:0;border-radius:var(--radius-control);background:var(--accent);color:var(--accent-fg);font-size:var(--text-sm);font-weight:var(--weight-bold);cursor:pointer")} className={fx("filter:brightness(1.08)", null)}>
                              <span data-icon="bed-double" style={st("display:inline-flex;inline-size:14px;block-size:14px")}><Icon name={"bed-double"} /></span>
                              {tr("Reserve two rooms")}
                            </button>
                          ) : null}
                          {v.noneFits.hasEarliest ? (
                            <>
                              <button onClick={v.noneFits.goEarliest} style={st("display:flex;align-items:center;gap:7px;padding:10px 16px;border:0;border-radius:var(--radius-control);background:var(--accent);color:var(--accent-fg);font-size:var(--text-sm);font-weight:var(--weight-bold);cursor:pointer")} className={fx("filter:brightness(1.08)", null)}>
                                <span data-icon="arrow-right" style={st("display:inline-flex;inline-size:14px;block-size:14px")}><Icon name={"arrow-right"} /></span>
                                {tr("Move the dates")}
                              </button>
                            </>
                          ) : null}
                          {" "}
                          <a href={v.telHref} style={st("display:flex;align-items:center;gap:7px;padding:10px 16px;border:1px solid var(--border-strong);border-radius:var(--radius-control);background:var(--surface);color:var(--fg);font-size:var(--text-sm);font-weight:var(--weight-bold);text-decoration:none")} className={fx("background:var(--surface-2)", null)}>
                            <span data-icon="phone" style={st("display:inline-flex;inline-size:14px;block-size:14px")}><Icon name={"phone"} /></span>
                            <span>{trx("Ring us on {phone}", { phone: <span style={st("font-family:var(--app-font-mono)")}>{v.phone}</span> })}</span>
                          </a>
                        </div>
                      </div>
                    </>
                  ) : null}
                  {" "}
                  <div style={st("display:flex;flex-direction:column;gap:14px;margin-block-start:18px")}>
                    {(v.offers ?? []).map((o: any, i_o: number) => (
                      <Fragment key={i_o}>
                        <article style={st(`background:var(--surface);border:1px solid ${o.border};border-radius:var(--radius-card);overflow:hidden;transition:transform .16s,box-shadow .16s`)} className={fx("transform:translateY(-3px);box-shadow:var(--shadow-lift)", null)}>
                          <div style={st(`display:grid;grid-template-columns:${o.cols}`)}>
                            <div style={st(`position:relative;min-block-size:${o.tileH};background:${o.tint};opacity:${o.tileOpacity}`)}>
                              <span data-icon={o.icon} style={st("position:absolute;inset-block-start:50%;inset-inline:0;margin-inline:auto;transform:translateY(-50%);inline-size:88px;block-size:88px;color:var(--wh-type-icon);display:inline-flex")}><Icon name={o.icon} /></span>
                              {" "}
                              <span style={st("position:absolute;inset-block-end:10px;inset-inline-start:10px;font-family:var(--app-font-mono);font-size:calc(var(--text-2xs) - 1px);font-weight:var(--weight-semibold);letter-spacing:.05em;padding:3px 8px;border-radius:var(--radius-chip);background:var(--wh-tag-glass);color:var(--wh-tag-fg)")}>
                                {o.chip}
                              </span>
                              {" "}
                              {o.hasLeft ? (
                                <>
                                  <span style={st(`position:absolute;inset-block-start:10px;inset-inline-end:10px;font-size:calc(var(--text-2xs) - 0.5px);font-weight:var(--weight-bold);padding:4px 9px;border-radius:var(--radius-pill);background:${o.leftBg};color:${o.leftFg};white-space:nowrap`)}>
                                    {o.leftText}
                                  </span>
                                </>
                              ) : null}
                            </div>
                            {" "}
                            <div style={st("padding:18px 20px")}>
                              <div style={st("display:flex;align-items:flex-start;justify-content:space-between;gap:18px;flex-wrap:wrap")}>
                                <div style={st("min-inline-size:0;flex:1 1 260px")}>
                                  <h2 style={st("margin:0;font-size:calc(var(--text-lg) + 0.5px);font-weight:var(--weight-heavy);letter-spacing:-.015em")}>
                                    {o.name}
                                  </h2>
                                  {" "}
                                  <div style={st("margin-block-start:4px;font-size:calc(var(--text-xs) + 0.5px);color:var(--fg-subtle);font-weight:var(--weight-semibold)")}>
                                    {o.sleeps}
                                  </div>
                                  {" "}
                                  <p style={st("margin:9px 0 0;font-size:calc(var(--text-sm) + 0.5px);line-height:1.6;color:var(--fg-muted);max-inline-size:52ch;text-wrap:pretty")}>
                                    {o.line}
                                  </p>
                                </div>
                                {" "}
                                {o.open ? (
                                  <>
                                    <div style={st("text-align:end;flex:0 0 auto")}>
                                      <div style={st("font-family:var(--app-font-mono);font-size:var(--text-xl);font-weight:var(--weight-bold);letter-spacing:-.02em")}>
                                        {o.rateFrom}
                                      </div>
                                      {" "}
                                      <div style={st("font-size:calc(var(--text-2xs) + 0.5px);color:var(--fg-subtle);margin-block-start:2px")}>
                                        {tr("a night, before taxes")}
                                      </div>
                                      {" "}
                                      <div style={st("margin-block-start:10px;padding-block-start:9px;border-block-start:1px solid var(--border)")}>
                                        <div style={st("font-family:var(--app-font-mono);font-size:calc(var(--text-base) + 0.5px);font-weight:var(--weight-bold)")}>
                                          {o.total}
                                        </div>
                                        {" "}
                                        <div style={st("font-size:calc(var(--text-2xs) + 0.5px);color:var(--fg-subtle);margin-block-start:1px")}>
                                          {tr("{nights}, all in", { nights: o.nightsLabel })}
                                        </div>
                                      </div>
                                    </div>
                                  </>
                                ) : null}
                              </div>
                              {" "}
                              {o.open ? (
                                <>
                                  <div style={st("margin-block-start:16px")}>
                                    <button onClick={o.toggleRates} style={st("display:flex;align-items:center;gap:7px;padding:7px 11px;border:1px solid var(--border-strong);border-radius:calc(var(--radius-control) - 1px);background:var(--surface-2);font-size:calc(var(--text-xs) + 0.5px);font-weight:var(--weight-bold);color:var(--fg-muted);cursor:pointer")} className={fx("background:var(--surface-3)", null)}>
                                      <span data-icon={o.ratesIcon} style={st("display:inline-flex;inline-size:14px;block-size:14px")}><Icon name={o.ratesIcon} /></span>
                                      {o.ratesLabel}
                                    </button>
                                    {" "}
                                    {o.ratesOpen ? (
                                      <>
                                        <div style={st("margin-block-start:12px;border:1px solid var(--border);border-radius:calc(var(--radius-control) + 2px);background:var(--surface-2);padding:6px 14px;animation:wh-fade .16s ease-out")}>
                                          {(o.nights ?? []).map((n: any, i_n: number) => (
                                            <Fragment key={i_n}>
                                              <div style={st("display:flex;align-items:center;gap:10px;padding:8px 0;border-block-end:1px solid var(--border)")}>
                                                <span style={st("font-family:var(--app-font-mono);font-size:calc(var(--text-xs) + 0.5px);color:var(--fg-muted);min-inline-size:96px")}>
                                                  {n.date}
                                                </span>
                                                {" "}
                                                {n.hasTags ? (
                                                  <>
                                                    <span style={st("font-size:calc(var(--text-2xs) - 0.5px);font-weight:var(--weight-bold);padding:2px 7px;border-radius:var(--radius-pill);background:var(--surface-3);color:var(--fg-subtle)")}>
                                                      {n.tags}
                                                    </span>
                                                  </>
                                                ) : null}
                                                {" "}
                                                <span style={st("margin-inline-start:auto;font-family:var(--app-font-mono);font-size:var(--text-sm);font-weight:var(--weight-semibold)")}>
                                                  {n.rate}
                                                </span>
                                              </div>
                                            </Fragment>
                                          ))}
                                          {" "}
                                          <div style={st("display:flex;align-items:center;gap:10px;padding:8px 0;border-block-end:1px solid var(--border)")}>
                                            <span style={st("font-size:calc(var(--text-xs) + 0.5px);font-weight:var(--weight-bold);color:var(--fg-muted)")}>
                                              {o.nightsLabel}
                                            </span>
                                            {" "}
                                            <span style={st("margin-inline-start:auto;font-family:var(--app-font-mono);font-size:var(--text-sm);font-weight:var(--weight-semibold)")}>
                                              {o.subtotal}
                                            </span>
                                          </div>
                                          {" "}
                                          {!o.vatIn ? (
                                          <div style={st("display:flex;align-items:center;gap:10px;padding:8px 0;border-block-end:1px solid var(--border)")}>
                                            <span style={st("font-size:calc(var(--text-xs) + 0.5px);color:var(--fg-muted)")}>
                                              {v.taxLabel}
                                            </span>
                                            {" "}
                                            <span style={st("margin-inline-start:auto;font-family:var(--app-font-mono);font-size:var(--text-sm);font-weight:var(--weight-semibold)")}>
                                              {o.tax}
                                            </span>
                                          </div>
                                          ) : null}
                                          {" "}
                                          <div style={st("display:flex;align-items:center;gap:10px;padding:10px 0")}>
                                            <span style={st("font-size:var(--text-sm);font-weight:var(--weight-heavy)")}>
                                              {tr("What you would pay")}
                                            </span>
                                            {" "}
                                            <span style={st("margin-inline-start:auto;font-family:var(--app-font-mono);font-size:var(--text-base);font-weight:var(--weight-bold)")}>
                                              {o.total}
                                            </span>
                                          </div>
                                          {o.vatIn ? (
                                            <div data-legal="vat-inside" style={st("display:flex;align-items:center;gap:10px;padding:0 0 8px")}>
                                              <span style={st("font-size:var(--text-xs);color:var(--fg-subtle)")}>
                                                {o.inclLabel}
                                              </span>
                                              {" "}
                                              <span style={st("margin-inline-start:auto;font-family:var(--app-font-mono);font-size:calc(var(--text-xs) + 0.5px);color:var(--fg-subtle)")}>
                                                {o.tax}
                                              </span>
                                            </div>
                                          ) : null}
                                        </div>
                                      </>
                                    ) : null}
                                  </div>
                                  {" "}
                                  <div style={st("display:flex;align-items:center;gap:12px;flex-wrap:wrap;margin-block-start:16px")}>
                                    <button onClick={o.goType} style={st("padding:10px 18px;border:0;border-radius:var(--radius-control);background:var(--accent);color:var(--accent-fg);font-size:calc(var(--text-sm) + 0.5px);font-weight:var(--weight-bold);cursor:pointer;transition:filter .14s")} className={fx("filter:brightness(1.08)", "transform:scale(.97)")}>
                                      {tr("Look at this room")}
                                    </button>
                                    {" "}
                                    <span style={st("font-size:calc(var(--text-xs) + 0.5px);color:var(--fg-subtle)")}>
                                      {v.cancelLine}
                                    </span>
                                  </div>
                                </>
                              ) : null}
                              {" "}
                              {o.soldOut ? (
                                <>
                                  <div style={st("margin-block-start:14px;padding:14px;border-radius:calc(var(--radius-control) + 2px);background:var(--surface-2);border:1px solid var(--border)")}>
                                    <div style={st("display:flex;align-items:center;gap:8px;font-size:calc(var(--text-sm) + 0.5px);font-weight:var(--weight-bold);color:var(--fg-muted)")}>
                                      <span data-icon="calendar-x" style={st("display:inline-flex;inline-size:16px;block-size:16px")}><Icon name={"calendar-x"} /></span>
                                      {tr("Nothing open for these dates")}
                                    </div>
                                    {" "}
                                    {o.hasEarliest ? (
                                      <>
                                        <p style={st("margin:8px 0 12px;font-size:var(--text-sm);line-height:1.6;color:var(--fg-subtle)")}>
                                          {trx("The earliest we could take you for {nights} is {day}.", { nights: o.nightsLabel, day: <span style={st("font-family:var(--app-font-mono);color:var(--fg-muted);font-weight:var(--weight-semibold)")}>{o.earliest}</span> })}
                                        </p>
                                        {" "}
                                        <button onClick={o.goEarliest} style={st("display:flex;align-items:center;gap:7px;padding:9px 15px;border:1px solid var(--accent);border-radius:var(--radius-control);background:transparent;color:var(--accent);font-size:var(--text-sm);font-weight:var(--weight-bold);cursor:pointer")} className={fx("background:var(--accent-soft)", null)}>
                                          <span data-icon="arrow-right" style={st("display:inline-flex;inline-size:14px;block-size:14px")}><Icon name={"arrow-right"} /></span>
                                          {tr("Move the dates to {day}", { day: o.earliest })}
                                        </button>
                                      </>
                                    ) : null}
                                    {" "}
                                    {o.noEarliest ? (
                                      <>
                                        <p style={st("margin:8px 0 0;font-size:var(--text-sm);line-height:1.6;color:var(--fg-subtle)")}>
                                          {trx("Nothing in the next six weeks. Ring us on {phone} and we will see what we can do.", { phone: <a href={v.telHref} style={st("font-family:var(--app-font-mono)")}>{v.phone}</a> })}
                                        </p>
                                      </>
                                    ) : null}
                                  </div>
                                </>
                              ) : null}
                            </div>
                          </div>
                        </article>
                      </Fragment>
                    ))}
                  </div>
                </section>
              </>
            ) : null}
            {" "}
            {v.showType ? (
              <>
                <section style={st("animation:wh-fade .22s ease-out")}>
                  <button onClick={v.rt.back} style={st("display:flex;align-items:center;gap:7px;padding:7px 11px;margin-block-end:16px;border:1px solid var(--border-strong);border-radius:calc(var(--radius-control) - 1px);background:var(--surface);font-size:calc(var(--text-xs) + 0.5px);font-weight:var(--weight-bold);color:var(--fg-muted);cursor:pointer")} className={fx("background:var(--surface-2)", null)}>
                    <span data-icon="arrow-left" style={st("display:inline-flex;inline-size:14px;block-size:14px")}><Icon name={"arrow-left"} /></span>
                    {v.rt.backLabel}
                  </button>
                  {" "}
                  <div style={st(`display:grid;grid-template-columns:${v.rt.cols};gap:22px;align-items:start`)}>
                    <div>
                      <div style={st(`position:relative;border-radius:calc(var(--radius-card) + 2px);overflow:hidden;min-block-size:250px;background:${v.rt.tint}`)}>
                        <span data-icon={v.rt.icon} style={st("position:absolute;inset-block-start:50%;inset-inline:0;margin-inline:auto;transform:translateY(-50%);inline-size:140px;block-size:140px;color:var(--wh-room-icon);display:inline-flex")}><Icon name={v.rt.icon} /></span>
                        {" "}
                        <span style={st("position:absolute;inset-block-end:12px;inset-inline-start:12px;font-family:var(--app-font-mono);font-size:calc(var(--text-2xs) - 0.5px);font-weight:var(--weight-semibold);letter-spacing:.05em;padding:4px 9px;border-radius:calc(var(--radius-chip) + 1px);background:var(--wh-tag-glass);color:var(--wh-tag-fg)")}>
                          {v.rt.chip}
                        </span>
                        {" "}
                        {v.rt.hasLeft ? (
                          <>
                            <span style={st(`position:absolute;inset-block-start:12px;inset-inline-end:12px;font-size:var(--text-2xs);font-weight:var(--weight-bold);padding:5px 10px;border-radius:var(--radius-pill);background:${v.rt.leftBg};color:${v.rt.leftFg}`)}>
                              {v.rt.leftText}
                            </span>
                          </>
                        ) : null}
                      </div>
                      {" "}
                      <h1 style={st(`margin:20px 0 0;font-size:${v.h1Size};font-weight:var(--weight-heavy);letter-spacing:-.02em`)}>
                        {v.rt.name}
                      </h1>
                      {" "}
                      <div style={st("margin-block-start:6px;font-size:var(--text-sm);color:var(--fg-subtle);font-weight:var(--weight-semibold)")}>
                        {trx("{sleeps} · from {price} a night", { sleeps: v.rt.sleeps, price: <span style={st("font-family:var(--app-font-mono)")}>{v.rt.from}</span> })}
                        {v.vatNote ? <span data-legal="vat-note">{" · "}{v.vatNote}</span> : null}
                      </div>
                      {" "}
                      <p style={st("margin:14px 0 0;font-size:var(--text-base);line-height:1.65;color:var(--fg-muted);max-inline-size:58ch;text-wrap:pretty")}>
                        {v.rt.long}
                      </p>
                      {" "}
                      <h2 style={st("margin:24px 0 10px;font-size:var(--text-sm);font-weight:var(--weight-heavy);letter-spacing:.06em;text-transform:uppercase;color:var(--fg-subtle)")}>
                        {tr("What is in the room")}
                      </h2>
                      {" "}
                      <div style={st("display:flex;flex-wrap:wrap;gap:8px")}>
                        {(v.rt.has ?? []).map((h: any, i_h: number) => (
                          <Fragment key={i_h}>
                            <span style={st("display:flex;align-items:center;gap:7px;font-size:var(--text-sm);font-weight:var(--weight-semibold);padding:7px 12px;border-radius:var(--radius-pill);background:var(--surface);border:1px solid var(--border-strong)")}>
                              <span data-icon={h.icon} style={st("display:inline-flex;inline-size:14px;block-size:14px;color:var(--fg-subtle)")}><Icon name={h.icon} /></span>
                              {h.label}
                            </span>
                          </Fragment>
                        ))}
                      </div>
                      {" "}
                      <h2 style={st("margin:24px 0 10px;font-size:var(--text-sm);font-weight:var(--weight-heavy);letter-spacing:.06em;text-transform:uppercase;color:var(--fg-subtle)")}>
                        {tr("Which rooms these are")}
                      </h2>
                      {" "}
                      <div style={st("padding:14px 16px;background:var(--surface);border:1px solid var(--border);border-radius:calc(var(--radius-control) + 3px)")}>
                        <div style={st("font-family:var(--app-font-mono);font-size:var(--text-md);font-weight:var(--weight-semibold);letter-spacing:.03em")}>
                          {v.rt.numbers}
                        </div>
                        {" "}
                        <div style={st("font-size:calc(var(--text-xs) + 0.5px);color:var(--fg-subtle);margin-block-start:7px")}>
                          {tr("{floors} · {many}. We pick the one you get on the day you arrive.", { floors: v.rt.floors, many: v.rt.howMany })}
                        </div>
                      </div>
                    </div>
                    {" "}
                    <div style={st(`background:var(--surface);border:1px solid var(--border-strong);border-radius:var(--radius-card);box-shadow:var(--shadow);padding:18px;position:${v.rt.sticky};inset-block-start:84px`)}>
                      {v.rt.askDates ? (
                        <>
                          <div style={st("font-size:calc(var(--text-xs) + 0.5px);color:var(--fg-subtle);font-weight:var(--weight-semibold)")}>
                            {tr("Your dates")}
                          </div>
                          {" "}
                          <div style={st("display:flex;flex-direction:column;gap:10px;margin-block-start:10px")}>
                            <label style={st("display:flex;flex-direction:column;gap:6px")}>
                              <span style={st("font-size:var(--text-xs);font-weight:var(--weight-bold);color:var(--fg-muted)")}>
                                {tr("Arriving")}
                              </span>
                              {" "}
                              <input id="rt-arrive" type="date" value={v.sArrive ?? ""} min={v.minDate} onChange={v.onArrive} style={st("padding:10px 12px;border:1px solid var(--border-control);border-radius:var(--radius-control);background:var(--surface-2);font-size:calc(var(--text-sm) + 0.5px)")} />
                            </label>
                            {" "}
                            <label style={st("display:flex;flex-direction:column;gap:6px")}>
                              <span style={st("font-size:var(--text-xs);font-weight:var(--weight-bold);color:var(--fg-muted)")}>
                                {tr("Leaving")}
                              </span>
                              {" "}
                              <input type="date" value={v.sDepart ?? ""} min={v.minDepart} onChange={v.onDepart} style={st("padding:10px 12px;border:1px solid var(--border-control);border-radius:var(--radius-control);background:var(--surface-2);font-size:calc(var(--text-sm) + 0.5px)")} />
                            </label>
                            {" "}
                            <label style={st("display:flex;flex-direction:column;gap:6px")}>
                              <span style={st("font-size:var(--text-xs);font-weight:var(--weight-bold);color:var(--fg-muted)")}>
                                {tr("Guests")}
                              </span>
                              {" "}
                              <select value={v.sGuests} onChange={v.onGuests} style={st("padding:10px 12px;border:1px solid var(--border-control);border-radius:var(--radius-control);background:var(--surface-2);font-size:calc(var(--text-sm) + 0.5px);cursor:pointer")}>
                                {[1, 2, 3, 4].map((g) => (
                                  <option key={g} value={String(g)}>
                                    {tr("{n} guest|{n} guests", { n: g })}
                                  </option>
                                ))}
                              </select>
                            </label>
                          </div>
                          {" "}
                          <button onClick={v.rt.seePrice} disabled={v.searchBad} style={st(`inline-size:100%;margin-block-start:15px;padding:13px;border:0;border-radius:calc(var(--radius-control) + 1px);background:${v.searchBtnBg};color:${v.searchBtnFg};font-size:calc(var(--text-md) + 0.5px);font-weight:var(--weight-bold);cursor:${v.searchCursor};transition:filter .14s`)} className={fx("filter:brightness(1.08)", "transform:scale(.97)")}>
                            {tr("See the price")}
                          </button>
                          {" "}
                          <p style={st("margin:11px 0 0;font-size:calc(var(--text-xs) + 0.5px);line-height:1.55;color:var(--fg-subtle);text-wrap:pretty")}>
                            {tr("Arrive from {from} · leave by {by}. A stay here runs from one night to {n}.", { from: v.arriveFrom, by: v.leaveBy, n: v.maxNights })}
                          </p>
                        </>
                      ) : null}
                      {" "}
                      {v.rt.priced ? (
                        <>
                          <div style={st("font-size:calc(var(--text-xs) + 0.5px);color:var(--fg-subtle);font-weight:var(--weight-semibold)")}>
                            {tr("Your dates")}
                          </div>
                          {" "}
                          <div style={st("font-family:var(--app-font-mono);font-size:calc(var(--text-md) + 0.5px);font-weight:var(--weight-bold);margin-block-start:4px")}>
                            {v.resRange}
                          </div>
                          {" "}
                          <div style={st("font-size:calc(var(--text-xs) + 0.5px);color:var(--fg-subtle);margin-block-start:3px")}>
                            {v.resNights}{" · "}{v.resGuests}
                          </div>
                        </>
                      ) : null}
                      {" "}
                      {v.rt.open ? (
                        <>
                          <div style={st("margin-block-start:14px;padding-block-start:14px;border-block-start:1px solid var(--border)")}>
                            {(v.rt.nights ?? []).map((n: any, i_n: number) => (
                              <Fragment key={i_n}>
                                <div style={st("display:flex;align-items:center;gap:8px;padding:6px 0")}>
                                  <span style={st("font-family:var(--app-font-mono);font-size:calc(var(--text-xs) + 0.5px);color:var(--fg-muted)")}>
                                    {n.date}
                                  </span>
                                  {" "}
                                  {n.hasTags ? (
                                    <>
                                      <span style={st("font-size:calc(var(--text-2xs) - 1px);font-weight:var(--weight-bold);padding:2px 6px;border-radius:var(--radius-pill);background:var(--surface-3);color:var(--fg-subtle)")}>
                                        {n.tags}
                                      </span>
                                    </>
                                  ) : null}
                                  {" "}
                                  <span style={st("margin-inline-start:auto;font-family:var(--app-font-mono);font-size:var(--text-sm);font-weight:var(--weight-semibold)")}>
                                    {n.rate}
                                  </span>
                                </div>
                              </Fragment>
                            ))}
                          </div>
                          {" "}
                          <div style={st("margin-block-start:10px;padding-block-start:11px;border-block-start:1px solid var(--border);display:flex;flex-direction:column;gap:7px")}>
                            <div style={st("display:flex;align-items:center;gap:8px")}>
                              <span style={st("font-size:calc(var(--text-xs) + 0.5px);font-weight:var(--weight-bold);color:var(--fg-muted)")}>
                                {v.rt.nightsLabel}
                              </span>
                              {" "}
                              <span style={st("margin-inline-start:auto;font-family:var(--app-font-mono);font-size:var(--text-sm);font-weight:var(--weight-semibold)")}>
                                {v.rt.subtotal}
                              </span>
                            </div>
                            {" "}
                            {!v.rt.vatIn ? (
                            <div style={st("display:flex;align-items:center;gap:8px")}>
                              <span style={st("font-size:calc(var(--text-xs) + 0.5px);color:var(--fg-muted)")}>
                                {v.taxLabel}
                              </span>
                              {" "}
                              <span style={st("margin-inline-start:auto;font-family:var(--app-font-mono);font-size:var(--text-sm);font-weight:var(--weight-semibold)")}>
                                {v.rt.tax}
                              </span>
                            </div>
                            ) : null}
                          </div>
                          {" "}
                          <div style={st("margin-block-start:11px;padding-block-start:12px;border-block-start:1px solid var(--border-strong);display:flex;align-items:baseline;gap:8px")}>
                            <span style={st("font-size:var(--text-md);font-weight:var(--weight-heavy)")}>
                              {tr("Total")}
                            </span>
                            {" "}
                            <span style={st("margin-inline-start:auto;font-family:var(--app-font-mono);font-size:calc(var(--text-xl) - 1px);font-weight:var(--weight-bold);letter-spacing:-.02em")}>
                              {v.rt.total}
                            </span>
                          </div>
                          {v.rt.vatIn ? (
                            <div data-legal="vat-inside" style={st("display:flex;align-items:center;gap:8px;margin-block-start:4px")}>
                              <span style={st("font-size:var(--text-xs);color:var(--fg-subtle)")}>
                                {v.rt.inclLabel}
                              </span>
                              {" "}
                              <span style={st("margin-inline-start:auto;font-family:var(--app-font-mono);font-size:calc(var(--text-xs) + 0.5px);color:var(--fg-subtle)")}>
                                {v.rt.tax}
                              </span>
                            </div>
                          ) : null}
                          {v.rt.priceNote ? (
                            <p role="status" style={st("margin:8px 0 0;font-size:calc(var(--text-xs) + 0.5px);font-weight:var(--weight-semibold);line-height:1.5;color:var(--warn)")}>
                              {v.rt.priceNote}
                            </p>
                          ) : null}
                          {" "}
                          <button onClick={v.rt.reserve} style={st("inline-size:100%;margin-block-start:15px;padding:13px;border:0;border-radius:calc(var(--radius-control) + 1px);background:var(--accent);color:var(--accent-fg);font-size:calc(var(--text-md) + 0.5px);font-weight:var(--weight-bold);cursor:pointer;transition:filter .14s")} className={fx("filter:brightness(1.08)", "transform:scale(.97)")}>
                            {tr("Reserve")}
                          </button>
                          {" "}
                          <p style={st("margin:11px 0 0;font-size:calc(var(--text-xs) + 0.5px);line-height:1.55;color:var(--fg-subtle);text-wrap:pretty")}>
                            {v.cancelLine}
                          </p>
                        </>
                      ) : null}
                      {" "}
                      {v.rt.soldOut ? (
                        <>
                          <div role="status" style={st("margin-block-start:14px;padding:14px;border-radius:calc(var(--radius-control) + 2px);background:var(--surface-2);border:1px solid var(--border)")}>
                            <div style={st("display:flex;align-items:center;gap:8px;font-size:calc(var(--text-sm) + 0.5px);font-weight:var(--weight-bold);color:var(--fg-muted)")}>
                              <span data-icon="calendar-x" style={st("display:inline-flex;inline-size:16px;block-size:16px")}><Icon name={"calendar-x"} /></span>
                              {tr("Nothing open for these dates")}
                            </div>
                            {" "}
                            {v.rt.hasEarliest ? (
                              <>
                                <p style={st("margin:8px 0 0;font-size:var(--text-sm);line-height:1.6;color:var(--fg-subtle)")}>
                                  {trx("The earliest we could take you is {day}.", { day: <span style={st("font-family:var(--app-font-mono);color:var(--fg-muted);font-weight:var(--weight-bold)")}>{v.rt.earliest}</span> })}
                                </p>
                              </>
                            ) : null}
                            {" "}
                            <button onClick={v.rt.moveDates} style={st("display:flex;align-items:center;gap:7px;margin-block-start:12px;padding:9px 15px;border:1px solid var(--accent);border-radius:var(--radius-control);background:transparent;color:var(--accent);font-size:var(--text-sm);font-weight:var(--weight-bold);cursor:pointer")} className={fx("background:var(--accent-soft)", null)}>
                              <span data-icon="arrow-right" style={st("display:inline-flex;inline-size:14px;block-size:14px")}><Icon name={"arrow-right"} /></span>
                              {tr("Move the dates")}
                            </button>
                          </div>
                        </>
                      ) : null}
                      {" "}
                      {v.rt.small ? (
                        <>
                          <div style={st("margin-block-start:14px;padding:12px 13px;border-radius:calc(var(--radius-control) + 1px);background:var(--surface-2);border:1px solid var(--border);font-size:var(--text-sm);font-weight:var(--weight-semibold);color:var(--fg-muted)")}>
                            {v.rt.smallNote}
                          </div>
                        </>
                      ) : null}
                      {" "}
                      {v.rt.problem ? (
                        <>
                          <div style={st("margin-block-start:14px;padding:12px 13px;border-radius:calc(var(--radius-control) + 1px);background:var(--warn-soft);color:var(--warn);font-size:var(--text-sm);font-weight:var(--weight-semibold);line-height:1.5")}>
                            {v.searchMsg}
                          </div>
                        </>
                      ) : null}
                    </div>
                  </div>
                </section>
              </>
            ) : null}
            {" "}
            {v.showReserve ? (
              <>
                <section style={st("animation:wh-fade .22s ease-out")}>
                  <button onClick={v.backToType} style={st("display:flex;align-items:center;gap:7px;padding:7px 11px;margin-block-end:16px;border:1px solid var(--border-strong);border-radius:calc(var(--radius-control) - 1px);background:var(--surface);font-size:calc(var(--text-xs) + 0.5px);font-weight:var(--weight-bold);color:var(--fg-muted);cursor:pointer")} className={fx("background:var(--surface-2)", null)}>
                    <span data-icon="arrow-left" style={st("display:inline-flex;inline-size:14px;block-size:14px")}><Icon name={"arrow-left"} /></span>
                    {tr("Back to the room")}
                  </button>
                  {" "}
                  <h1 style={st(`margin:0 0 4px;font-size:${v.h1Size};font-weight:var(--weight-heavy);letter-spacing:-.02em`)}>
                    {tr("Reserve the room")}
                  </h1>
                  {" "}
                  <p style={st("margin:0 0 22px;font-size:calc(var(--text-md) + 0.5px);color:var(--fg-muted)")}>
                    {v.rv.typeName}{" · "}
                    <span style={st("font-family:var(--app-font-mono);font-weight:var(--weight-semibold);color:var(--fg)")}>
                      {v.resRange}
                    </span>
                    {" · "}{v.resNights}{" · "}{v.resGuests}
                  </p>
                  {" "}
                  <div style={st(`display:grid;grid-template-columns:${v.rv.cols};gap:22px;align-items:start`)}>
                    <div style={st("display:flex;flex-direction:column;gap:16px;min-inline-size:0")}>
                      <div style={st("background:var(--surface);border:1px solid var(--border);border-radius:calc(var(--radius-card) - 1px);padding:18px")}>
                        <h2 style={st("margin:0 0 14px;font-size:calc(var(--text-base) + 0.5px);font-weight:var(--weight-heavy)")}>
                          {tr("Who is coming")}
                        </h2>
                        {" "}
                        <div style={st(`display:grid;grid-template-columns:${v.rv.twoCols};gap:12px`)}>
                          <div style={st("display:flex;flex-direction:column;gap:6px")}>
                            <label htmlFor="rv-first" style={st("font-size:var(--text-xs);font-weight:var(--weight-bold);color:var(--fg-muted)")}>
                              {tr("First name")}
                            </label>
                            {" "}
                            <input id="rv-first" value={v.rv.first ?? ""} onChange={v.rv.onFirst} placeholder={tr("Elin")} autoComplete="given-name" aria-invalid={v.rv.firstInv} aria-describedby="rv-first-err" style={st(`padding:10px 12px;border:1px solid ${v.rv.firstBorder};border-radius:var(--radius-control);background:var(--surface-2);font-size:calc(var(--text-sm) + 0.5px)`)} />
                            {" "}
                            {v.rv.firstErrOn ? (
                              <>
                                <span id="rv-first-err" style={st("font-size:var(--text-xs);font-weight:var(--weight-bold);color:var(--danger)")}>
                                  {v.rv.firstErr}
                                </span>
                              </>
                            ) : null}
                          </div>
                          {" "}
                          <div style={st("display:flex;flex-direction:column;gap:6px")}>
                            <label htmlFor="rv-last" style={st("font-size:var(--text-xs);font-weight:var(--weight-bold);color:var(--fg-muted)")}>
                              {tr("Surname")}
                            </label>
                            {" "}
                            <input id="rv-last" value={v.rv.last ?? ""} onChange={v.rv.onLast} placeholder={tr("Marsh")} autoComplete="family-name" aria-invalid={v.rv.lastInv} aria-describedby="rv-last-err" style={st(`padding:10px 12px;border:1px solid ${v.rv.lastBorder};border-radius:var(--radius-control);background:var(--surface-2);font-size:calc(var(--text-sm) + 0.5px)`)} />
                            {" "}
                            {v.rv.lastErrOn ? (
                              <>
                                <span id="rv-last-err" style={st("font-size:var(--text-xs);font-weight:var(--weight-bold);color:var(--danger)")}>
                                  {v.rv.lastErr}
                                </span>
                              </>
                            ) : null}
                          </div>
                          {" "}
                          <div style={st("display:flex;flex-direction:column;gap:6px")}>
                            <label htmlFor="rv-email" style={st("font-size:var(--text-xs);font-weight:var(--weight-bold);color:var(--fg-muted)")}>
                              {tr("Email")}
                            </label>
                            {" "}
                            <input id="rv-email" type="email" inputMode="email" autoComplete="email" value={v.rv.email ?? ""} onChange={v.rv.onEmail} placeholder={tr("you@example.com")} aria-invalid={v.rv.emailInv} aria-describedby="rv-email-err" style={st(`padding:10px 12px;border:1px solid ${v.rv.emailBorder};border-radius:var(--radius-control);background:var(--surface-2);font-family:var(--app-font-mono);font-size:var(--text-sm)`)} />
                            {" "}
                            {v.rv.emailErrOn ? (
                              <>
                                <span id="rv-email-err" style={st("font-size:var(--text-xs);font-weight:var(--weight-bold);color:var(--danger)")}>
                                  {v.rv.emailErr}
                                </span>
                              </>
                            ) : null}
                          </div>
                          {" "}
                          <div style={st("display:flex;flex-direction:column;gap:6px")}>
                            <label htmlFor="rv-mobile" style={st("font-size:var(--text-xs);font-weight:var(--weight-bold);color:var(--fg-muted)")}>
                              {tr("Mobile")}
                            </label>
                            {" "}
                            <input id="rv-mobile" type="tel" inputMode="tel" autoComplete="tel" dir="ltr" value={v.rv.mobile ?? ""} onChange={v.rv.onMobile} placeholder="(207) 555-0123" aria-describedby={v.rv.textCheckOn ? "rv-mobile-hint rv-mobile-check" : "rv-mobile-hint"} style={st("padding:10px 12px;border:1px solid var(--border-control);border-radius:var(--radius-control);background:var(--surface-2);font-family:var(--app-font-mono);font-size:var(--text-sm)")} />
                            {" "}
                            <span id="rv-mobile-hint" aria-live="polite" style={st("font-size:calc(var(--text-2xs) + 0.5px);color:var(--fg-subtle)")}>
                              {v.rv.mobileHint}
                            </span>
                            {v.rv.textCheckOn ? (
                              <>
                                <span id="rv-mobile-check" style={st("font-size:var(--text-xs);font-weight:var(--weight-bold);color:var(--warn)")}>
                                  {v.rv.textCheck}
                                </span>
                              </>
                            ) : null}
                          </div>
                        </div>
                        {" "}
                        <div style={st(`display:grid;grid-template-columns:${v.rv.twoCols};gap:10px 14px;margin-block-start:14px`)}>
                          <div style={st("display:flex;flex-direction:column;gap:4px;padding:11px 13px;border:1px solid var(--border);border-radius:calc(var(--radius-control) + 2px)")}>
                            <label style={st("display:flex;align-items:center;gap:10px;font-size:calc(var(--text-sm) + 0.5px);font-weight:var(--weight-semibold);cursor:pointer")}>
                              <input id="rv-opt-in" type="checkbox" checked={v.rv.optIn} onChange={v.rv.onOptIn} aria-describedby="rv-opt-in-hint" style={st("inline-size:18px;block-size:18px;margin:0;flex-shrink:0;accent-color:var(--accent);cursor:pointer")} />
                              {" "}
                              <span data-icon="mail" aria-hidden="true" style={st("display:inline-flex;inline-size:15px;block-size:15px;flex:0 0 auto;color:var(--fg-muted)")}><Icon name={"mail"} /></span>
                              {" "}
                              {v.rv.optLabel}
                            </label>
                            {" "}
                            <span id="rv-opt-in-hint" style={st("font-size:calc(var(--text-2xs) + 0.5px);color:var(--fg-subtle);padding-inline-start:28px")}>
                              {v.rv.optNote}
                            </span>
                          </div>
                          {" "}
                          {v.rv.textShown ? (
                          <div style={st(`display:flex;flex-direction:column;gap:4px;padding:11px 13px;border:1px solid var(--border);border-radius:calc(var(--radius-control) + 2px)`)}>
                            <label style={st(`display:flex;align-items:center;gap:10px;font-size:calc(var(--text-sm) + 0.5px);font-weight:var(--weight-semibold);cursor:${v.rv.textCursor};opacity:${v.rv.textOpacity}`)}>
                              <input id="rv-texts" type="checkbox" checked={v.rv.textOn} disabled={v.rv.textDisabled} onChange={v.rv.onText} aria-describedby="rv-texts-hint" style={st(`inline-size:18px;block-size:18px;margin:0;flex-shrink:0;accent-color:var(--accent);cursor:${v.rv.textCursor}`)} />
                              {" "}
                              <span data-icon="message-square-text" aria-hidden="true" style={st("display:inline-flex;inline-size:15px;block-size:15px;flex:0 0 auto;color:var(--fg-muted)")}><Icon name={"message-square-text"} /></span>
                              {" "}
                              {v.rv.textLabel}
                            </label>
                            {" "}
                            <span id="rv-texts-hint" aria-live="polite" style={st("display:flex;flex-direction:column;gap:2px;font-size:calc(var(--text-2xs) + 0.5px);color:var(--fg-subtle);padding-inline-start:28px")}>
                              {v.rv.textHintOn ? (
                                <>
                                  <span>{v.rv.textSub}</span>
                                  {" "}
                                  <span>{v.rv.textOptional}</span>
                                </>
                              ) : (
                                <>
                                  <span style={st("color:var(--fg-muted);font-weight:var(--weight-semibold)")}>{v.rv.textChina}</span>
                                </>
                              )}
                            </span>
                          </div>
                          ) : null}
                          {v.rv.offersShown ? (
                            <>
                              <div style={st("display:flex;flex-direction:column;gap:4px;padding:11px 13px;border:1px solid var(--border);border-radius:calc(var(--radius-control) + 2px)")}>
                                <label style={st("display:flex;align-items:center;gap:10px;font-size:calc(var(--text-sm) + 0.5px);font-weight:var(--weight-semibold);cursor:pointer")}>
                                  <input id="rv-offers" type="checkbox" checked={v.rv.offersOn} onChange={v.rv.onOffers} aria-describedby="rv-offers-hint" style={st("inline-size:18px;block-size:18px;margin:0;flex-shrink:0;accent-color:var(--accent);cursor:pointer")} />
                                  {" "}
                                  <span data-icon="tag" aria-hidden="true" style={st("display:inline-flex;inline-size:15px;block-size:15px;flex:0 0 auto;color:var(--fg-muted)")}><Icon name={"tag"} /></span>
                                  {" "}
                                  {v.rv.offersLabel}
                                </label>
                                {" "}
                                <span id="rv-offers-hint" style={st("font-size:calc(var(--text-2xs) + 0.5px);color:var(--fg-subtle);padding-inline-start:28px")}>
                                  {v.rv.offersOptional}
                                </span>
                              </div>
                            </>
                          ) : null}
                        </div>
                        {" "}
                        <label style={st("display:flex;flex-direction:column;gap:6px;margin-block-start:12px")}>
                          <span style={st("font-size:var(--text-xs);font-weight:var(--weight-bold);color:var(--fg-muted)")}>
                            {tr("What time do you think you will get here?")}
                          </span>
                          {" "}
                          <select value={v.rv.arrivalTime} onChange={v.rv.onTime} style={st("padding:10px 12px;border:1px solid var(--border-control);border-radius:var(--radius-control);background:var(--surface-2);font-size:calc(var(--text-sm) + 0.5px);cursor:pointer;max-inline-size:320px")}>
                            {(v.rv.times ?? []).map((t: any, i_t: number) => (
                              <Fragment key={i_t}>
                                <option value={t.value}>
                                  {t.label}
                                </option>
                              </Fragment>
                            ))}
                          </select>
                        </label>
                        {" "}
                        <label style={st("display:flex;flex-direction:column;gap:6px;margin-block-start:12px")}>
                          <span style={st("font-size:var(--text-xs);font-weight:var(--weight-bold);color:var(--fg-muted)")}>
                            {tr("Anything we should know?")}
                          </span>
                          {" "}
                          <textarea value={v.rv.note} onChange={v.rv.onNote} rows={3} placeholder={tr("A late ferry, a quiet room, a birthday — anything at all.")} style={st("padding:10px 12px;border:1px solid var(--border-control);border-radius:var(--radius-control);background:var(--surface-2);font-size:calc(var(--text-sm) + 0.5px);resize:vertical;font-family:inherit")}></textarea>
                        </label>
                      </div>
                      {" "}
                      <div style={st("background:var(--surface);border:1px solid var(--border);border-radius:calc(var(--radius-card) - 1px);padding:18px")}>
                        <h2 style={st("margin:0 0 4px;font-size:calc(var(--text-base) + 0.5px);font-weight:var(--weight-heavy)")}>
                          {tr("Anything to add?")}
                        </h2>
                        {" "}
                        <p style={st("margin:0 0 14px;font-size:var(--text-sm);color:var(--fg-subtle)")}>
                          {tr("You can add or drop these later — nothing is settled until you leave.")}
                        </p>
                        {" "}
                        <div style={st("display:flex;flex-direction:column;gap:9px")}>
                          {(v.rv.extras ?? []).map((e: any, i_e: number) => (
                            <Fragment key={i_e}>
                              <button onClick={e.toggle} aria-pressed={e.pressed} style={st(`display:flex;align-items:center;gap:13px;padding:13px 14px;border:1px solid ${e.border};border-radius:calc(var(--radius-control) + 2px);background:${e.bg};cursor:pointer;text-align:start;transition:border-color .14s,background .14s`)}>
                                <span style={st("inline-size:34px;block-size:34px;border-radius:calc(var(--radius-control) - 1px);background:var(--surface-3);color:var(--fg-muted);display:grid;place-items:center;flex:0 0 auto")}>
                                  <span data-icon={e.icon} style={st("display:inline-flex;inline-size:17px;block-size:17px")}><Icon name={e.icon} /></span>
                                </span>
                                {" "}
                                <span style={st("flex:1;min-inline-size:0")}>
                                  <span style={st("display:block;font-size:calc(var(--text-sm) + 0.5px);font-weight:var(--weight-bold)")}>
                                    {e.label}
                                  </span>
                                  {" "}
                                  <span style={st("display:block;font-size:var(--text-xs);color:var(--fg-subtle);margin-block-start:2px")}>
                                    {e.how}
                                  </span>
                                </span>
                                {" "}
                                <span style={st(`font-family:var(--app-font-mono);font-size:var(--text-sm);font-weight:var(--weight-bold);color:${e.amtFg};white-space:nowrap`)}>
                                  {e.amount}
                                </span>
                                {" "}
                                <span style={st(`inline-size:40px;block-size:23px;border-radius:var(--radius-pill);background:${e.trackBg};position:relative;flex:0 0 auto;transition:background .16s`)}>
                                  <span style={st(`position:absolute;inset-block-start:3px;inset-inline-start:${e.knobStart};inline-size:17px;block-size:17px;border-radius:var(--radius-pill);background:var(--wh-knob);box-shadow:var(--wh-knob-shadow);transition:inset-inline-start .16s`)}></span>
                                </span>
                              </button>
                            </Fragment>
                          ))}
                        </div>
                      </div>
                    </div>
                    {" "}
                    <div style={st(`background:var(--surface);border:1px solid var(--border-strong);border-radius:var(--radius-card);box-shadow:var(--shadow);padding:18px;position:${v.rv.sticky};inset-block-start:84px`)}>
                      {v.rv.payBand ? (
                        <div role="note" style={st("display:flex;gap:10px;align-items:flex-start;margin:-18px -18px 16px;padding:12px 16px;border-start-start-radius:var(--radius-card);border-start-end-radius:var(--radius-card);background:var(--warn-soft);color:var(--warn);border-block-end:1px solid var(--border)")}>
                          <span data-icon="flask-conical" style={st("display:inline-flex;inline-size:16px;block-size:16px;flex:0 0 auto;margin-block-start:2px")}><Icon name={"flask-conical"} /></span>
                          <span style={st("font-size:var(--text-sm);font-weight:var(--weight-bold);line-height:1.55;text-wrap:pretty")}>{tr("Test mode — only you see this. No money moves. This order is sample data and goes when you remove sample data.")}</span>
                        </div>
                      ) : null}
                      <div style={st("display:flex;align-items:center;gap:11px")}>
                        <span style={st(`inline-size:44px;block-size:44px;border-radius:calc(var(--radius-control) + 1px);background:${v.rv.tint};flex:0 0 auto;position:relative;display:grid;place-items:center`)}>
                          <span data-icon={v.rv.icon} style={st("display:inline-flex;inline-size:22px;block-size:22px;color:var(--wh-tint-icon)")}><Icon name={v.rv.icon} /></span>
                        </span>
                        {" "}
                        <div>
                          <div style={st("font-size:calc(var(--text-md) + 0.5px);font-weight:var(--weight-heavy)")}>
                            {v.rv.typeName}
                          </div>
                          {" "}
                          <div style={st("font-size:var(--text-xs);color:var(--fg-subtle);margin-block-start:2px")}>
                            {v.rv.sleeps}
                          </div>
                        </div>
                      </div>
                      {" "}
                      <div style={st(`margin-block-start:15px;padding-block-start:14px;border-block-start:1px solid var(--border);display:flex;flex-direction:column;gap:7px;opacity:${v.rv.code?.dim ?? "1"};transition:opacity .15s`)}>
                        <div style={st("display:flex;align-items:center;gap:8px")}>
                          <span style={st("font-size:calc(var(--text-xs) + 0.5px);font-weight:var(--weight-bold);color:var(--fg-muted)")}>
                            {tr("{nights} of room", { nights: v.rv.nightsLabel })}
                          </span>
                          {" "}
                          <span style={st("margin-inline-start:auto;font-family:var(--app-font-mono);font-size:var(--text-sm);font-weight:var(--weight-semibold)")}>
                            {v.rv.roomTotal}
                          </span>
                        </div>
                        {" "}
                        {(v.rv.lines ?? []).map((l: any, i_l: number) => (
                          <Fragment key={i_l}>
                            <div style={st("display:flex;align-items:center;gap:8px")}>
                              <span style={st("font-size:calc(var(--text-xs) + 0.5px);color:var(--fg-muted);min-inline-size:0")}>
                                {l.label}
                              </span>
                              {" "}
                              <span style={st("margin-inline-start:auto;font-family:var(--app-font-mono);font-size:var(--text-sm);font-weight:var(--weight-semibold);white-space:nowrap")}>
                                {l.amount}
                              </span>
                            </div>
                          </Fragment>
                        ))}
                        {" "}
                        <CodeRows v={v.rv.code} />
                        {!v.rv.vatIn ? (
                        <div style={st("display:flex;align-items:center;gap:8px")}>
                          <span style={st("font-size:calc(var(--text-xs) + 0.5px);color:var(--fg-muted)")}>
                            {v.taxLabel}
                          </span>
                          {" "}
                          <span style={st("margin-inline-start:auto;font-family:var(--app-font-mono);font-size:var(--text-sm);font-weight:var(--weight-semibold)")}>
                            {v.rv.tax}
                          </span>
                        </div>
                        ) : null}
                      </div>
                      {" "}
                      <div style={st("margin-block-start:12px;padding-block-start:12px;border-block-start:1px solid var(--border-strong);display:flex;align-items:baseline;gap:8px")}>
                        <span style={st("font-size:var(--text-md);font-weight:var(--weight-heavy)")}>
                          {tr("Total")}
                        </span>
                        {" "}
                        <span style={st("margin-inline-start:auto;font-family:var(--app-font-mono);font-size:calc(var(--text-xl) - 1px);font-weight:var(--weight-bold);letter-spacing:-.02em")}>
                          {v.rv.total}
                        </span>
                      </div>
                      {v.rv.vatIn ? (
                        <div data-legal="vat-inside" style={st("display:flex;align-items:center;gap:8px;margin-block-start:4px")}>
                          <span style={st("font-size:var(--text-xs);color:var(--fg-subtle)")}>
                            {v.rv.inclLabel}
                          </span>
                          {" "}
                          <span style={st("margin-inline-start:auto;font-family:var(--app-font-mono);font-size:calc(var(--text-xs) + 0.5px);color:var(--fg-subtle)")}>
                            {v.rv.tax}
                          </span>
                        </div>
                      ) : null}
                      {v.rv.priceNote ? (
                        <p role="status" style={st("margin:8px 0 0;font-size:calc(var(--text-xs) + 0.5px);font-weight:var(--weight-semibold);line-height:1.5;color:var(--warn)")}>
                          {v.rv.priceNote}
                        </p>
                      ) : null}
                      {" "}
                      {v.rv.todayOn ? (
                        <p style={st("margin:8px 0 0;font-size:calc(var(--text-xs) + 0.5px);font-weight:var(--weight-semibold);line-height:1.5;color:var(--fg-muted)")}>
                          {v.rv.payNote}
                        </p>
                      ) : null}
                      <CodeField v={v.rv.code} />
                      {v.rv.chooseOn ? (
                        <div style={st("margin-block-start:16px;display:flex;flex-direction:column;gap:8px")}>
                          <span id="rv-pay-how" style={st("font-size:var(--text-xs);font-weight:var(--weight-bold);color:var(--fg-muted)")}>
                            {tr("How would you like to pay?")}
                          </span>
                          <div role="radiogroup" aria-labelledby="rv-pay-how" style={st("display:flex;flex-direction:column;gap:8px")}>
                            {(v.rv.payOpts ?? []).map((o: any) => (
                              <button key={o.id} id={o.domId} role="radio" aria-checked={o.checked} tabIndex={o.tab} onClick={o.go} onKeyDown={o.key} disabled={v.rv.busy} style={st(`display:flex;align-items:flex-start;gap:12px;padding:12px 13px;border:1px solid ${o.border};border-radius:calc(var(--radius-control) + 2px);background:${o.bg};cursor:pointer;text-align:start;color:var(--fg)`)}>
                                <span style={st(`inline-size:18px;block-size:18px;margin-block-start:1px;border-radius:var(--radius-pill);border:2px solid ${o.ring};display:grid;place-items:center;flex:0 0 auto`)}>
                                  <span style={st(`inline-size:8px;block-size:8px;border-radius:var(--radius-pill);background:${o.dot}`)}></span>
                                </span>
                                <span style={st("min-inline-size:0;display:flex;flex-direction:column;gap:3px")}>
                                  <span style={st("font-size:calc(var(--text-sm) + 0.5px);font-weight:var(--weight-heavy)")}>{o.title}</span>
                                  <span style={st("font-size:var(--text-xs);line-height:1.5;color:var(--fg-muted)")}>{o.sub}</span>
                                </span>
                              </button>
                            ))}
                          </div>
                        </div>
                      ) : null}
                      {v.rv.askOn ? (
                        <div style={st("margin-block-start:16px;padding:12px 14px;border-radius:calc(var(--radius-control) + 2px);background:var(--accent-soft);display:flex;align-items:flex-start;gap:10px")}>
                          <span data-icon="hourglass" style={st("display:inline-flex;inline-size:16px;block-size:16px;flex:0 0 auto;margin-block-start:2px;color:var(--accent)")}><Icon name={"hourglass"} /></span>
                          <span style={st("display:flex;flex-direction:column;gap:3px")}>
                            <span style={st("font-size:calc(var(--text-sm) + 0.5px);font-weight:var(--weight-heavy)")}>{v.rv.askTitle}</span>
                            <span style={st("font-size:calc(var(--text-xs) + 0.5px);line-height:1.5;color:var(--fg-muted)")}>{tr("We’ll keep your room for a few minutes while you pay.")}</span>
                          </span>
                        </div>
                      ) : null}
                      {v.rv.unpaidOn ? (
                        <div role="alert" style={st("margin-block-start:16px;padding:13px;border-radius:calc(var(--radius-control) + 2px);background:var(--warn-soft);color:var(--warn)")}>
                          <div style={st("display:flex;align-items:flex-start;gap:8px;font-size:var(--text-sm);font-weight:var(--weight-bold);line-height:1.5")}>
                            <span data-icon="timer-off" style={st("display:inline-flex;inline-size:15px;block-size:15px;flex:0 0 auto;margin-block-start:2px")}><Icon name={"timer-off"} /></span>
                            {tr("We couldn’t keep the room because the payment didn’t finish. Nothing was taken.")}
                          </div>
                          <button onClick={v.rv.retryUnpaid} style={st("margin-block-start:10px;display:flex;align-items:center;gap:7px;padding:8px 13px;border:1px solid var(--warn);border-radius:calc(var(--radius-control) - 1px);background:transparent;color:var(--warn);font-size:calc(var(--text-xs) + 0.5px);font-weight:var(--weight-bold);cursor:pointer")} className={fx("background:var(--surface)", null)}>
                            <span data-icon="refresh-cw" style={st("display:inline-flex;inline-size:13px;block-size:13px")}><Icon name={"refresh-cw"} /></span>
                            {tr("Try again")}
                          </button>
                        </div>
                      ) : null}
                      {" "}
                      {v.rv.goneOn ? (
                        <>
                          <div role="alert" style={st("margin-block-start:14px;padding:13px;border-radius:calc(var(--radius-control) + 2px);background:var(--warn-soft);color:var(--warn)")}>
                            <div style={st("display:flex;align-items:flex-start;gap:8px;font-size:var(--text-sm);font-weight:var(--weight-bold);line-height:1.5")}>
                              <span data-icon="triangle-alert" style={st("display:inline-flex;inline-size:15px;block-size:15px;flex:0 0 auto;margin-block-start:2px")}><Icon name={"triangle-alert"} /></span>
                              {tr("That room has just gone for these dates.")}
                            </div>
                            {" "}
                            {v.rv.hasAlts ? (
                              <>
                                <div style={st("font-size:var(--text-xs);font-weight:var(--weight-semibold);color:var(--fg-muted);margin-block-start:10px")}>
                                  {tr("Still open for the same dates")}
                                </div>
                                {" "}
                                <div style={st("display:flex;flex-direction:column;gap:6px;margin-block-start:7px")}>
                                  {(v.rv.alts ?? []).map((a: any, i_a: number) => (
                                    <Fragment key={i_a}>
                                      <button onClick={a.pick} style={st("display:flex;align-items:center;gap:7px;padding:8px 11px;border:1px solid var(--border-strong);border-radius:calc(var(--radius-control) - 1px);background:var(--surface);color:var(--fg);font-size:calc(var(--text-xs) + 0.5px);font-weight:var(--weight-bold);cursor:pointer;text-align:start")} className={fx("background:var(--surface-2)", null)}>
                                        <span data-icon="arrow-right" style={st("display:inline-flex;inline-size:13px;block-size:13px;color:var(--fg-subtle)")}><Icon name={"arrow-right"} /></span>
                                        <span style={st("font-family:var(--app-font-mono)")}>
                                          {a.label}
                                        </span>
                                      </button>
                                    </Fragment>
                                  ))}
                                </div>
                              </>
                            ) : null}
                            {" "}
                            <button onClick={v.rv.changeDates} style={st("margin-block-start:9px;padding:7px 11px;border:1px solid var(--warn);border-radius:calc(var(--radius-control) - 1px);background:transparent;color:var(--warn);font-size:calc(var(--text-xs) + 0.5px);font-weight:var(--weight-bold);cursor:pointer")} className={fx("background:var(--surface)", null)}>
                              {tr("Change the dates")}
                            </button>
                          </div>
                        </>
                      ) : null}
                      {" "}
                      {v.rv.priceOn ? (
                        <>
                          <div role="alert" style={st("margin-block-start:14px;padding:13px;border-radius:calc(var(--radius-control) + 2px);background:var(--warn-soft);color:var(--warn)")}>
                            <div style={st("display:flex;align-items:flex-start;gap:8px;font-size:var(--text-sm);font-weight:var(--weight-bold);line-height:1.5")}>
                              <span data-icon="tag" style={st("display:inline-flex;inline-size:15px;block-size:15px;flex:0 0 auto;margin-block-start:2px")}><Icon name={"tag"} /></span>
                              {v.rv.priceMsg}
                            </div>
                            {" "}
                            <div style={st("margin-block-start:9px;padding:4px 10px;border-radius:calc(var(--radius-control) - 1px);background:var(--surface);color:var(--fg)")}>
                              {(v.rv.priceRows ?? []).map((n: any, i_n: number) => (
                                <Fragment key={i_n}>
                                  <div style={st("display:flex;align-items:center;gap:8px;padding:5px 0")}>
                                    <span style={st("font-family:var(--app-font-mono);font-size:var(--text-xs);color:var(--fg-muted)")}>
                                      {n.date}
                                    </span>
                                    {" "}
                                    {n.hasTags ? (
                                      <>
                                        <span style={st("font-size:calc(var(--text-2xs) - 1px);font-weight:var(--weight-bold);padding:2px 6px;border-radius:var(--radius-pill);background:var(--surface-3);color:var(--fg-subtle)")}>
                                          {n.tags}
                                        </span>
                                      </>
                                    ) : null}
                                    {" "}
                                    <span style={st("margin-inline-start:auto;font-family:var(--app-font-mono);font-size:calc(var(--text-xs) + 0.5px);font-weight:var(--weight-semibold)")}>
                                      {n.rate}
                                    </span>
                                  </div>
                                </Fragment>
                              ))}
                            </div>
                            {" "}
                            <div data-legal="contract-total" style={st("display:flex;align-items:baseline;gap:8px;margin-block-start:10px;color:var(--fg)")}>
                              <span style={st("font-size:calc(var(--text-xs) + 0.5px);font-weight:var(--weight-heavy)")}>{tr("New total")}</span>
                              <span style={st("margin-inline-start:auto;font-family:var(--app-font-mono);font-size:var(--text-md);font-weight:var(--weight-bold)")}>{v.rv.acceptTotal}</span>
                            </div>
                            {v.rv.noWdOn ? (
                              <p data-legal="no-withdrawal" style={st("margin:6px 0 0;font-size:calc(var(--text-xs) + 0.5px);font-weight:var(--weight-semibold);line-height:1.5;color:var(--fg)")}>
                                {v.rv.noWithdrawal}
                              </p>
                            ) : null}
                            <div style={st("display:flex;gap:7px;flex-wrap:wrap;margin-block-start:8px")}>
                              <ContractButton onClick={v.rv.accept} busy={v.rv.busy} busyLabel={v.rv.busyLabel} style="padding:8px 12px;border:0;border-radius:calc(var(--radius-control) - 1px);background:var(--accent);color:var(--accent-fg);font-size:calc(var(--text-xs) + 0.5px);font-weight:var(--weight-bold);cursor:pointer;display:flex;align-items:center;gap:7px" className={fx("filter:brightness(1.08)", null)} />
                              {" "}
                              <button onClick={v.rv.changeDates} style={st("padding:8px 12px;border:1px solid var(--warn);border-radius:calc(var(--radius-control) - 1px);background:transparent;color:var(--warn);font-size:calc(var(--text-xs) + 0.5px);font-weight:var(--weight-bold);cursor:pointer")} className={fx("background:var(--surface)", null)}>
                                {tr("Change the dates")}
                              </button>
                            </div>
                          </div>
                        </>
                      ) : null}
                      {" "}
                      {v.rv.ruleOn ? (
                        <>
                          <div role="alert" style={st("margin-block-start:14px;display:flex;align-items:flex-start;gap:8px;padding:12px 13px;border-radius:calc(var(--radius-control) + 2px);background:var(--warn-soft);color:var(--warn);font-size:var(--text-sm);font-weight:var(--weight-semibold);line-height:1.5")}>
                            <span data-icon="info" style={st("display:inline-flex;inline-size:15px;block-size:15px;flex:0 0 auto;margin-block-start:2px")}><Icon name={"info"} /></span>
                            {v.rv.ruleMsg}
                          </div>
                        </>
                      ) : null}
                      {" "}
                      {v.rv.downOn ? (
                        <>
                          <div role="alert" style={st("margin-block-start:14px;display:flex;align-items:flex-start;gap:8px;padding:12px 13px;border-radius:calc(var(--radius-control) + 2px);background:var(--danger-soft);color:var(--danger);font-size:var(--text-sm);font-weight:var(--weight-bold);line-height:1.5")}>
                            <span data-icon="circle-alert" style={st("display:inline-flex;inline-size:15px;block-size:15px;flex:0 0 auto;margin-block-start:2px")}><Icon name={"circle-alert"} /></span>
                            {tr("We could not reach the house. Try again — you will not be booked twice.")}
                          </div>
                        </>
                      ) : null}
                      {" "}
                      {/* What the press books, directly above it: the total in mono and, in the EU, the law's line. While the
                          price has moved, the new price's own button (in its box above) is the only one. */}
                      {!v.rv.priceOn ? (
                      <>
                      <div data-legal="before-book" style={st("margin-block-start:15px;padding-block-start:12px;border-block-start:1px solid var(--border);display:flex;flex-direction:column;gap:6px")}>
                        <div style={st("display:flex;align-items:baseline;gap:8px")}>
                          <span style={st("font-size:var(--text-sm);font-weight:var(--weight-heavy)")}>{tr("Total")}</span>
                          <span data-legal="contract-total" style={st("margin-inline-start:auto;font-family:var(--app-font-mono);font-size:calc(var(--text-base) + 1px);font-weight:var(--weight-bold)")}>{v.rv.total}</span>
                        </div>
                        {v.rv.noWdOn ? (
                          <p data-legal="no-withdrawal" style={st("margin:0;display:flex;align-items:flex-start;gap:7px;font-size:calc(var(--text-xs) + 0.5px);font-weight:var(--weight-semibold);line-height:1.5;color:var(--fg-muted)")}>
                            <span data-icon="info" style={st("display:inline-flex;inline-size:14px;block-size:14px;flex:0 0 auto;margin-block-start:2px")}><Icon name={"info"} /></span>
                            {v.rv.noWithdrawal}
                          </p>
                        ) : null}
                      </div>
                      <ContractButton
                        onClick={v.rv.confirm}
                        busy={v.rv.busy}
                        busyLabel={v.rv.busyLabel}
                        style={`inline-size:100%;margin-block-start:10px;padding:13px;border:0;border-radius:calc(var(--radius-control) + 1px);background:${v.rv.btnBg};color:${v.rv.btnFg};font-size:calc(var(--text-md) + 0.5px);font-weight:var(--weight-bold);cursor:pointer;display:flex;align-items:center;justify-content:center;gap:9px;transition:filter .14s`}
                        className={fx("filter:brightness(1.08)", "transform:scale(.97)")}
                        icon={v.rv.payOn ? <span data-icon="lock" style={st("display:inline-flex;inline-size:15px;block-size:15px")}><Icon name={"lock"} /></span> : null}
                      />
                      </>
                      ) : null}
                      {v.rv.whereOn ? (
                        <p style={st("margin:9px 0 0;font-size:var(--text-xs);line-height:1.5;color:var(--fg-subtle);text-align:center")}>{tr("You’ll pay on the Stripe or PayPal page.")}</p>
                      ) : null}
                      {" "}
                      <div style={st("margin-block-start:11px;display:flex;align-items:flex-start;gap:8px;padding:8px 11px;border-radius:calc(var(--radius-control) - 1px);background:var(--surface-2);border:1px solid var(--border)")}>
                        <span data-icon="clock" style={st("display:inline-flex;inline-size:13px;block-size:13px;color:var(--fg-subtle);flex:0 0 auto;margin-block-start:2px")}><Icon name={"clock"} /></span>
                        {" "}
                        <span style={st("font-size:var(--text-xs);line-height:1.5;color:var(--fg-muted)")}>
                          {v.cancelLine}
                        </span>
                      </div>
                    </div>
                  </div>
                </section>
              </>
            ) : null}
            {" "}
            {v.showConf ? (
              <>
                <section style={st("animation:wh-fade .22s ease-out;max-inline-size:720px;margin-inline:auto")}>
                  {v.cf.checkingOn ? (
                    <div role="status" style={st("display:flex;flex-direction:column;align-items:center;text-align:center;padding-block:60px")}>
                      <span style={st("inline-size:76px;block-size:76px;border-radius:var(--radius-pill);background:var(--surface-3);display:grid;place-items:center")}>
                        <span aria-hidden="true" style={st("inline-size:30px;block-size:30px;border-radius:var(--radius-pill);border:3px solid var(--accent);border-inline-end-color:transparent;animation:wh-spin .8s linear infinite")}></span>
                      </span>
                      <h1 style={st(`margin:20px 0 0;font-size:${v.h1Size};font-weight:var(--weight-heavy);letter-spacing:-.02em`)}>{tr("Checking your payment…")}</h1>
                    </div>
                  ) : null}
                  {v.cf.holdOn ? (
                    <div style={st("padding-block:30px")}>
                      <h1 style={st(`margin:0 0 16px;font-size:${v.h1Size};font-weight:var(--weight-heavy);letter-spacing:-.02em;text-align:center`)}>{tr("The payment didn’t finish. Nothing was taken.")}</h1>
                      <div role="alert" style={st("padding:14px 15px;border-radius:calc(var(--radius-control) + 2px);background:var(--warn-soft);color:var(--warn);display:flex;flex-direction:column;align-items:center;gap:12px")}>
                        <span style={st("display:flex;align-items:flex-start;gap:10px;font-size:var(--text-md);font-weight:var(--weight-heavy)")}>
                          <span data-icon="circle-alert" style={st("display:inline-flex;inline-size:17px;block-size:17px;flex:0 0 auto;margin-block-start:2px")}><Icon name={"circle-alert"} /></span>
                          {tr("We’ll keep your room for a few minutes while you pay.")}
                        </span>
                        <PayAgain v={v.cf} />
                      </div>
                    </div>
                  ) : null}
                  {v.cf.bankCardOn ? (
                    <div style={st("padding-block:30px")}>
                      <BankConfirming />
                    </div>
                  ) : null}
                  {v.cf.okOn !== false && !v.cf.checkingOn && !v.cf.holdOn && !v.cf.bankCardOn ? (
                  <>
                  <div style={st("display:flex;flex-direction:column;align-items:center;text-align:center;padding-block:14px 6px")}>
                    <span style={st("inline-size:76px;block-size:76px;border-radius:var(--radius-pill);background:var(--pos-soft);color:var(--pos);display:grid;place-items:center;animation:wh-check .3s ease-out")}>
                      <span data-icon="check" style={st("display:inline-flex;inline-size:40px;block-size:40px")}><Icon name={"check"} /></span>
                    </span>
                    {" "}
                    <h1 style={st(`margin:20px 0 0;font-size:${v.h1Size};font-weight:var(--weight-heavy);letter-spacing:-.02em`)}>
                      {tr("You have a room, {first}", { first: v.cf.first })}
                    </h1>
                    {" "}
                    <p style={st("margin:10px 0 0;font-size:var(--text-base);line-height:1.6;color:var(--fg-muted);max-inline-size:48ch;text-wrap:pretty")}>
                      {v.cf.emailLine}
                    </p>
                    {" "}
                    <div style={st("margin-block-start:18px;font-family:var(--app-font-mono);font-size:calc(var(--text-2xl) + 2px);font-weight:var(--weight-bold);letter-spacing:.02em;padding:10px 20px;border-radius:calc(var(--radius-control) + 2px);background:var(--accent-soft);color:var(--accent)")}>
                      {v.cf.ref}
                    </div>
                  </div>
                  {v.cf.bankOn ? (
                    <div style={st("margin-block-start:22px")}>
                      <BankConfirming />
                    </div>
                  ) : null}
                  {v.cf.failOn ? (
                    <div role="alert" style={st("margin-block-start:22px;padding:14px 15px;border-radius:calc(var(--radius-control) + 2px);background:var(--warn-soft);color:var(--warn)")}>
                      <div style={st("display:flex;align-items:flex-start;gap:10px")}>
                        <span data-icon="circle-alert" style={st("display:inline-flex;inline-size:17px;block-size:17px;flex:0 0 auto;margin-block-start:2px")}><Icon name={"circle-alert"} /></span>
                        <span style={st("display:flex;flex-direction:column;gap:4px")}>
                          <span style={st("font-size:var(--text-md);font-weight:var(--weight-heavy)")}>{tr("The payment didn’t finish. Nothing was taken.")}</span>
                          <span style={st("font-size:var(--text-sm);line-height:1.55;color:var(--fg)")}>{tr("Your room is still reserved. You can try again, or pay at the desk.")}</span>
                        </span>
                      </div>
                      <div style={st("margin-block-start:12px;margin-inline-start:27px")}><PayAgain v={v.cf} /></div>
                    </div>
                  ) : null}
                  {" "}
                  <div style={st("margin-block-start:26px;background:var(--surface);border:1px solid var(--border-strong);border-radius:var(--radius-card);overflow:hidden;box-shadow:var(--shadow)")}>
                    <div style={st(`display:grid;grid-template-columns:${v.cf.twoCols}`)}>
                      <div style={st("padding:18px 20px;border-inline-end:1px solid var(--border);border-block-end:1px solid var(--border)")}>
                        <div style={st("font-size:calc(var(--text-2xs) + 0.5px);font-weight:var(--weight-bold);letter-spacing:.06em;text-transform:uppercase;color:var(--fg-subtle)")}>
                          {tr("Arriving")}
                        </div>
                        {" "}
                        <div style={st("font-family:var(--app-font-mono);font-size:calc(var(--text-base) + 1px);font-weight:var(--weight-bold);margin-block-start:6px")}>
                          {v.cf.arrive}
                        </div>
                        {" "}
                        <div style={st("font-size:var(--text-sm);color:var(--fg-muted);margin-block-start:4px")}>
                          {tr("Any time from {time}", { time: v.arriveFrom })}
                          {v.cf.saidOn ? (
                            <>
                              {"· "}{v.cf.arrivalSaid}
                            </>
                          ) : null}
                        </div>
                      </div>
                      {" "}
                      <div style={st("padding:18px 20px;border-block-end:1px solid var(--border)")}>
                        <div style={st("font-size:calc(var(--text-2xs) + 0.5px);font-weight:var(--weight-bold);letter-spacing:.06em;text-transform:uppercase;color:var(--fg-subtle)")}>
                          {tr("Leaving")}
                        </div>
                        {" "}
                        <div style={st("font-family:var(--app-font-mono);font-size:calc(var(--text-base) + 1px);font-weight:var(--weight-bold);margin-block-start:6px")}>
                          {v.cf.depart}
                        </div>
                        {" "}
                        <div style={st("font-size:var(--text-sm);color:var(--fg-muted);margin-block-start:4px")}>
                          {tr("By {time} · {nights}", { time: v.cf.leaveBy, nights: v.cf.nightsLabel })}
                        </div>
                      </div>
                    </div>
                    {" "}
                    <div style={st("padding:18px 20px;border-block-end:1px solid var(--border);display:flex;align-items:center;gap:13px")}>
                      <span style={st(`inline-size:48px;block-size:48px;border-radius:calc(var(--radius-control) + 1px);background:${v.cf.tint};flex:0 0 auto;display:grid;place-items:center`)}>
                        <span data-icon={v.cf.icon} style={st("display:inline-flex;inline-size:24px;block-size:24px;color:var(--wh-tint-icon)")}><Icon name={v.cf.icon} /></span>
                      </span>
                      {" "}
                      <div style={st("min-inline-size:0")}>
                        <div style={st("font-size:calc(var(--text-base) + 0.5px);font-weight:var(--weight-heavy)")}>
                          {v.cf.typeName}{" · "}
                          <span style={st("font-family:var(--app-font-mono);font-weight:var(--weight-semibold)")}>
                            {v.cf.guestsLabel}
                          </span>
                        </div>
                        {" "}
                        <div style={st("font-size:var(--text-sm);color:var(--fg-muted);margin-block-start:3px;text-wrap:pretty")}>
                          {tr("We pick the room itself when you arrive, so you get the best one open that day.")}
                        </div>
                      </div>
                    </div>
                    {" "}
                    <div style={st("padding:6px 20px 4px")}>
                      {(v.cf.nights ?? []).map((n: any, i_n: number) => (
                        <Fragment key={i_n}>
                          <div style={st("display:flex;align-items:center;gap:10px;padding:9px 0;border-block-end:1px solid var(--border)")}>
                            <span style={st("font-family:var(--app-font-mono);font-size:calc(var(--text-xs) + 0.5px);color:var(--fg-muted);min-inline-size:104px")}>
                              {n.date}
                            </span>
                            {" "}
                            {n.hasTags ? (
                              <>
                                <span style={st("font-size:calc(var(--text-2xs) - 0.5px);font-weight:var(--weight-bold);padding:2px 7px;border-radius:var(--radius-pill);background:var(--surface-3);color:var(--fg-subtle)")}>
                                  {n.tags}
                                </span>
                              </>
                            ) : null}
                            {" "}
                            <span style={st("margin-inline-start:auto;font-family:var(--app-font-mono);font-size:var(--text-sm);font-weight:var(--weight-semibold)")}>
                              {n.rate}
                            </span>
                          </div>
                        </Fragment>
                      ))}
                      {" "}
                      {(v.cf.lines ?? []).map((l: any, i_l: number) => (
                        <Fragment key={i_l}>
                          <div style={st("display:flex;align-items:center;gap:10px;padding:9px 0;border-block-end:1px solid var(--border)")}>
                            <span style={st("font-size:calc(var(--text-xs) + 0.5px);color:var(--fg-muted)")}>
                              {l.label}
                            </span>
                            {" "}
                            <span style={st("margin-inline-start:auto;font-family:var(--app-font-mono);font-size:var(--text-sm);font-weight:var(--weight-semibold)")}>
                              {l.amount}
                            </span>
                          </div>
                        </Fragment>
                      ))}
                      {" "}
                      {!v.cf.vatIn ? (
                      <div style={st("display:flex;align-items:center;gap:10px;padding:9px 0;border-block-end:1px solid var(--border)")}>
                        <span style={st("font-size:calc(var(--text-xs) + 0.5px);color:var(--fg-muted)")}>
                          {v.taxLabel}
                        </span>
                        {" "}
                        <span style={st("margin-inline-start:auto;font-family:var(--app-font-mono);font-size:var(--text-sm);font-weight:var(--weight-semibold)")}>
                          {v.cf.tax}
                        </span>
                      </div>
                      ) : null}
                      {" "}
                      <div style={st("display:flex;align-items:center;gap:10px;padding:13px 0 4px")}>
                        <span style={st("font-size:var(--text-md);font-weight:var(--weight-heavy)")}>
                          {tr("Total")}
                        </span>
                        {" "}
                        <span style={st("margin-inline-start:auto;font-family:var(--app-font-mono);font-size:var(--text-xl);font-weight:var(--weight-bold);letter-spacing:-.02em")}>
                          {v.cf.total}
                        </span>
                      </div>
                      {v.cf.vatIn ? (
                        <div data-legal="vat-inside" style={st("display:flex;align-items:center;gap:8px;padding:0 0 6px")}>
                          <span style={st("font-size:var(--text-xs);color:var(--fg-subtle)")}>
                            {v.cf.inclLabel}
                          </span>
                          {" "}
                          <span style={st("margin-inline-start:auto;font-family:var(--app-font-mono);font-size:calc(var(--text-xs) + 0.5px);color:var(--fg-subtle)")}>
                            {v.cf.tax}
                          </span>
                        </div>
                      ) : null}
                      {" "}
                      {v.cf.paidOn ? (
                        <div style={st("display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin:4px 0 16px")}>
                          <span style={st("display:inline-flex;align-items:center;gap:6px;padding:4px 10px;border-radius:var(--radius-pill);background:var(--pos-soft);color:var(--pos);font-size:var(--text-xs);font-weight:var(--weight-heavy)")}>
                            <span data-icon="badge-check" style={st("display:inline-flex;inline-size:14px;block-size:14px")}><Icon name={"badge-check"} /></span>
                            {v.cf.paidChip}
                          </span>
                          {v.cf.paidNote ? <span style={st("font-size:calc(var(--text-xs) + 0.5px);font-weight:var(--weight-semibold);color:var(--fg-muted)")}>{v.cf.paidNote}</span> : null}
                        </div>
                      ) : (
                        <p style={st("margin:0 0 16px;font-size:calc(var(--text-xs) + 0.5px);font-weight:var(--weight-semibold);color:var(--fg-muted)")}>
                          {v.cf.payNote}
                        </p>
                      )}
                    </div>
                  </div>
                  {" "}
                  <div style={st("margin-block-start:16px;background:var(--surface);border:1px solid var(--border);border-radius:calc(var(--radius-card) - 1px);overflow:hidden")}>
                    <div style={st("padding:14px 20px;border-block-end:1px solid var(--border);font-size:calc(var(--text-2xs) + 0.5px);font-weight:var(--weight-heavy);letter-spacing:.07em;text-transform:uppercase;color:var(--fg-subtle)")}>
                      {tr("Before you come")}
                    </div>
                    {" "}
                    <div style={st("padding:6px 20px 14px")}>
                      <div style={st("display:flex;align-items:flex-start;gap:11px;padding:11px 0;border-block-end:1px solid var(--border)")}>
                        <span data-icon="clock" style={st("display:inline-flex;inline-size:15px;block-size:15px;color:var(--fg-subtle);flex:0 0 auto;margin-block-start:2px")}><Icon name={"clock"} /></span>
                        {" "}
                        {v.cf.outside ? (
                          <>
                            <span style={st("font-size:calc(var(--text-sm) + 0.5px);line-height:1.55;color:var(--fg-muted)")}>
                              {trx("Cancel at no charge until {moment}. After that you can still cancel up to {time} on the day you arrive; it is marked as a late cancellation, and nothing is charged.", { moment: <span style={st("font-family:var(--app-font-mono);font-weight:var(--weight-bold);color:var(--fg)")}>{v.cf.moment}</span>, time: v.arriveFrom })}
                            </span>
                          </>
                        ) : null}
                        {" "}
                        {v.cf.inside ? (
                          <>
                            <span style={st("font-size:calc(var(--text-sm) + 0.5px);line-height:1.55;color:var(--fg-muted)")}>
                              {v.cf.cancelNote}
                            </span>
                          </>
                        ) : null}
                        {" "}
                        {v.cf.deskOnly ? (
                          <>
                            <span style={st("font-size:calc(var(--text-sm) + 0.5px);line-height:1.55;color:var(--fg-muted)")}>
                              {trx("It is your arrival day. Anything to change, ring us on {phone}.", { phone: <a href={v.telHref} style={st("font-family:var(--app-font-mono)")}>{v.phone}</a> })}
                            </span>
                          </>
                        ) : null}
                      </div>
                      {" "}
                      <div style={st("display:flex;align-items:flex-start;gap:11px;padding:11px 0")}>
                        <span data-icon="bell" style={st("display:inline-flex;inline-size:15px;block-size:15px;color:var(--fg-subtle);flex:0 0 auto;margin-block-start:2px")}><Icon name={"bell"} /></span>
                        {" "}
                        <span style={st("font-size:calc(var(--text-sm) + 0.5px);line-height:1.55;color:var(--fg-muted)")}>
                          {tr("Coming in late, or wanting the room from earlier in the day? Reply to the email or ring us and we will work round it.")}
                        </span>
                      </div>
                    </div>
                  </div>
                  {" "}
                  <div style={st("display:flex;gap:10px;flex-wrap:wrap;margin-block-start:20px;justify-content:center")}>
                    <button onClick={v.cf.goOne} style={st("padding:11px 18px;border:0;border-radius:var(--radius-control);background:var(--accent);color:var(--accent-fg);font-size:calc(var(--text-sm) + 0.5px);font-weight:var(--weight-bold);cursor:pointer")} className={fx("filter:brightness(1.08)", "transform:scale(.97)")}>
                      {tr("See your reservation")}
                    </button>
                    {" "}
                    <button onClick={v.goHome} style={st("padding:11px 18px;border:1px solid var(--border-strong);border-radius:var(--radius-control);background:var(--surface);font-size:calc(var(--text-sm) + 0.5px);font-weight:var(--weight-bold);cursor:pointer")} className={fx("background:var(--surface-2)", null)}>
                      {tr("Back to the front page")}
                    </button>
                  </div>
                  </>
                  ) : null}
                </section>
              </>
            ) : null}
            {" "}
            {v.showSignin ? (
              <>
                <section data-screen-label="Sign in" style={st("animation:wh-fade .22s ease-out;max-inline-size:560px;margin-inline:auto")}>
                  <h1 style={st(`margin:0 0 6px;font-size:${v.h1Size};font-weight:var(--weight-heavy);letter-spacing:-.02em`)}>
                    {tr("Your reservation")}
                  </h1>
                  {" "}
                  <p style={st("margin:0 0 20px;font-size:calc(var(--text-md) + 0.5px);line-height:1.6;color:var(--fg-muted);text-wrap:pretty")}>
                    {tr("Type the email you reserved with. We will send you a link to your reservations — it works for 20 minutes, once.")}
                  </p>
                  {" "}
                  {v.au.endedOn ? (
                    <>
                      <p role="status" style={st("margin:0 0 14px;padding:10px 13px;border:1px solid var(--warn);border-radius:var(--radius-control);background:var(--warn-soft);font-size:calc(var(--text-sm) + 0.5px);line-height:1.5")}>
                        {v.au.ended}
                      </p>
                    </>
                  ) : null}
                  {v.au.formOn ? (
                    <>
                      <div style={st("background:var(--surface);border:1px solid var(--border-strong);border-radius:calc(var(--radius-card) - 1px);padding:18px")}>
                        <div style={st("display:flex;flex-direction:column;gap:6px")}>
                          <label htmlFor="au-email" style={st("font-size:var(--text-xs);font-weight:var(--weight-bold);color:var(--fg-muted)")}>
                            {tr("Email")}
                          </label>
                          {" "}
                          <input id="au-email" type="email" inputMode="email" autoComplete="email" value={v.au.email ?? ""} onChange={v.au.onEmail} onKeyDown={v.au.onEmailKey} placeholder={tr("you@example.com")} aria-invalid={v.au.emailInv} aria-describedby="au-email-err" style={st(`padding:11px 12px;border:1px solid ${v.au.emailBorder};border-radius:var(--radius-control);background:var(--surface-2);font-family:var(--app-font-mono);font-size:calc(var(--text-sm) + 0.5px)`)} />
                          {" "}
                          {v.au.emailErrOn ? (
                            <>
                              <span id="au-email-err" style={st("font-size:var(--text-xs);font-weight:var(--weight-bold);color:var(--danger)")}>
                                {v.au.emailErr}
                              </span>
                            </>
                          ) : null}
                        </div>
                        {" "}
                        <button onClick={v.au.send} aria-busy={v.au.busy} style={st("inline-size:100%;margin-block-start:14px;padding:12px;border:0;border-radius:var(--radius-control);background:var(--accent);color:var(--accent-fg);font-size:var(--text-md);font-weight:var(--weight-bold);cursor:pointer;display:flex;align-items:center;justify-content:center;gap:9px")} className={fx("filter:brightness(1.08)", "transform:scale(.97)")}>
                          {v.au.busy ? (
                            <>
                              <span aria-hidden="true" style={st("inline-size:14px;block-size:14px;border-radius:var(--radius-pill);border:2px solid currentColor;border-inline-end-color:transparent;animation:wh-spin .7s linear infinite")}></span>
                            </>
                          ) : null}
                          {v.au.sendLabel}
                        </button>
                      </div>
                    </>
                  ) : null}
                  {" "}
                  {v.au.sentOn ? (
                    <>
                      <div style={st("background:var(--surface);border:1px solid var(--border-strong);border-radius:calc(var(--radius-card) - 1px);padding:18px")}>
                        <div style={st("display:flex;align-items:flex-start;gap:12px")}>
                          <span style={st("inline-size:40px;block-size:40px;border-radius:calc(var(--radius-control) + 1px);background:var(--accent-soft);color:var(--accent);display:grid;place-items:center;flex:0 0 auto")}>
                            <span data-icon="mail" style={st("display:inline-flex;inline-size:19px;block-size:19px")}><Icon name={"mail"} /></span>
                          </span>
                          {" "}
                          <div style={st("min-inline-size:0")}>
                            <h2 style={st("margin:0;font-size:calc(var(--text-base) + 1px);font-weight:var(--weight-heavy)")}>
                              {tr("Check your email")}
                            </h2>
                            {" "}
                            <p role="status" style={st("margin:5px 0 0;font-size:calc(var(--text-sm) + 0.5px);line-height:1.6;color:var(--fg-muted);overflow-wrap:anywhere")}>
                              {v.au.sentLine}
                            </p>
                          </div>
                        </div>
                        {" "}
                        <div style={st("margin-block-start:16px;padding-block-start:15px;border-block-start:1px solid var(--border)")}>
                          <div id="au-code-l" style={st("font-size:var(--text-xs);font-weight:var(--weight-bold);color:var(--fg-muted)")}>
                            {tr("Or type the 6-digit code from the same email")}
                          </div>
                          {" "}
                          <div role="group" aria-labelledby="au-code-l" dir="ltr" style={st("display:grid;grid-template-columns:repeat(6,minmax(0,46px));gap:8px;margin-block-start:9px")}>
                            {(v.au.boxes ?? []).map((b: any, i_b: number) => (
                              <Fragment key={i_b}>
                                <input value={b.v ?? ""} onChange={b.onChange} onKeyDown={b.onKey} data-code={b.dc} inputMode="numeric" autoComplete="one-time-code" maxLength={6} aria-label={b.label} aria-invalid={v.au.codeInv} aria-describedby="au-code-err" disabled={b.locked} style={st("block-size:50px;min-inline-size:0;text-align:center;border:1px solid var(--border-control);border-radius:var(--radius-control);background:var(--surface-2);font-family:var(--app-font-mono);font-size:calc(var(--text-xl) - 1px);font-weight:var(--weight-bold)")} />
                              </Fragment>
                            ))}
                          </div>
                          {" "}
                          {v.au.codeErrOn ? (
                            <>
                              <div id="au-code-err" role="alert" style={st("display:flex;align-items:flex-start;gap:8px;margin-block-start:11px;font-size:calc(var(--text-xs) + 0.5px);font-weight:var(--weight-bold);color:var(--danger)")}>
                                <span data-icon="circle-alert" style={st("display:inline-flex;inline-size:14px;block-size:14px;flex:0 0 auto;margin-block-start:2px")}><Icon name={"circle-alert"} /></span>
                                {v.au.codeErr}
                              </div>
                            </>
                          ) : null}
                        </div>
                        {" "}
                        <div style={st("display:flex;gap:9px;flex-wrap:wrap;margin-block-start:15px")}>
                          <button onClick={v.au.resend} disabled={v.au.cantResend} style={st(`padding:9px 14px;border:1px solid var(--border-strong);border-radius:var(--radius-control);background:var(--surface);color:${v.au.resendFg};font-size:calc(var(--text-xs) + 0.5px);font-weight:var(--weight-bold);cursor:pointer`)} className={fx("background:var(--surface-2)", null)}>
                            {v.au.resendLabel}
                          </button>
                          {" "}
                          <button onClick={v.au.different} style={st("padding:9px 14px;border:0;border-radius:var(--radius-control);background:transparent;color:var(--fg-muted);font-size:calc(var(--text-xs) + 0.5px);font-weight:var(--weight-bold);cursor:pointer")} className={fx("background:var(--surface-2)", null)}>
                            {tr("Use a different email")}
                          </button>
                        </div>
                      </div>
                    </>
                  ) : null}
                  {" "}
                  {v.au.linkOn ? (
                    <>
                      <div style={st("background:var(--surface);border:1px solid var(--border-strong);border-radius:calc(var(--radius-card) - 1px);padding:24px 18px;text-align:center")}>
                        <span style={st("inline-size:52px;block-size:52px;border-radius:var(--radius-pill);background:var(--accent-soft);color:var(--accent);display:inline-grid;place-items:center")}>
                          <span data-icon="mail-open" style={st("display:inline-flex;inline-size:24px;block-size:24px")}><Icon name={"mail-open"} /></span>
                        </span>
                        {" "}
                        <h2 style={st("margin:12px 0 0;font-size:var(--text-lg);font-weight:var(--weight-heavy)")}>
                          {tr("Your link is ready")}
                        </h2>
                        {" "}
                        <p style={st("margin:7px auto 0;max-inline-size:40ch;font-size:calc(var(--text-sm) + 0.5px);line-height:1.6;color:var(--fg-muted)")}>
                          {tr("Press Continue to open your reservations on this device.")}
                        </p>
                        {" "}
                        <button onClick={v.au.cont} style={st("margin-block-start:16px;padding:12px 26px;border:0;border-radius:var(--radius-control);background:var(--accent);color:var(--accent-fg);font-size:var(--text-md);font-weight:var(--weight-bold);cursor:pointer")} className={fx("filter:brightness(1.08)", "transform:scale(.97)")}>
                          {tr("Continue")}
                        </button>
                      </div>
                    </>
                  ) : null}
                  {" "}
                  {v.au.expiredOn ? (
                    <>
                      <div style={st("background:var(--surface);border:1px solid var(--border-strong);border-radius:calc(var(--radius-card) - 1px);padding:18px")}>
                        <div role="alert" style={st("display:flex;align-items:flex-start;gap:9px;padding:12px 13px;border-radius:calc(var(--radius-control) + 1px);background:var(--warn-soft);color:var(--warn);font-size:calc(var(--text-sm) + 0.5px);font-weight:var(--weight-bold);line-height:1.5")}>
                          <span data-icon="unplug" style={st("display:inline-flex;inline-size:16px;block-size:16px;flex:0 0 auto;margin-block-start:2px")}><Icon name={"unplug"} /></span>
                          {tr("That link has expired or was already used.")}
                        </div>
                        {" "}
                        <button onClick={v.au.again} style={st("margin-block-start:14px;padding:11px 18px;border:0;border-radius:var(--radius-control);background:var(--accent);color:var(--accent-fg);font-size:calc(var(--text-sm) + 0.5px);font-weight:var(--weight-bold);cursor:pointer")} className={fx("filter:brightness(1.08)", null)}>
                          {tr("Send me a new link")}
                        </button>
                      </div>
                    </>
                  ) : null}
                </section>
              </>
            ) : null}
            {" "}
            {v.showList ? (
              <>
                <section data-screen-label="Your reservations" style={st("animation:wh-fade .22s ease-out;max-inline-size:760px;margin-inline:auto")}>
                  <div style={st("display:flex;align-items:flex-end;justify-content:space-between;gap:14px;flex-wrap:wrap")}>
                    <div style={st("min-inline-size:0")}>
                      <h1 style={st(`margin:0;font-size:${v.h1Size};font-weight:var(--weight-heavy);letter-spacing:-.02em`)}>
                        {tr("Your reservations")}
                      </h1>
                      {" "}
                      <div style={st("font-family:var(--app-font-mono);font-size:calc(var(--text-xs) + 0.5px);color:var(--fg-muted);margin-block-start:6px;overflow-wrap:anywhere")}>
                        {v.ls.email}
                      </div>
                    </div>
                    {" "}
                    <div style={st("position:relative;display:flex;gap:7px")}>
                      <button onClick={v.ls.signOut} style={st("display:flex;align-items:center;gap:7px;padding:9px 14px;border:1px solid var(--border-strong);border-radius:var(--radius-control);background:var(--surface);font-size:calc(var(--text-xs) + 0.5px);font-weight:var(--weight-bold);cursor:pointer")} className={fx("background:var(--surface-2)", null)}>
                        <span data-icon="log-out" style={st("display:inline-flex;inline-size:14px;block-size:14px")}><Icon name={"log-out"} /></span>
                        {tr("Sign out")}
                      </button>
                      {" "}
                      {v.ls.moreOn ? (
                        <>
                      <button onClick={v.ls.toggleMenu} aria-haspopup="menu" aria-expanded={v.ls.menuExpanded} aria-label={tr("More")} title={tr("More")} style={st("inline-size:37px;block-size:37px;display:grid;place-items:center;border:1px solid var(--border-control);border-radius:var(--radius-control);background:var(--surface);cursor:pointer;color:var(--fg-muted)")} className={fx("background:var(--surface-2)", null)}>
                        <span data-icon="ellipsis" style={st("display:inline-flex;inline-size:16px;block-size:16px")}><Icon name={"ellipsis"} /></span>
                      </button>
                      {" "}
                      {v.ls.menuOpen ? (
                        <>
                          <div role="menu" style={st("position:absolute;inset-block-start:calc(100% + 6px);inset-inline-end:0;inline-size:230px;padding:5px;border-radius:calc(var(--radius-control) + 2px);background:var(--surface);border:1px solid var(--border-strong);box-shadow:var(--shadow-lift);z-index:20;display:flex;flex-direction:column;gap:2px;animation:wh-pop .14s ease-out")}>
                            {v.ls.allOn ? (
                            <button role="menuitem" onClick={v.ls.signOutAll} style={st("display:flex;align-items:center;gap:8px;padding:9px 10px;border:0;border-radius:calc(var(--radius-chip) + 2px);background:transparent;font-size:var(--text-sm);font-weight:var(--weight-semibold);cursor:pointer;text-align:start")} className={fx("background:var(--surface-3)", null)}>
                              <span data-icon="monitor-smartphone" style={st("display:inline-flex;inline-size:14px;block-size:14px;color:var(--fg-subtle)")}><Icon name={"monitor-smartphone"} /></span>
                              {tr("Sign out on every device")}
                            </button>
                            ) : null}
                            {" "}
                            {v.ls.deleteOn ? (
                            <button role="menuitem" onClick={v.ls.askDelete} style={st("display:flex;align-items:center;gap:8px;padding:9px 10px;border:0;border-radius:calc(var(--radius-chip) + 2px);background:transparent;color:var(--danger);font-size:var(--text-sm);font-weight:var(--weight-semibold);cursor:pointer;text-align:start")} className={fx("background:var(--danger-soft)", null)}>
                              <span data-icon="trash-2" style={st("display:inline-flex;inline-size:14px;block-size:14px")}><Icon name={"trash-2"} /></span>
                              {tr("Delete my details")}
                            </button>
                            ) : null}
                          </div>
                        </>
                      ) : null}
                        </>
                      ) : null}
                    </div>
                  </div>
                  {" "}
                  <div style={st("display:flex;flex-direction:column;gap:18px;margin-block-start:20px")}>
                    {(v.ls.groups ?? []).map((g: any, i_g: number) => (
                      <Fragment key={i_g}>
                        <div>
                          <h2 style={st("margin:0 0 9px;font-size:calc(var(--text-2xs) + 0.5px);font-weight:var(--weight-heavy);letter-spacing:.07em;text-transform:uppercase;color:var(--fg-subtle)")}>
                            {g.title}
                          </h2>
                          {" "}
                          <div style={st("background:var(--surface);border:1px solid var(--border);border-radius:calc(var(--radius-card) - 2px);overflow:hidden")}>
                            {(g.rows ?? []).map((r: any, i_r: number) => (
                              <Fragment key={i_r}>
                                <button onClick={r.go} style={st("inline-size:100%;display:flex;align-items:center;gap:13px;padding:14px 16px;border:0;border-block-end:1px solid var(--border);background:transparent;cursor:pointer;text-align:start")} className={fx("background:var(--surface-2)", null)}>
                                  <span style={st(`inline-size:10px;block-size:40px;border-radius:calc(var(--radius-chip) - 1px);background:${r.flat};flex:0 0 auto`)}></span>
                                  {" "}
                                  <span style={st("flex:1;min-inline-size:0")}>
                                    <span style={st("display:flex;align-items:center;gap:8px;flex-wrap:wrap")}>
                                      <span style={st("font-family:var(--app-font-mono);font-size:calc(var(--text-sm) + 0.5px);font-weight:var(--weight-bold)")}>
                                        {r.ref}
                                      </span>
                                      {" "}
                                      <span style={st(`font-size:calc(var(--text-2xs) - 0.5px);font-weight:var(--weight-bold);padding:3px 9px;border-radius:var(--radius-pill);background:${r.pillBg};color:${r.pillFg}`)}>
                                        {r.pill}
                                      </span>
                                    </span>
                                    {" "}
                                    <span style={st("display:block;font-size:calc(var(--text-sm) + 0.5px);font-weight:var(--weight-bold);margin-block-start:4px")}>
                                      {r.typeName}
                                    </span>
                                    {" "}
                                    <span style={st("display:flex;gap:6px;flex-wrap:wrap;font-family:var(--app-font-mono);font-size:calc(var(--text-2xs) + 0.5px);color:var(--fg-subtle);margin-block-start:2px")}>
                                      <span>
                                        {r.range}
                                      </span>
                                      <span>
                                        {"·"}
                                      </span>
                                      <span>
                                        {r.nights}
                                      </span>
                                      <span>
                                        {"·"}
                                      </span>
                                      <span>
                                        {r.guests}
                                      </span>
                                    </span>
                                  </span>
                                  {" "}
                                  <span style={st("font-size:calc(var(--text-xs) + 0.5px);font-weight:var(--weight-bold);color:var(--accent);flex:0 0 auto")}>
                                    {tr("Open")}
                                  </span>
                                </button>
                              </Fragment>
                            ))}
                          </div>
                        </div>
                      </Fragment>
                    ))}
                    {" "}
                    {v.ls.empty ? (
                      <>
                        <div style={st("padding:22px;border:1px dashed var(--border-strong);border-radius:calc(var(--radius-card) - 2px);text-align:center;font-size:calc(var(--text-sm) + 0.5px);color:var(--fg-muted)")}>
                          {tr("Nothing is booked under this email.")}
                        </div>
                      </>
                    ) : null}
                  </div>
                </section>
              </>
            ) : null}
            {" "}
            {v.showOne ? (
              <>
                <section data-screen-label="One reservation" style={st("animation:wh-fade .22s ease-out;max-inline-size:760px;margin-inline:auto")}>
                  <button onClick={v.on.leave} style={st("display:flex;align-items:center;gap:7px;padding:7px 11px;margin-block-end:16px;border:1px solid var(--border-strong);border-radius:calc(var(--radius-control) - 1px);background:var(--surface);font-size:calc(var(--text-xs) + 0.5px);font-weight:var(--weight-bold);color:var(--fg-muted);cursor:pointer")} className={fx("background:var(--surface-2)", null)}>
                    <span data-icon="arrow-left" style={st("display:inline-flex;inline-size:14px;block-size:14px")}><Icon name={"arrow-left"} /></span>
                    {v.on.leaveLabel}
                  </button>
                  {" "}
                  <div style={st("background:var(--surface);border:1px solid var(--border-strong);border-radius:var(--radius-card);overflow:hidden;box-shadow:var(--shadow)")}>
                    <div style={st("padding:18px 20px;display:flex;align-items:flex-start;gap:13px;border-block-end:1px solid var(--border);background:var(--surface-2)")}>
                      <span style={st(`inline-size:48px;block-size:48px;border-radius:calc(var(--radius-control) + 1px);background:${v.on.tint};flex:0 0 auto;display:grid;place-items:center`)}>
                        <span data-icon={v.on.icon} style={st("display:inline-flex;inline-size:24px;block-size:24px;color:var(--wh-tint-icon)")}><Icon name={v.on.icon} /></span>
                      </span>
                      {" "}
                      <div style={st("min-inline-size:0;flex:1")}>
                        <div style={st("display:flex;align-items:center;gap:9px;flex-wrap:wrap")}>
                          <span style={st("font-family:var(--app-font-mono);font-size:calc(var(--text-md) + 0.5px);font-weight:var(--weight-bold)")}>
                            {v.on.ref}
                          </span>
                          {" "}
                          <span style={st(`font-size:var(--text-2xs);font-weight:var(--weight-bold);padding:3px 9px;border-radius:var(--radius-pill);background:${v.on.stateBg};color:${v.on.stateFg}`)}>
                            {v.on.state}
                          </span>
                          {" "}
                          <span style={st("margin-inline-start:auto;font-family:var(--app-font-mono);font-size:var(--text-xs);color:var(--fg-subtle)")}>
                            {v.on.daysAhead}
                          </span>
                        </div>
                        {" "}
                        <h1 style={st("margin:4px 0 0;font-size:calc(var(--text-base) + 0.5px);font-weight:var(--weight-heavy)")}>
                          {v.on.name}
                        </h1>
                        {" "}
                        <div style={st("font-size:var(--text-sm);color:var(--fg-muted);margin-block-start:3px")}>
                          {v.on.typeName}{" · "}
                          <span style={st("font-family:var(--app-font-mono)")}>
                            {v.on.range}
                          </span>
                          {" · "}{v.on.nightsLabel}{" · "}{v.on.guestsLabel}
                        </div>
                      </div>
                    </div>
                    {" "}
                    {v.on.live ? (
                      <>
                        <div style={st("padding:18px 20px;border-block-end:1px solid var(--border)")}>
                          <h2 style={st("margin:0 0 12px;font-size:var(--text-sm);font-weight:var(--weight-heavy);letter-spacing:.06em;text-transform:uppercase;color:var(--fg-subtle)")}>
                            {tr("Add something")}
                          </h2>
                          {" "}
                          <div style={st("display:flex;flex-direction:column;gap:9px")}>
                            {(v.on.extras ?? []).map((e: any, i_e: number) => (
                              <Fragment key={i_e}>
                                <button onClick={e.toggle} aria-pressed={e.pressed} aria-busy={e.ariaBusy} disabled={e.busy} style={st(`display:flex;align-items:center;gap:13px;padding:12px 13px;border:1px solid ${e.border};border-radius:calc(var(--radius-control) + 2px);background:${e.bg};opacity:${e.opacity};cursor:pointer;text-align:start`)}>
                                  <span style={st("inline-size:32px;block-size:32px;border-radius:calc(var(--radius-control) - 1px);background:var(--surface-3);color:var(--fg-muted);display:grid;place-items:center;flex:0 0 auto")}>
                                    <span data-icon={e.icon} style={st("display:inline-flex;inline-size:16px;block-size:16px")}><Icon name={e.icon} /></span>
                                  </span>
                                  {" "}
                                  <span style={st("flex:1;min-inline-size:0")}>
                                    <span style={st("display:block;font-size:calc(var(--text-sm) + 0.5px);font-weight:var(--weight-bold)")}>
                                      {e.label}
                                    </span>
                                    {" "}
                                    {e.busy ? (
                                      <>
                                        <span style={st("display:block;font-size:var(--text-xs);font-weight:var(--weight-bold);color:var(--accent);margin-block-start:2px")}>
                                          {e.busyLabel}
                                        </span>
                                      </>
                                    ) : null}
                                    {" "}
                                    {e.idle ? (
                                      <>
                                        <span style={st("display:block;font-size:var(--text-xs);color:var(--fg-subtle);margin-block-start:2px")}>
                                          {e.how}
                                        </span>
                                      </>
                                    ) : null}
                                  </span>
                                  {" "}
                                  <span style={st(`font-family:var(--app-font-mono);font-size:var(--text-sm);font-weight:var(--weight-bold);color:${e.amtFg};white-space:nowrap`)}>
                                    {e.amount}
                                  </span>
                                  {" "}
                                  <span style={st(`inline-size:40px;block-size:23px;border-radius:var(--radius-pill);background:${e.trackBg};position:relative;flex:0 0 auto;transition:background .16s`)}>
                                    <span style={st(`position:absolute;inset-block-start:3px;inset-inline-start:${e.knobStart};inline-size:17px;block-size:17px;border-radius:var(--radius-pill);background:var(--wh-knob);box-shadow:var(--wh-knob-shadow);transition:inset-inline-start .16s`)}></span>
                                  </span>
                                </button>
                              </Fragment>
                            ))}
                          </div>
                          {" "}
                          {v.on.refusedOn ? (
                            <>
                              <div role="alert" style={st("display:flex;align-items:center;gap:8px;margin-block-start:10px;font-size:calc(var(--text-xs) + 0.5px);font-weight:var(--weight-bold);color:var(--danger)")}>
                                <span data-icon="circle-alert" style={st("display:inline-flex;inline-size:14px;block-size:14px")}><Icon name={"circle-alert"} /></span>
                                {v.on.refused}
                              </div>
                            </>
                          ) : null}
                          {" "}
                          <label style={st("display:flex;flex-direction:column;gap:6px;margin-block-start:16px;max-inline-size:320px")}>
                            <span style={st("font-size:var(--text-xs);font-weight:var(--weight-bold);color:var(--fg-muted)")}>
                              {tr("What time do you think you will get here?")}
                            </span>
                            {" "}
                            <select value={v.on.arrivalTime} onChange={v.on.onTime} style={st("padding:10px 12px;border:1px solid var(--border-control);border-radius:var(--radius-control);background:var(--surface-2);font-size:calc(var(--text-sm) + 0.5px);cursor:pointer")}>
                              {(v.on.times ?? []).map((t: any, i_t: number) => (
                                <Fragment key={i_t}>
                                  <option value={t.value}>
                                    {t.label}
                                  </option>
                                </Fragment>
                              ))}
                            </select>
                          </label>
                        </div>
                      </>
                    ) : null}
                    {" "}
                    <div style={st("padding:6px 20px 4px")}>
                      {(v.on.rows ?? []).map((r: any, i_r: number) => (
                        <Fragment key={i_r}>
                          <div style={st("display:flex;align-items:center;gap:10px;padding:9px 0;border-block-end:1px solid var(--border)")}>
                            <span style={st("font-size:calc(var(--text-xs) + 0.5px);color:var(--fg-muted);min-inline-size:0")}>
                              {r.label}
                            </span>
                            {" "}
                            <span style={st("margin-inline-start:auto;font-family:var(--app-font-mono);font-size:var(--text-sm);font-weight:var(--weight-semibold);white-space:nowrap")}>
                              {r.amount}
                            </span>
                          </div>
                        </Fragment>
                      ))}
                      {" "}
                      <div style={st("display:flex;align-items:center;gap:10px;padding:12px 0 16px")}>
                        <span style={st("font-size:var(--text-md);font-weight:var(--weight-heavy)")}>
                          {v.on.dueLabel}
                        </span>
                        {" "}
                        <span style={st("margin-inline-start:auto;font-family:var(--app-font-mono);font-size:calc(var(--text-xl) - 1px);font-weight:var(--weight-bold);letter-spacing:-.02em")}>
                          {v.on.due}
                        </span>
                      </div>
                    </div>
                    {" "}
                    {v.on.live ? (
                      <>
                        <div style={st("padding:18px 20px;border-block-start:1px solid var(--border);background:var(--surface-2)")}>
                          {v.on.inside ? (
                            <>
                              <div style={st("display:flex;align-items:flex-start;gap:9px;padding:13px 14px;border-radius:calc(var(--radius-control) + 2px);background:var(--warn-soft);color:var(--warn);font-size:var(--text-sm);font-weight:var(--weight-semibold);line-height:1.55;margin-block-end:13px")}>
                                <span data-icon="triangle-alert" style={st("display:inline-flex;inline-size:16px;block-size:16px;flex:0 0 auto;margin-block-start:1px")}><Icon name={"triangle-alert"} /></span>
                                <span>
                                  {v.on.insideMsg}
                                </span>
                              </div>
                            </>
                          ) : null}
                          {" "}
                          {v.on.outside ? (
                            <>
                              <div style={st("display:flex;align-items:flex-start;gap:9px;padding:13px 14px;border-radius:calc(var(--radius-control) + 2px);background:var(--pos-soft);color:var(--pos);font-size:var(--text-sm);font-weight:var(--weight-semibold);line-height:1.55;margin-block-end:13px")}>
                                <span data-icon="shield-check" style={st("display:inline-flex;inline-size:16px;block-size:16px;flex:0 0 auto;margin-block-start:1px")}><Icon name={"shield-check"} /></span>
                                <span>
                                  {v.on.outsideMsg}
                                </span>
                              </div>
                            </>
                          ) : null}
                          {" "}
                          <div style={st("display:flex;gap:10px;flex-wrap:wrap")}>
                            <button onClick={v.on.askCancel} style={st("padding:10px 16px;border:1px solid var(--border-strong);border-radius:var(--radius-control);background:transparent;color:var(--danger);font-size:var(--text-sm);font-weight:var(--weight-bold);cursor:pointer")} className={fx("background:var(--danger-soft)", null)}>
                              {tr("Cancel this reservation")}
                            </button>
                            {" "}
                            {v.on.canChange ? (
                              <>
                                <button onClick={v.on.openChg} style={st("display:flex;align-items:center;gap:7px;padding:10px 16px;border:1px solid var(--border-strong);border-radius:var(--radius-control);background:var(--surface);font-size:var(--text-sm);font-weight:var(--weight-bold);cursor:pointer")} className={fx("background:var(--surface-3)", null)}>
                                  <span data-icon="calendar-range" style={st("display:inline-flex;inline-size:14px;block-size:14px")}><Icon name={"calendar-range"} /></span>
                                  {tr("Change the dates")}
                                </button>
                              </>
                            ) : null}
                            {" "}
                            <button onClick={v.on.leave} style={st("padding:10px 16px;border:1px solid var(--border-strong);border-radius:var(--radius-control);background:var(--surface);font-size:var(--text-sm);font-weight:var(--weight-bold);cursor:pointer")} className={fx("background:var(--surface-3)", null)}>
                              {tr("Leave it as it is")}
                            </button>
                          </div>
                          {" "}
                          {v.on.ringChange ? (
                            <>
                              <p style={st("margin:12px 0 0;font-size:var(--text-sm);line-height:1.55;color:var(--fg-muted)")}>
                                {trx("To change the dates now, ring us on {phone}.", { phone: <a href={v.telHref} style={st("font-family:var(--app-font-mono)")}>{v.phone}</a> })}
                              </p>
                            </>
                          ) : null}
                        </div>
                      </>
                    ) : null}
                    {" "}
                    {v.on.dead ? (
                      <>
                        <div style={st("padding:18px 20px;border-block-start:1px solid var(--border);background:var(--surface-2);font-size:calc(var(--text-sm) + 0.5px);color:var(--fg-muted);line-height:1.6;display:flex;flex-direction:column;gap:12px")}>
                          {v.on.cxOn ? (
                            <div role="status" style={st(`display:flex;align-items:flex-start;gap:9px;padding:13px 14px;border-radius:calc(var(--radius-control) + 2px);background:${v.on.cxBg};color:${v.on.cxFg};font-size:calc(var(--text-sm) + 0.5px);font-weight:var(--weight-bold);line-height:1.55`)}>
                              <span data-icon={v.on.cxIcon} style={st("display:inline-flex;inline-size:16px;block-size:16px;flex:0 0 auto;margin-block-start:2px")}><Icon name={v.on.cxIcon} /></span>
                              <span>{v.on.cx}</span>
                            </div>
                          ) : null}
                          {v.on.deadNote ? <span>{v.on.deadPhone ? trx(v.on.deadNote, { phone: <a href={v.telHref} style={st("font-family:var(--app-font-mono)")}>{v.phone}</a>, day: v.on.deadDay }) : v.on.deadNote}</span> : null}
                        </div>
                      </>
                    ) : null}
                  </div>
                  {" "}
                  {v.on.canRelink ? (
                    <>
                      <div style={st("display:flex;align-items:center;gap:10px 12px;flex-wrap:wrap;margin-block-start:14px;padding:12px 16px;background:var(--surface-2);border:1px solid var(--border);border-radius:calc(var(--radius-control) + 3px)")}>
                        <span style={st("flex:1;min-inline-size:200px;font-size:calc(var(--text-xs) + 0.5px);line-height:1.5;color:var(--fg-muted)")}>
                          {tr("Your confirmation link stops working and we email you a new one.")}
                        </span>
                        {" "}
                        <button onClick={v.on.relink} style={st("display:flex;align-items:center;gap:7px;padding:8px 13px;border:1px solid var(--border-strong);border-radius:calc(var(--radius-control) - 1px);background:var(--surface);font-size:calc(var(--text-xs) + 0.5px);font-weight:var(--weight-bold);color:var(--fg-muted);cursor:pointer")} className={fx("background:var(--surface-3)", null)}>
                          <span data-icon="link" style={st("display:inline-flex;inline-size:14px;block-size:14px")}><Icon name={"link"} /></span>
                          {tr("Make a new link")}
                        </button>
                      </div>
                    </>
                  ) : null}
                </section>
              </>
            ) : null}
            {" "}
            {v.showGiftCard ? (
              <>
                <section style={st("animation:wh-fade .22s ease-out;max-inline-size:480px;margin-inline:auto;padding-block:20px")}>
                  <h1 tabIndex={-1} style={st(`margin:0;font-size:${v.h1Size};font-weight:var(--weight-heavy);letter-spacing:-.02em`)}>
                    {tr("Gift card balance")}
                  </h1>
                  <p style={st("margin:10px 0 0;font-size:var(--text-md);line-height:1.6;color:var(--fg-muted);text-wrap:pretty")}>
                    {tr("Type the code on your gift card to see what is on it.")}
                  </p>
                  <div style={st("margin-block-start:18px;padding:18px;border:1px solid var(--border);border-radius:calc(var(--radius-card) - 2px);background:var(--surface)")}>
                    <label htmlFor="gc-code" style={st("display:block;font-size:var(--text-xs);font-weight:var(--weight-bold);color:var(--fg-muted);margin-block-end:6px")}>
                      {tr("Gift card code")}
                    </label>
                    <div style={st("display:flex;gap:8px;flex-wrap:wrap")}>
                      <input id="gc-code" value={v.gc.code ?? ""} onChange={v.gc.onCode} onKeyDown={v.gc.onKey} placeholder="GC-0000-0000-0000" autoComplete="off" autoCapitalize="characters" spellCheck={false} aria-invalid={v.gc.inv} aria-describedby="gc-err" style={st(`flex:1;min-inline-size:200px;padding:11px 12px;border:1px solid ${v.gc.border};border-radius:var(--radius-control);background:var(--surface-2);color:var(--fg);font-family:var(--app-font-mono);font-size:var(--text-md);font-weight:var(--weight-semibold);text-transform:uppercase;direction:ltr`)} />
                      <button type="button" onClick={v.gc.check} aria-disabled={v.gc.busyAttr} aria-busy={v.gc.busyAttr} style={st("padding:11px 16px;border:0;border-radius:var(--radius-control);background:var(--accent);color:var(--accent-fg);font-size:calc(var(--text-sm) + 0.5px);font-weight:var(--weight-bold);cursor:pointer;white-space:nowrap")}>
                        {v.gc.btnLabel}
                      </button>
                    </div>
                    {v.gc.errOn ? (
                      <div id="gc-err" role="alert" style={st("margin-block-start:9px;font-size:var(--text-sm);font-weight:var(--weight-bold);line-height:1.5;color:var(--danger)")}>
                        {v.gc.err}
                      </div>
                    ) : null}
                    {/* Always there, empty until the house has answered: what arrives in it is read out. */}
                    <div role="status" aria-live="polite" style={st(v.gc.cardOn ? "margin-block-start:14px;padding:14px;border-radius:calc(var(--radius-control) + 2px);background:var(--surface-2);border:1px solid var(--border)" : "")}>
                      {v.gc.cardOn ? (
                        <>
                        <div style={st("font-size:var(--text-xs);font-weight:var(--weight-bold);color:var(--fg-muted)")}>
                          {tr("On the card")}
                        </div>
                        <div style={st("margin-block-start:4px;font-family:var(--app-font-mono);font-size:calc(var(--text-2xl) + 2px);font-weight:var(--weight-bold);letter-spacing:-.02em")}>
                          {v.gc.balance}
                        </div>
                        <div style={st("margin-block-start:6px;font-size:var(--text-sm);color:var(--fg-muted)")}>
                          {v.gc.expiry}
                        </div>
                                              </>
                      ) : null}
                    </div>
                  </div>
                </section>
              </>
            ) : null}
            {" "}
            {v.show404 ? (
              <>
                <section style={st("animation:wh-fade .22s ease-out;max-inline-size:560px;margin-inline:auto;text-align:center;padding-block:40px 20px")}>
                  <div style={st("font-family:var(--font-mono);font-size:calc(var(--text-4xl) + 6px);font-weight:var(--weight-bold);letter-spacing:-.03em;color:var(--fg-subtle)")}>
                    {"404"}
                  </div>
                  {" "}
                  <h1 style={st("margin:14px 0 0;font-size:var(--text-2xl);font-weight:var(--weight-heavy);letter-spacing:-.02em")}>
                    {tr("That page is not here")}
                  </h1>
                  {" "}
                  <p style={st("margin:12px 0 0;font-size:calc(var(--text-md) + 0.5px);line-height:1.6;color:var(--fg-muted);text-wrap:pretty")}>
                    {tr("The rooms, the rates and what is included are all on the front page.")}
                  </p>
                  {" "}
                  <div style={st("display:flex;gap:10px;flex-wrap:wrap;justify-content:center;margin-block-start:22px")}>
                    <button onClick={v.goHome} style={st("padding:11px 18px;border:0;border-radius:var(--radius-control);background:var(--accent);color:var(--accent-fg);font-size:calc(var(--text-sm) + 0.5px);font-weight:var(--weight-bold);cursor:pointer")} className={fx("filter:brightness(1.08)", "transform:scale(.97)")}>
                      {tr("The front page")}
                    </button>
                    {" "}
                    <button onClick={v.goRooms} style={st("padding:11px 18px;border:1px solid var(--border-strong);border-radius:var(--radius-control);background:var(--surface);font-size:calc(var(--text-sm) + 0.5px);font-weight:var(--weight-bold);cursor:pointer")} className={fx("background:var(--surface-2)", null)}>
                      {tr("See the rooms")}
                    </button>
                  </div>
                </section>
              </>
            ) : null}
          </div>
        </main>
        {" "}
        <footer style={st("border-block-start:1px solid var(--border);background:var(--surface)")}>
          <div style={st("max-inline-size:1120px;margin-inline:auto;padding:18px 22px;display:flex;flex-wrap:wrap;gap:12px;align-items:center;justify-content:space-between")}>
            <span style={st("font-size:calc(var(--text-xs) + 0.5px);color:var(--fg-subtle)")}>
              {v.footLine}
            </span>
            {" "}
            <div style={st("display:flex;align-items:center;gap:12px;flex-wrap:wrap")}>
              {v.cardsOn ? (
                <button type="button" onClick={v.goGiftCard} style={st("padding:0;border:0;background:transparent;font-size:calc(var(--text-xs) + 0.5px);font-weight:var(--weight-semibold);color:var(--fg-muted);text-decoration:underline;cursor:pointer")}>
                  {tr("Gift card balance")}
                </button>
              ) : null}
              <label style={st("display:flex;align-items:center;gap:8px;font-size:calc(var(--text-xs) + 0.5px);color:var(--fg-subtle)")}>
                <span data-icon="languages" style={st("display:inline-flex;inline-size:14px;block-size:14px")}><Icon name={"languages"} /></span>
                <span className="wh-sr">{v.langLabel}</span>
                <select value={v.lang} onChange={v.onLang} style={st("padding:6px 10px;border:1px solid var(--border-control);border-radius:calc(var(--radius-control) - 1px);background:var(--surface-2);font-size:calc(var(--text-xs) + 0.5px);font-weight:var(--weight-semibold)")}>
                  {(v.languages ?? []).map((o: any, i_o: number) => (
                    <Fragment key={i_o}>
                      <option value={o.value} lang={o.value}>
                        {o.label}
                      </option>
                    </Fragment>
                  ))}
                </select>
              </label>
            </div>
          </div>
        </footer>
      </>
    ) : null}
    </>
  );
}

/** The bank is confirming the payment: some ways take days; the room is kept, and the guest is not to pay again. */
function BankConfirming() {
  return (
    <div role="status" style={st("display:flex;align-items:flex-start;gap:10px;padding:14px 15px;border-radius:calc(var(--radius-control) + 2px);background:var(--info-soft);color:var(--info)")}>
      <span data-icon="hourglass" style={st("display:inline-flex;inline-size:17px;block-size:17px;flex:0 0 auto;margin-block-start:2px")}><Icon name={"hourglass"} /></span>
      <span style={st("display:flex;flex-direction:column;gap:4px")}>
        <span style={st("font-size:var(--text-md);font-weight:var(--weight-heavy)")}>{tr("Your bank is confirming the payment")}</span>
        <span style={st("font-size:var(--text-sm);line-height:1.55;color:var(--fg)")}>{tr("Some ways to pay take a few days. Your room is kept. Please don’t pay again. We’ll email you when it’s confirmed.")}</span>
      </span>
    </div>
  );
}

/** "Pay $185.30 now" again, for a payment that did not finish: off to the pay page once more. */
function PayAgain({ v }: { v: any }) {
  return (
    <button onClick={v.retry} aria-busy={v.retryBusy} disabled={v.paying} style={st("display:flex;align-items:center;gap:8px;padding:9px 14px;border:0;border-radius:var(--radius-control);background:var(--accent);color:var(--accent-fg);font-size:var(--text-sm);font-weight:var(--weight-bold);cursor:pointer")} className={fx("filter:brightness(1.08)", null)}>
      {v.paying ? <span aria-hidden="true" style={st("inline-size:13px;block-size:13px;border-radius:var(--radius-pill);border:2px solid currentColor;border-inline-end-color:transparent;animation:wh-spin .7s linear infinite")}></span> : <span data-icon="lock" style={st("display:inline-flex;inline-size:14px;block-size:14px")}><Icon name={"lock"} /></span>}
      {v.retryLabel}
    </button>
  );
}
