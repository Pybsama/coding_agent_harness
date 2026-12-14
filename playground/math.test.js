import { test } from "node:test";
import assert from "node:assert";
import { add, multiply } from "./math.js";

test("add two positive numbers", () => {
  assert.strictEqual(add(2, 3), 5);
});

test("add a negative and a positive number", () => {
  assert.strictEqual(add(-1, 1), 0);
});

test("multiply two numbers", () => {
  assert.strictEqual(multiply(4, 5), 20);
});
