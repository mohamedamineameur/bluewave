import { Transaction } from "sequelize";
import { randomUUID } from "crypto";

import { SiteConfigPointer } from "@/server/db/models/SiteConfigPointer";
import { SiteConfigVersion, type SiteConfigVersionStatus } from "@/server/db/models/SiteConfigVersion";
import { getDb } from "@/server/db";
import type { SiteConfig } from "@/types/siteConfig";
import { getDefaultSiteConfig } from "./defaultSiteConfig";
import { parseSiteConfig } from "./siteConfigSchema";

type VersionRow = {
  id: string;
  siteId: string;
  version: number;
  status: SiteConfigVersionStatus;
  note: string;
  config: SiteConfig;
  createdBy: string | null;
  createdAt: Date;
};

async function ensureDefaultSiteExists(transaction: Transaction): Promise<{ siteId: string }> {
  const existingPointer = await SiteConfigPointer.findOne({ transaction, lock: transaction.LOCK.UPDATE });
  if (existingPointer) return { siteId: existingPointer.siteId };

  const cfg = getDefaultSiteConfig();
  const siteId = randomUUID();
  const published = await SiteConfigVersion.create(
    {
      siteId,
      version: 1,
      status: "published",
      note: "Initial published config",
      configJson: cfg as unknown as Record<string, unknown>,
      createdBy: null,
    },
    { transaction },
  );

  const draft = await SiteConfigVersion.create(
    {
      siteId,
      version: 2,
      status: "draft",
      note: "Initial draft config",
      configJson: cfg as unknown as Record<string, unknown>,
      createdBy: null,
    },
    { transaction },
  );

  await SiteConfigPointer.create({ siteId, publishedVersionId: published.id, draftVersionId: draft.id }, { transaction });
  return { siteId };
}

export async function getPublishedSiteConfig(): Promise<{ siteId: string; config: SiteConfig; versionId: string }> {
  const sequelize = getDb();
  return await sequelize.transaction(async (transaction) => {
    const { siteId } = await ensureDefaultSiteExists(transaction);

    const pointer = await SiteConfigPointer.findByPk(siteId, { transaction, lock: transaction.LOCK.KEY_SHARE });
    const publishedId = pointer?.publishedVersionId ?? null;
    if (!publishedId) {
      throw new Error("published_config_missing");
    }

    const version = await SiteConfigVersion.findByPk(publishedId, { transaction });
    if (!version) throw new Error("published_version_not_found");

    const config = parseSiteConfig(version.configJson);
    return { siteId, config, versionId: version.id };
  });
}

export async function listSiteConfigVersions(params: {
  limit: number;
}): Promise<Array<Omit<VersionRow, "config"> & { configSummary: { schemaVersion: number } }>> {
  getDb();
  const limit = Math.min(Math.max(params.limit, 1), 200);

  const pointer = await SiteConfigPointer.findOne();
  if (!pointer) return [];

  const rows = await SiteConfigVersion.findAll({
    where: { siteId: pointer.siteId },
    order: [["version", "DESC"]],
    limit,
  });

  return rows.map((r) => ({
    id: r.id,
    siteId: r.siteId,
    version: r.version,
    status: r.status,
    note: r.note,
    createdBy: r.createdBy,
    createdAt: r.createdAt,
    configSummary: { schemaVersion: Number((r.configJson as any)?.schemaVersion ?? 0) },
  }));
}

export async function getDraftSiteConfig(): Promise<{ siteId: string; config: SiteConfig; versionId: string }> {
  const sequelize = getDb();
  return await sequelize.transaction(async (transaction) => {
    const { siteId } = await ensureDefaultSiteExists(transaction);
    const pointer = await SiteConfigPointer.findByPk(siteId, { transaction, lock: transaction.LOCK.KEY_SHARE });
    const draftId = pointer?.draftVersionId ?? null;
    if (!draftId) throw new Error("draft_config_missing");
    const version = await SiteConfigVersion.findByPk(draftId, { transaction });
    if (!version) throw new Error("draft_version_not_found");
    if (version.status !== "draft") {
      // Safety net: if a published version is accidentally pointed as draft, create a new draft from published.
      const publishedId = pointer?.publishedVersionId ?? null;
      if (!publishedId) throw new Error("published_config_missing");
      const published = await SiteConfigVersion.findByPk(publishedId, { transaction, lock: transaction.LOCK.KEY_SHARE });
      if (!published) throw new Error("published_version_not_found");

      const latest = await SiteConfigVersion.findOne({
        where: { siteId },
        order: [["version", "DESC"]],
        transaction,
        lock: transaction.LOCK.KEY_SHARE,
      });
      const nextVersion = (latest?.version ?? 0) + 1;
      const createdDraft = await SiteConfigVersion.create(
        {
          siteId,
          version: nextVersion,
          status: "draft",
          note: "Auto draft after publish",
          configJson: published.configJson,
          createdBy: null,
        },
        { transaction },
      );
      await SiteConfigPointer.update({ draftVersionId: createdDraft.id }, { where: { siteId }, transaction });
      const config = parseSiteConfig(createdDraft.configJson);
      return { siteId, config, versionId: createdDraft.id };
    }
    const config = parseSiteConfig(version.configJson);
    return { siteId, config, versionId: version.id };
  });
}

export async function createDraftFromPublished(params: {
  note: string;
  actorUserId: string;
}): Promise<{ draftVersionId: string; versionNumber: number }> {
  const sequelize = getDb();
  return await sequelize.transaction(async (transaction) => {
    const { siteId } = await ensureDefaultSiteExists(transaction);

    const pointer = await SiteConfigPointer.findByPk(siteId, { transaction, lock: transaction.LOCK.UPDATE });
    const publishedId = pointer?.publishedVersionId ?? null;
    if (!publishedId) throw new Error("published_config_missing");

    const published = await SiteConfigVersion.findByPk(publishedId, { transaction, lock: transaction.LOCK.KEY_SHARE });
    if (!published) throw new Error("published_version_not_found");

    const latest = await SiteConfigVersion.findOne({
      where: { siteId },
      order: [["version", "DESC"]],
      transaction,
      lock: transaction.LOCK.KEY_SHARE,
    });
    const nextVersion = (latest?.version ?? 0) + 1;

    const draft = await SiteConfigVersion.create(
      {
        siteId,
        version: nextVersion,
        status: "draft",
        note: params.note.trim().slice(0, 240),
        configJson: published.configJson,
        createdBy: params.actorUserId,
      },
      { transaction },
    );

    await SiteConfigPointer.update({ draftVersionId: draft.id }, { where: { siteId }, transaction });
    return { draftVersionId: draft.id, versionNumber: draft.version };
  });
}

export async function updateDraftConfig(params: {
  draftVersionId: string;
  config: SiteConfig;
  actorUserId: string;
  note?: string;
}): Promise<{ ok: true }> {
  const sequelize = getDb();
  return await sequelize.transaction(async (transaction) => {
    const version = await SiteConfigVersion.findByPk(params.draftVersionId, { transaction, lock: transaction.LOCK.UPDATE });
    if (!version) throw new Error("draft_version_not_found");
    if (version.status !== "draft") throw new Error("not_a_draft");
    const pointer = await SiteConfigPointer.findByPk(version.siteId, { transaction, lock: transaction.LOCK.KEY_SHARE });
    if (!pointer?.draftVersionId || pointer.draftVersionId !== version.id) throw new Error("draft_not_current");

    version.configJson = params.config as unknown as Record<string, unknown>;
    if (params.note != null) version.note = params.note.trim().slice(0, 240);
    version.createdBy = params.actorUserId;
    await version.save({ transaction });
    return { ok: true };
  });
}

export async function publishVersion(params: { versionId: string; actorUserId: string }): Promise<{ ok: true }> {
  const sequelize = getDb();
  return await sequelize.transaction(async (transaction) => {
    const v = await SiteConfigVersion.findByPk(params.versionId, { transaction, lock: transaction.LOCK.UPDATE });
    if (!v) throw new Error("version_not_found");

    const pointer = await SiteConfigPointer.findByPk(v.siteId, { transaction, lock: transaction.LOCK.UPDATE });
    if (!pointer) throw new Error("site_pointer_missing");

    // Publish the selected version, then create a fresh draft so the UI can keep editing.
    v.status = "published";
    v.createdBy = params.actorUserId;
    await v.save({ transaction });

    const latest = await SiteConfigVersion.findOne({
      where: { siteId: v.siteId },
      order: [["version", "DESC"]],
      transaction,
      lock: transaction.LOCK.KEY_SHARE,
    });
    const nextVersion = (latest?.version ?? v.version) + 1;

    const newDraft = await SiteConfigVersion.create(
      {
        siteId: v.siteId,
        version: nextVersion,
        status: "draft",
        note: `Draft after publish v${v.version}`,
        configJson: v.configJson,
        createdBy: params.actorUserId,
      },
      { transaction },
    );

    await SiteConfigPointer.update(
      { publishedVersionId: v.id, draftVersionId: newDraft.id },
      { where: { siteId: v.siteId }, transaction },
    );

    return { ok: true };
  });
}

export async function rollbackToVersion(params: {
  versionId: string;
  actorUserId: string;
  note?: string;
}): Promise<{ ok: true; publishedVersionId: string }> {
  const sequelize = getDb();
  return await sequelize.transaction(async (transaction) => {
    const target = await SiteConfigVersion.findByPk(params.versionId, { transaction, lock: transaction.LOCK.KEY_SHARE });
    if (!target) throw new Error("version_not_found");

    const pointer = await SiteConfigPointer.findByPk(target.siteId, { transaction, lock: transaction.LOCK.UPDATE });
    if (!pointer) throw new Error("site_pointer_missing");

    const latest = await SiteConfigVersion.findOne({
      where: { siteId: target.siteId },
      order: [["version", "DESC"]],
      transaction,
      lock: transaction.LOCK.KEY_SHARE,
    });
    const nextVersion = (latest?.version ?? 0) + 1;

    const newPublished = await SiteConfigVersion.create(
      {
        siteId: target.siteId,
        version: nextVersion,
        status: "published",
        note: (params.note ?? `Rollback to v${target.version}`).trim().slice(0, 240),
        configJson: target.configJson,
        createdBy: params.actorUserId,
      },
      { transaction },
    );

    await SiteConfigPointer.update(
      { publishedVersionId: newPublished.id, draftVersionId: newPublished.id },
      { where: { siteId: target.siteId }, transaction },
    );

    return { ok: true, publishedVersionId: newPublished.id };
  });
}

