// © 2027 Farah Zainab
import type { DocumentResult } from "./documents";
import type { RecordSet } from "./intelligence";
import type { Asset } from "./imports";
export function choices(f: DocumentResult) {
  return f.records?.length ? f.records : f.fallback ? [f.fallback] : [];
}
export const available = (f: DocumentResult) =>
  !!(f.media || choices(f).length);
export function groupFiles(
  files: DocumentResult[],
  group: string,
  primary?: string,
): RecordSet | undefined {
  const chosen = files.filter((f) => f.group === group && available(f));
  if (!chosen.length) return;
  const pages = chosen.flatMap(choices);
  const r = pages.find((r) => r.url + "|" + r.model === primary) ?? pages[0];
  const models: Asset[] = chosen.flatMap((f) =>
    f.media?.kind === "model"
      ? [{ file: f.name, url: f.url, model: f.media.model }]
      : [],
  );
  const sheets = chosen.flatMap((f) =>
    f.media?.kind === "image"
      ? [
          {
            url: f.url,
            file: f.name,
            page: 1,
            score: 75,
            label: "Reference image",
            image: true,
          },
        ]
      : (choices(f)[0]?.sheets ?? []),
  );
  const base: RecordSet = r ?? {
    model: "Configuration " + group,
    file: chosen[0].name,
    url: chosen[0].url,
    maker: "",
    category: models.length ? "Unidentified geometry" : "Reference images",
    fields: [],
    type: "User files",
    asset: "",
    family: "",
    version: "",
    ambiguities: [],
  };
  return {
    ...base,
    asset: "",
    phase: undefined,
    sheets,
    bundle: {
      group,
      models,
      names: chosen.map((f) => f.name),
      keys: chosen.map((f) => f.key),
    },
    ambiguities: [
      ...base.ambiguities,
      ...(chosen.length > 1
        ? ["Files grouped by user. Correspondence unverified."]
        : []),
    ],
  };
}
export function suggestion(f: DocumentResult, files: DocumentResult[]) {
  if (!f.media) return "";
  const normalized = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
  const stem = normalized(f.name.replace(/\.[^.]+$/, ""));
  if (stem.length < 4) return "";
  const match = files.find(
    (v) =>
      v !== f &&
      choices(v).length &&
      (normalized(v.name.replace(/\.[^.]+$/, "")) === stem ||
        choices(v).some(
          (r) =>
            normalized(r.model).length >= 4 &&
            stem.includes(normalized(r.model)),
        )),
  );
  return match ? "Possible match · " + match.name + " (name only)" : "";
}
