/**
 * THE LAST RELEASE (0.3.16) UPDATED IN PLACE, WITH THE FOLIOS A HOUSE ALREADY HAS.
 *
 * On SQLite, Postgres and MySQL, the released package (`CONTRACT_FROM_0316`: the bytes from downloads.adminium.dev,
 * checked against RELEASES.json) installed with Invoices & Receipts and its sample. Before the update the desk took
 * part of one stay's money, gave some of it back and voided a wrong payment; settled, checked out and e-mailed
 * another; cancelled a third. Then THIS build, as a house updates it. After it:
 *
 *   - every stay, charge, payment and credit reads exactly as it did, figure for figure, and the stays' new box for
 *     a company and its address is empty;
 *   - a folio from before prints with the same figures, and is sent after the guest has left, which 0.3.16 refused;
 *   - the front desk writes a company and its address on a stay, also one that has left, and the folio carries it,
 *     its figures unmoved.
 *
 * It runs with `ADMINIUM_CONTRACT=1` where a built Adminium, a built Invoices & Receipts and the released package
 * are, and says why it skipped otherwise. Its ports start at `CONTRACT_PORT_BASE` + 360, three an engine.
 */
import { readFileSync } from "node:fs";

import { afterAll, beforeAll, describe, expect, it } from "vitest";

import type { Row } from "../data/wire.ts";
import { appBundle, earlierBundle, earlierMissing, ENGINES, missing, missingAddOn, ok, PORTS_PER_ENGINE, type Engine } from "../testing/contract-harness.ts";
import { standUp, type Stand } from "../testing/contract-stand.ts";

const base = missing() ?? missingAddOn("invoices");
const why = base ?? earlierMissing("CONTRACT_FROM_0316");
if (why !== null && process.env["ADMINIUM_REQUIRE_CONTRACT"] === "1") throw new Error(`the folio update contract must run here, and cannot: ${why}`);
const PORT_BASE = Number(process.env["CONTRACT_PORT_BASE"] ?? 8470) + 360;
const TABLES = ["stays", "charges", "payments", "stay_credits", "stay_extras"] as const;
const COMPANY = "Brennan Boats Ltd\n4 Dock Road\nBellhaven";

describe.skipIf(why !== null)(`0.3.16's folios after the update${why === null ? "" : ` — skipped: ${why}`}`, () => {
  ENGINES.forEach(([engine, available], index) => {
    describe.skipIf(!available)(`on ${engine}`, () => {
      let stand: Stand;
      const before: Record<string, Row[]> = {};
      const ids: Record<"part" | "left" | "off", Row["id"]> = { part: 0, left: 0, off: 0 };
      const sorted = (rows: Row[]) => [...rows].sort((a, b) => Number(a.id) - Number(b.id));
      const figure = (value: unknown) => Number(value).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
      const paper = async (id: Row["id"]): Promise<string> => {
        const { desk } = await stand.deskOf();
        return String((await stand.staff.get((await desk.printFolio(id)).url!)).body);
      };

      beforeAll(async () => {
        const earlier = earlierBundle(process.env["CONTRACT_FROM_0316"]!);
        expect(earlier.version).toBe("0.3.16");
        stand = await standUp(engine as Engine, PORT_BASE + index * PORTS_PER_ENGINE, `hotel_folio_update_${engine}${process.env["CONTRACT_DB_SUFFIX"] ?? ""}`, { app: earlier, addOns: ["invoices"] });
        const { desk } = await stand.deskOf();
        const stays = sorted(await stand.rows("stays"));
        ids.part = stays.find((s) => s["status"] === "in_house" && Number(s["balance"]) > 50)!.id;
        ids.off = stays.find((s) => s["status"] === "booked" && Number(s["paid"]) === 0)!.id;
        await desk.recordPayment(ids.part, { kind: "taken", amount: "40.00", method: "cash" });
        await desk.recordPayment(ids.part, { kind: "given_back", amount: "15.00", method: "cash", note: "Breakfast not had" });
        const wrong = await desk.recordPayment(ids.part, { kind: "taken", amount: "5.00", method: "card" });
        await desk.voidRow("payments", wrong.id, "Typed twice");
        // A guest of the house's own, not of the sample (Adminium mails nobody of a sample): booked, given a room, gone again.
        // Of a kind with a room left tonight, in a room that is ready, given to nobody and not closed.
        const busy = new Set([...stays.filter((s) => s["status"] === "in_house" || s["status"] === "booked"), ...(await stand.rows("room_closures"))].map((s) => s["room_id"]));
        const ready = (await stand.rows("rooms")).filter((r) => r["status"] === "ready" && !busy.has(r.id));
        for (const room of ready.filter((r, n) => ready.findIndex((one) => one["room_type_id"] === r["room_type_id"]) === n)) {
          const booked = await desk
            .book({
              values: { room_type_id: room["room_type_id"], arrive: "2026-07-28", depart: "2026-07-29", guests: 1, first_name: "Ada", last_name: "Brennan", email: `left.${engine}@wrenhouse.dev`, language: "en-US" },
              children: { stay_extras: [] },
              clientKey: `ada-${engine}-${String(room.id)}-${"a".repeat(30)}`,
            })
            .catch((error: unknown) => {
              if (/no room on those nights/.test(String(error))) return null;
              throw error;
            });
          if (booked === null) continue;
          ids.left = booked.data.id;
          await desk.checkIn(ids.left, room.id);
          break;
        }
        expect(ids.left, "a room for tonight").not.toBe(0);
        await desk.addCharge(ids.left, { label: "Packed lunch", amount: "12.00", note: "For the ferry" });
        const due = await stand.one("stays", ids.left);
        await desk.recordPayment(ids.left, { kind: "taken", amount: Number(due["balance"]).toFixed(2), method: "card" });
        await desk.checkOut(ids.left);
        // The button was there, and the finished stay refused it: what this version puts right.
        await expect(desk.emailFolio(ids.left, false)).rejects.toThrow(/folio_sent_at/);
        await desk.cancel(ids.off, "guest_asked");
        for (const table of TABLES) before[table] = sorted(await stand.rows(table));

        // THIS build as the next version a house would download: the same bytes, one patch number on.
        const manifest = JSON.parse(readFileSync(new URL("../../manifest.json", import.meta.url), "utf8")) as { version: string };
        const [major, minor, patch] = manifest.version.split(".").map(Number) as [number, number, number];
        const app = appBundle({ manifest: `${JSON.stringify({ ...manifest, version: `${String(major)}.${String(minor)}.${String(patch + 1)}` }, null, 2)}\n` });
        const staged = await stand.staff.post(`/api/v1/apps/upload?expectedSha512=${encodeURIComponent(app.integrity)}`, app.buffer);
        expect([200, 201], JSON.stringify(staged.body).slice(0, 800)).toContain(staged.status);
        const plan = ok(await stand.staff.post<{ plan: { checksum: string; installable: boolean; problems: unknown[] } }>("/api/v1/apps/plan", { key: app.key, version: app.version, connectionId: stand.connectionId })).plan;
        expect([plan.installable, plan.problems]).toEqual([true, []]);
        const reply = await stand.staff.post<{ from: string; to: string; app: { rules?: { skipped: unknown[] } } }>("/api/v1/apps/hotel/update", { planChecksum: plan.checksum, publicAccess: true, publicWider: true, roleGrants: true, roleTables: true });
        expect(reply.status, JSON.stringify(reply.body).slice(0, 1500)).toBe(200);
        expect(JSON.stringify(reply.body.app.rules?.skipped ?? [])).toBe("[]");
        expect([reply.body.from, reply.body.to]).toEqual(["0.3.16", app.version]);
      }, 900_000);

      afterAll(async () => {
        await stand?.server.stop();
      });

      it("reads every stay, charge, payment and credit as before, the new box empty", async () => {
        for (const table of TABLES) {
          const now = sorted(await stand.rows(table));
          expect(now.length, table).toBe(before[table]!.length);
          now.forEach((row, n) => {
            const was = before[table]![n]!;
            for (const column of Object.keys(was)) expect(row[column], `${table} ${String(was.id)} ${column}`).toEqual(was[column]);
            if (table === "stays") expect(row["bill_to"] ?? null).toBeNull();
          });
        }
        const part = await stand.one("stays", ids.part);
        const was = before["stays"]!.find((s) => s.id === ids.part)!;
        expect([Number(part["paid"]), Number(part["balance"])]).toEqual([Number(was["paid"]), Number(was["balance"])]);
      });

      it("prints a folio from before with its figures, and sends it after the guest has left", async () => {
        for (const id of [ids.part, ids.left]) {
          const stay = await stand.one("stays", id);
          const page = await paper(id);
          for (const words of [String(stay["ref"]), figure(stay["total"])]) expect(page, words).toContain(words);
        }
        const { desk } = await stand.person("hotel-front-desk", `mail.${engine}@wrenhouse.dev`, "Rhea Marsh");
        const left = await stand.one("stays", ids.left);
        const had = await stand.mailCount();
        await desk.emailFolio(ids.left, false);
        expect((await stand.mailTo(String(left["email"]), had)).html).toContain(String(left["ref"]));
      }, 240_000);

      it("lets the front desk write a company and its address, also on a stay that has left, and the folio carries them", async () => {
        const front = await stand.person("hotel-front-desk", `front.${engine}@wrenhouse.dev`, "Nell Marsh");
        for (const id of [ids.part, ids.left]) {
          const was = await stand.one("stays", id);
          expect(await paper(id)).not.toContain("Brennan Boats Ltd");
          await front.desk.edit(id, { bill_to: COMPANY });
          const now = await stand.one("stays", id);
          expect([now["bill_to"], now["total"], now["paid"], now["status"]]).toEqual([COMPANY, was["total"], was["paid"], was["status"]]);
          const page = await paper(id);
          for (const words of [...COMPANY.split("\n"), figure(was["total"])]) expect(page, words).toContain(words);
        }
      }, 240_000);
    });
  });
});
