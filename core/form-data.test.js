import test from "node:test";
import assert from "node:assert/strict";
import { parseNoteForm, parseNoteId } from "./form-data.js";

function validNoteForm() {
  const formData = new FormData();
  formData.set("title", "Server actions");
  formData.set("type", "convention");
  formData.set("status", "active");
  formData.set("tags", " next, server ");
  formData.set("date", "2026-11-28");
  formData.set("content", "Validate every form field.");
  formData.set("private", "on");
  return formData;
}

test("parseNoteForm validates and normalizes note fields", () => {
  const result = parseNoteForm(validNoteForm());

  assert.equal(result.success, true);
  assert.deepEqual(result.data.tags, ["next", "server"]);
  assert.equal(result.data.private, true);
});

test("parseNoteForm rejects missing and non-text fields", () => {
  assert.equal(parseNoteForm(new FormData()).success, false);

  const formData = validNoteForm();
  formData.set("title", new Blob(["invalid"]));
  assert.equal(parseNoteForm(formData).success, false);
});

test("parseNoteId rejects malformed form data and IDs", () => {
  assert.equal(parseNoteId(null).success, false);

  const formData = new FormData();
  formData.set("id", "../outside");
  assert.equal(parseNoteId(formData).success, false);
});
