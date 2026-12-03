import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const data = JSON.parse(await readFile(new URL("../data/demo-data.json", import.meta.url), "utf8"));
const pages = ["index.html", "portal.html", "management.html"];

test("sample dataset contains all expected record groups", () => {
  for (const key of ["customers", "applications", "loans", "documents", "payments"]) {
    assert.ok(Array.isArray(data[key]), `${key} should be an array`);
    assert.ok(data[key].length > 0, `${key} should contain sample records`);
  }
});

test("record identifiers are unique within each group", () => {
  for (const [group, records] of Object.entries(data)) {
    const ids = records.map(record => record.id);
    assert.equal(new Set(ids).size, ids.length, `${group} has duplicate identifiers`);
  }
});

test("every relationship points to an existing synthetic customer or loan", () => {
  const customerIds = new Set(data.customers.map(customer => customer.id));
  const loanIds = new Set(data.loans.map(loan => loan.id));
  for (const application of data.applications) assert.ok(customerIds.has(application.customerId));
  for (const loan of data.loans) assert.ok(customerIds.has(loan.customerId));
  for (const document of data.documents) assert.ok(customerIds.has(document.customerId));
  for (const payment of data.payments) {
    assert.ok(customerIds.has(payment.customerId));
    assert.ok(loanIds.has(payment.loanId));
  }
});

test("contact details use reserved example domains and visibly fake numbers", () => {
  for (const customer of data.customers) {
    assert.match(customer.email, /@example\.test$/);
    assert.match(customer.phone, /^\+27 7\d 000 10\d{2}$/);
  }
});

test("all three experience pages are present and clearly labelled as a demo", async () => {
  for (const page of pages) {
    const html = await readFile(new URL(`../${page}`, import.meta.url), "utf8");
    assert.match(html, /cedarline/i);
    assert.match(html, /demo|demonstration|fictional/i);
    assert.match(html, /app\.js/);
    assert.match(html, /styles\.css/);
  }
});
