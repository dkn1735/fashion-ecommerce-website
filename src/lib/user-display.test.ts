import assert from "node:assert/strict";
import { describe, test } from "node:test";

import { firstName, userInitial } from "./user-display";

describe("firstName", () => {
  test("takes the first word of a full name", () => {
    assert.equal(firstName("Ada Lovelace"), "Ada");
  });

  test("ignores surrounding and repeated spaces", () => {
    assert.equal(firstName("  Ada   Lovelace "), "Ada");
  });

  test("falls back when the name is blank", () => {
    assert.equal(firstName("   "), "Account");
  });
});

describe("userInitial", () => {
  test("uppercases the first letter", () => {
    assert.equal(userInitial("ada lovelace"), "A");
  });

  test("keeps an accented letter whole", () => {
    assert.equal(userInitial("Đức Anh"), "Đ");
  });

  test("doesn't split an emoji", () => {
    assert.equal(userInitial("😀 Ada"), "😀");
  });

  test("returns nothing for a blank name", () => {
    assert.equal(userInitial("   "), "");
  });
});
