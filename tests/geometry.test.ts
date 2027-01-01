import { expect, it } from "vitest";
import { readFile } from "node:fs/promises";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { Box3, Vector3 } from "three";
import { build } from "../src/models";
import { products } from "../src/domain";

it.each(products)(
  "matches the $id tree to nonempty scene components",
  async (product) => {
    const data = await readFile("public/shell.glb");
    const body =
      product.id === "taycan"
        ? (await new GLTFLoader().parseAsync(Uint8Array.from(data).buffer, ""))
            .scene
        : undefined;
    const root = build(product.id, body);
    expect(root.children.map((group) => group.name).sort()).toEqual(
      Object.keys(product.parts).sort(),
    );
    for (const group of root.children) {
      const bounds = new Box3().setFromObject(group);
      expect(bounds.isEmpty()).toBe(false);
      expect(
        bounds.getSize(new Vector3()).toArray().every(Number.isFinite),
      ).toBe(true);
      if (product.id === "noctua" && group.name === "Housing") {
        expect(bounds.getSize(new Vector3()).z * 30).toBeCloseTo(25, 2);
        group.scale.z = 0.6;
        expect(
          new Box3().setFromObject(group).getSize(new Vector3()).z * 30,
        ).toBeCloseTo(15, 2);
      }
    }
  },
);
it.each([0, 1])("matches pump drawing datums in variant %i", (i) => {
  const root = build("pump", undefined, i);
  const bounds = (name: string) =>
    new Box3().setFromObject(root.getObjectByName(name)!);
  expect(bounds("Inlet").max.z / 0.008).toBeCloseTo(0);
  expect(-bounds("Cooling fan").min.z / 0.008).toBeCloseTo([473, 769][i]);
  expect(bounds("Discharge").max.y / 0.008).toBeCloseTo([160, 200][i]);
  expect(-bounds("Feet").min.y / 0.008).toBeCloseTo([132, 160][i]);
  expect((bounds("Shaft").max.x * 2) / 0.008).toBeCloseTo([24, 32][i]);
});
