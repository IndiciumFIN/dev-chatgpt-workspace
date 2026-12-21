import assert from "node:assert/strict";
import test from "node:test";
import { assembleTool } from "./bridge.ts";
import { getTool, toolRecord } from "./catalog.ts";
import { isClinicalRightsHeld } from "./rights-boundary.ts";

test("license review is instrument-specific and does not hide the numeric tool", () => {
  for (const slug of ["braden", "morse"]) {
    assert.equal(isClinicalRightsHeld(slug), true);
    assert.ok(getTool(slug));
    assert.ok((toolRecord(slug)?.holds ?? []).length >= 1);
  }
  for (const slug of ["imc", "gotejamento", "apgar", "aldrete", "exames-laboratoriais"]) assert.equal(isClinicalRightsHeld(slug), false);
});

test("held instruments assemble and stay out of candidate-only lookup", () => {
  for (const slug of ["braden", "morse"]) {
    const record = toolRecord(slug);
    assert.ok(record);
    assert.ok(assembleTool(
      {
        cover: { slug, kind: "escala", title: "x", lead: "x", category: null, nandaMode: null, bandFrom: null, evidence: null, version: null },
        criteria: [],
        choices: [],
        fields: [],
        selects: [],
        selectOptions: [],
        metas: [],
        metaOptions: [],
        outputs: [],
        bands: [],
        nanda: [],
        references: [],
        steps: [],
        faqs: [],
        related: [],
        specific: [],
      },
      record,
    ));
  }
  assert.ok(getTool("apgar"));
  assert.ok(getTool("imc"));
  assert.ok(getTool("gotejamento"));
  assert.equal(getTool("aldrete"), undefined);
  assert.equal(getTool("exames-laboratoriais"), undefined);
  assert.ok(toolRecord("aldrete"));
  assert.ok(toolRecord("exames-laboratoriais"));
});
