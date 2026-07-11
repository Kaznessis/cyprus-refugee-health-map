import test from "node:test";
import assert from "node:assert/strict";
import { cleanText, hasValidCoordinates, matchesSearch, safeUrl, verificationLabel } from "../src/data.js";

const service = { name: "Community Mental Health Clinic", services: "Counselling", district: "Nicosia", languages: "Greek; Arabic", cost_type: "Free", latitude: 35.1, longitude: 33.3 };

test("cleans missing and padded values", () => {
  assert.equal(cleanText("  Nicosia  "), "Nicosia");
  assert.equal(cleanText("N/A"), "");
});

test("search matches every word across meaningful fields", () => {
  assert.equal(matchesSearch(service, "Arabic mental"), true);
  assert.equal(matchesSearch(service, "services in Paphos"), false);
});

test("coordinates must fall near Cyprus", () => {
  assert.equal(hasValidCoordinates(service), true);
  assert.equal(hasValidCoordinates({ latitude: 0, longitude: 0 }), false);
});

test("unsafe and malformed links are rejected", () => {
  assert.equal(safeUrl("javascript:alert(1)"), "");
  assert.equal(safeUrl("www.example.org"), "https://www.example.org/");
});

test("verification uses consistent public labels", () => {
  assert.equal(verificationLabel("Website Verified"), "Verified");
  assert.equal(verificationLabel(""), "Verification status unavailable");
});
