import { z } from "zod";

export const CmsHeroBlockSchema = z.object({
  type: z.literal("hero"),
  titleFr: z.string().min(1).max(400),
  titleEn: z.string().min(1).max(400),
  subtitleFr: z.string().max(4000).optional(),
  subtitleEn: z.string().max(4000).optional(),
});

export const CmsParagraphBlockSchema = z.object({
  type: z.literal("paragraph"),
  textFr: z.string().max(50000),
  textEn: z.string().max(50000),
});

export const CmsHeadingBlockSchema = z.object({
  type: z.literal("heading"),
  level: z.union([z.literal(2), z.literal(3)]),
  textFr: z.string().min(1).max(400),
  textEn: z.string().min(1).max(400),
});

export const CmsCtaBlockSchema = z.object({
  type: z.literal("cta"),
  labelFr: z.string().min(1).max(160),
  labelEn: z.string().min(1).max(160),
  href: z.string().min(1).max(500),
  variant: z.enum(["primary", "secondary"]).optional(),
});

export const CmsBlockSchema = z.discriminatedUnion("type", [
  CmsHeroBlockSchema,
  CmsParagraphBlockSchema,
  CmsHeadingBlockSchema,
  CmsCtaBlockSchema,
]);

export const CmsBlocksSchema = z.array(CmsBlockSchema).max(80);

export type CmsBlock = z.infer<typeof CmsBlockSchema>;
