import assert from "node:assert/strict";
import { describe, test } from "node:test";

import {
  parseColors,
  parseDollars,
  parseNewProduct,
  parseProductDetails,
  parseSizes,
  productToFormValues,
  readProductForm,
  slugify,
  type ProductFormValues,
} from "./product-input";

const IMAGE =
  "https://images.unsplash.com/photo-1515372039744-b8f02a3ae446?auto=format&w=1600";

const valid: ProductFormValues = {
  code: "p42",
  slug: "",
  name: "Linen Wrap Dress",
  description: "A wrap dress in washed linen.",
  material: "100% linen",
  categoryId: "3",
  department: "women",
  status: "draft",
  price: "128",
  compareAt: "",
  badge: "",
  bestSellerRank: "",
  colors: "Sand #d8c7a8\nBlack #151515",
  sizes: "XS, S, M, L",
  initialQuantity: "6",
  imageUrl: IMAGE,
  imageAlt: "Model wearing a sand linen wrap dress",
};

const errorsFor = (values: ProductFormValues) => {
  const result = parseNewProduct(values);
  assert.equal(result.ok, false);
  return result.ok ? {} : result.errors;
};

describe("parseNewProduct", () => {
  test("accepts a complete form and normalises it", () => {
    const result = parseNewProduct(valid);
    assert.ok(result.ok);
    assert.deepEqual(result.value, {
      code: "P42",
      slug: "linen-wrap-dress",
      name: "Linen Wrap Dress",
      description: "A wrap dress in washed linen.",
      material: "100% linen",
      categoryId: 3,
      department: "women",
      status: "draft",
      priceCents: 12_800,
      compareAtCents: null,
      badge: null,
      bestSellerRank: null,
      colors: [
        { name: "Sand", hex: "#d8c7a8" },
        { name: "Black", hex: "#151515" },
      ],
      sizes: ["XS", "S", "M", "L"],
      initialQuantity: 6,
      imageUrl: IMAGE,
      imageAlt: "Model wearing a sand linen wrap dress",
    });
  });

  test("a blank initial quantity means zero", () => {
    const result = parseNewProduct({ ...valid, initialQuantity: "" });
    assert.ok(result.ok);
    assert.equal(result.value.initialQuantity, 0);
  });

  test("reports every invalid field at once", () => {
    const errors = errorsFor({
      ...valid,
      code: "p 42",
      name: "  ",
      price: "-5",
      categoryId: "abc",
      department: "kids",
      status: "archived",
      sizes: "",
    });
    assert.deepEqual(Object.keys(errors).sort(), [
      "categoryId",
      "code",
      "department",
      "name",
      "price",
      "sizes",
      "slug",
      "status",
    ]);
  });

  test("rejects a missing or out-of-range initial quantity", () => {
    assert.ok(
      errorsFor({ ...valid, initialQuantity: "10000" }).initialQuantity,
    );
    assert.ok(errorsFor({ ...valid, initialQuantity: "1.5" }).initialQuantity);
  });
});

describe("parseProductDetails", () => {
  test("ignores create-only fields", () => {
    const result = parseProductDetails({ ...valid, code: "", sizes: "" });
    assert.ok(result.ok);
    assert.equal("code" in result.value, false);
  });

  test("requires the original price to be above the price", () => {
    const errors = (values: ProductFormValues) => {
      const result = parseProductDetails(values);
      return result.ok ? {} : result.errors;
    };
    assert.ok(errors({ ...valid, compareAt: "128" }).compareAt);
    assert.ok(errors({ ...valid, compareAt: "99" }).compareAt);
    const sale = parseProductDetails({ ...valid, compareAt: "160.00" });
    assert.ok(sale.ok);
    assert.equal(sale.value.compareAtCents, 16_000);
  });

  test("only accepts known badges and a rank from 1 to 999", () => {
    const bad = parseProductDetails({
      ...valid,
      badge: "hot",
      bestSellerRank: "0",
    });
    assert.ok(!bad.ok && bad.errors.badge && bad.errors.bestSellerRank);
    const good = parseProductDetails({
      ...valid,
      badge: "bestseller",
      bestSellerRank: "4",
    });
    assert.ok(good.ok);
    assert.equal(good.value.badge, "bestseller");
    assert.equal(good.value.bestSellerRank, 4);
  });

  test("only accepts Unsplash photo URLs", () => {
    for (const imageUrl of [
      "http://images.unsplash.com/photo-1",
      "https://images.unsplash.com.evil.test/photo-1",
      "https://evil.test/photo-1",
      "https://images.unsplash.com/profile-1",
      "https://user:pass@images.unsplash.com/photo-1",
      "javascript:alert(1)",
      "not a url",
    ]) {
      const result = parseProductDetails({ ...valid, imageUrl });
      assert.ok(!result.ok && result.errors.imageUrl, imageUrl);
    }
  });

  test("rejects malformed slugs but fills a blank one from the name", () => {
    for (const slug of [
      "Linen Dress",
      "linen--dress",
      "-linen",
      "linen_dress",
    ]) {
      const result = parseProductDetails({ ...valid, slug });
      assert.ok(!result.ok && result.errors.slug, slug);
    }
    const filled = parseProductDetails({ ...valid, slug: "" });
    assert.ok(filled.ok);
    assert.equal(filled.value.slug, "linen-wrap-dress");
  });

  test("caps text lengths", () => {
    const result = parseProductDetails({ ...valid, name: "x".repeat(121) });
    assert.ok(!result.ok && result.errors.name);
  });
});

describe("parseDollars", () => {
  test("reads dollars into whole cents", () => {
    assert.equal(parseDollars("48"), 4_800);
    assert.equal(parseDollars("48.5"), 4_850);
    assert.equal(parseDollars("$1,250.05"), 125_005);
    assert.equal(parseDollars("0"), 0);
  });

  test("rejects anything that isn't a plain amount", () => {
    for (const raw of ["", "-1", "1.234", "1e3", "abc", "12.", " . "]) {
      assert.equal(parseDollars(raw), undefined, raw);
    }
  });
});

describe("parseColors", () => {
  test("allows names with spaces", () => {
    assert.deepEqual(parseColors("Washed Indigo #2A3346"), {
      value: [{ name: "Washed Indigo", hex: "#2a3346" }],
    });
  });

  test("rejects bad hexes, duplicates and empty lists", () => {
    assert.ok("error" in parseColors("Black #12345"));
    assert.ok("error" in parseColors("#151515"));
    assert.ok("error" in parseColors("Black #151515\nblack #000000"));
    assert.ok("error" in parseColors(" \n "));
  });
});

describe("parseSizes", () => {
  test("keeps order and multi-word sizes", () => {
    assert.deepEqual(parseSizes(" One size "), { value: ["One size"] });
    assert.deepEqual(parseSizes("28,30, 32"), { value: ["28", "30", "32"] });
  });

  test("rejects duplicates ignoring case", () => {
    assert.ok("error" in parseSizes("S, M, s"));
  });
});

describe("slugify", () => {
  test("makes URL-safe slugs", () => {
    assert.equal(slugify("Crème Knit — Oversized!"), "creme-knit-oversized");
  });
});

describe("form round trip", () => {
  test("a saved product's form values parse back to the same details", () => {
    const parsed = parseNewProduct({ ...valid, compareAt: "150" });
    assert.ok(parsed.ok);
    const again = parseProductDetails(productToFormValues(parsed.value));
    assert.ok(again.ok);
    // Every detail survives; the create-only fields aren't part of details.
    for (const [key, value] of Object.entries(again.value)) {
      assert.deepEqual(
        value,
        parsed.value[key as keyof typeof again.value],
        key,
      );
    }
  });

  test("readProductForm keeps only known text fields", () => {
    const form = new FormData();
    form.set("name", "Dress");
    form.set("priceCents", "1");
    form.set("imageUrl", new Blob(["x"]));
    assert.deepEqual(readProductForm(form), { name: "Dress" });
  });
});
