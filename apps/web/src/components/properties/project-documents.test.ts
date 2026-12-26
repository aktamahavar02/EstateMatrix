import assert from "node:assert/strict";
import test from "node:test";
import { initialDocument, projectDocuments } from "./project-documents";

const sample = {
  docs: [
    { label: "Registration certificate", uid: "reg" },
    { label: "Approved layout plan", uid: "layout" },
    { label: "Brochure", uid: "brochure" },
    { label: "Approved building / plotting plan", uid: "plan" },
  ],
  certificateUid: "reg",
  permissions: [],
  filings: [],
  certifiedBy: { architect: null, engineer: null },
  annual: [],
};

test("document links resolve by label regardless of filing order", () => {
  const docs = projectDocuments(sample);
  assert.equal(docs.length, 4);
  assert.equal(initialDocument(docs, "documents")?.uid, "brochure");
  assert.equal(initialDocument(docs)?.uid, "brochure");
  assert.equal(initialDocument(docs, "brochure")?.uid, "brochure");
  assert.equal(initialDocument(docs, "papers")?.uid, "plan");
  assert.equal(initialDocument(docs, "layout")?.uid, "layout");
  assert.equal(initialDocument(docs, "registration")?.uid, "reg");
});

test("retains separate blocks using the same file and shows records with no PDF", () => {
  const docs = projectDocuments({
    ...sample,
    docs: [],
    certificateUid: null,
    permissions: [
      { block: "B", date: "2025-10-01", number: null, pdf: "shared" },
      { block: "A", date: "2025-12-01", number: null, pdf: "shared" },
      { block: "A", date: "2025-12-01", number: null, pdf: "shared" },
      { block: "C", date: null, number: "123", pdf: null },
    ],
    filings: [{ type: "Q1", date: null, engineer: null, architect: null, ca: null, form8: null }],
  });
  assert.equal(initialDocument(docs, "papers")?.name, "BU permission · A");
  assert.equal(docs.filter((doc) => doc.uid === "shared").length, 2);
  assert.equal(docs.filter((doc) => doc.uid === null).length, 2);
});

test("leaves the library open without a preview when the brochure is missing", () => {
  const docs = projectDocuments(sample).filter((doc) => doc.label !== "Brochure");
  assert.equal(initialDocument(docs, "documents"), undefined);
  assert.equal(initialDocument(docs, "layout")?.uid, "layout");
});
