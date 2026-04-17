import { z } from "zod";

import { SiteConfigSchema } from "./siteConfigSchema";

const PathSchema = z
  .string()
  .min(1)
  .max(500)
  .refine((p) => p.startsWith("/"), { message: "path_must_start_with_slash" })
  .refine((p) => !p.includes(".."), { message: "path_must_not_contain_dotdot" })
  .refine((p) => !p.includes("//"), { message: "path_must_not_contain_empty_segments" });

const SetOpSchema = z.object({
  op: z.literal("set"),
  path: PathSchema,
  value: z.unknown(),
});

const UnsetOpSchema = z.object({
  op: z.literal("unset"),
  path: PathSchema,
});

const ArrayInsertSchema = z.object({
  op: z.literal("arrayInsert"),
  path: PathSchema,
  index: z.number().int().min(0).max(10_000),
  value: z.unknown(),
});

const ArrayRemoveSchema = z.object({
  op: z.literal("arrayRemove"),
  path: PathSchema,
  index: z.number().int().min(0).max(10_000),
});

const ArrayMoveSchema = z.object({
  op: z.literal("arrayMove"),
  path: PathSchema,
  from: z.number().int().min(0).max(10_000),
  to: z.number().int().min(0).max(10_000),
});

export const SiteConfigPatchSchema = z.object({
  ops: z.array(z.union([SetOpSchema, UnsetOpSchema, ArrayInsertSchema, ArrayRemoveSchema, ArrayMoveSchema])).min(1).max(200),
});

type Patch = z.infer<typeof SiteConfigPatchSchema>;

function splitPath(path: string): string[] {
  return path
    .split("/")
    .filter(Boolean)
    .map((s) => s.trim())
    .filter((s) => s.length > 0);
}

function deepClone<T>(val: T): T {
  return structuredClone(val);
}

function getContainer(root: unknown, segments: string[]): { container: any; key: string } {
  if (segments.length === 0) throw new Error("invalid_path");
  const key = segments[segments.length - 1]!;
  let cur: any = root;
  for (const seg of segments.slice(0, -1)) {
    if (cur == null || typeof cur !== "object") throw new Error("path_not_found");
    cur = (cur as any)[seg];
  }
  if (cur == null || typeof cur !== "object") throw new Error("path_not_found");
  return { container: cur, key };
}

function assertPlainObject(val: unknown): asserts val is Record<string, unknown> {
  if (!val || typeof val !== "object" || Array.isArray(val)) throw new Error("expected_object");
}

function assertArray(val: unknown): asserts val is unknown[] {
  if (!Array.isArray(val)) throw new Error("expected_array");
}

export function applySiteConfigPatch(inputConfig: unknown, rawPatch: unknown): { config: unknown } | { error: string } {
  const configParsed = SiteConfigSchema.safeParse(inputConfig);
  if (!configParsed.success) return { error: "invalid_config" };

  const patchParsed = SiteConfigPatchSchema.safeParse(rawPatch);
  if (!patchParsed.success) return { error: "invalid_patch" };

  const next = deepClone(configParsed.data);

  try {
    for (const op of (patchParsed.data as Patch).ops) {
      const segments = splitPath(op.path);
      if (segments.length === 0) throw new Error("invalid_path");

      if (op.op === "set") {
        const { container, key } = getContainer(next, segments);
        assertPlainObject(container);
        (container as any)[key] = op.value;
        continue;
      }

      if (op.op === "unset") {
        const { container, key } = getContainer(next, segments);
        assertPlainObject(container);
        delete (container as any)[key];
        continue;
      }

      const { container, key } = getContainer(next, segments);
      const arr = (container as any)[key];
      assertArray(arr);

      if (op.op === "arrayInsert") {
        const idx = Math.min(op.index, arr.length);
        arr.splice(idx, 0, op.value);
        continue;
      }

      if (op.op === "arrayRemove") {
        if (op.index < 0 || op.index >= arr.length) throw new Error("index_oob");
        arr.splice(op.index, 1);
        continue;
      }

      if (op.op === "arrayMove") {
        if (op.from < 0 || op.from >= arr.length) throw new Error("index_oob");
        const from = op.from;
        const to = Math.min(Math.max(op.to, 0), arr.length - 1);
        const [item] = arr.splice(from, 1);
        arr.splice(to, 0, item);
        continue;
      }
    }
  } catch {
    return { error: "patch_apply_failed" };
  }

  const validated = SiteConfigSchema.safeParse(next);
  if (!validated.success) return { error: "patched_config_invalid" };

  return { config: validated.data };
}

