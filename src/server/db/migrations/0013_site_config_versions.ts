import type { QueryInterface } from "sequelize";

import { getDefaultSiteConfig } from "../../siteConfig/defaultSiteConfig";

export async function up(queryInterface: QueryInterface) {
  await queryInterface.sequelize.transaction(async (transaction) => {
    await queryInterface.createTable(
      "site_config_versions",
      {
        id: {
          type: "UUID",
          primaryKey: true,
          allowNull: false,
          defaultValue: queryInterface.sequelize.literal("gen_random_uuid()"),
        },
        siteId: { type: "UUID", allowNull: false },
        version: { type: "INTEGER", allowNull: false },
        status: { type: "VARCHAR(16)", allowNull: false },
        note: { type: "VARCHAR(240)", allowNull: false, defaultValue: "" },
        configJson: {
          type: "JSONB",
          allowNull: false,
          defaultValue: queryInterface.sequelize.literal("'{}'::jsonb"),
        },
        createdBy: { type: "UUID", allowNull: true },
        createdAt: { type: "TIMESTAMPTZ", allowNull: false, defaultValue: queryInterface.sequelize.literal("now()") },
        updatedAt: { type: "TIMESTAMPTZ", allowNull: false, defaultValue: queryInterface.sequelize.literal("now()") },
      },
      { transaction },
    );
    await queryInterface.addIndex("site_config_versions", ["siteId", "version"], { unique: true, transaction });
    await queryInterface.addIndex("site_config_versions", ["siteId", "status"], { transaction });
    await queryInterface.addIndex("site_config_versions", ["createdAt"], { transaction });

    await queryInterface.createTable(
      "site_config_pointers",
      {
        siteId: { type: "UUID", allowNull: false, primaryKey: true },
        publishedVersionId: {
          type: "UUID",
          allowNull: true,
          references: { model: "site_config_versions", key: "id" },
          onDelete: "SET NULL",
        },
        draftVersionId: {
          type: "UUID",
          allowNull: true,
          references: { model: "site_config_versions", key: "id" },
          onDelete: "SET NULL",
        },
        createdAt: { type: "TIMESTAMPTZ", allowNull: false, defaultValue: queryInterface.sequelize.literal("now()") },
        updatedAt: { type: "TIMESTAMPTZ", allowNull: false, defaultValue: queryInterface.sequelize.literal("now()") },
      },
      { transaction },
    );

    const cfg = getDefaultSiteConfig();
    const [rows] = (await queryInterface.sequelize.query(
      `WITH site AS (SELECT gen_random_uuid() AS "siteId")
       INSERT INTO site_config_versions ("siteId", version, status, note, "configJson", "createdBy")
       SELECT site."siteId", 1, 'published', 'Initial published config', $1::jsonb, NULL
       FROM site
       RETURNING id, "siteId"`,
      { bind: [JSON.stringify(cfg)], transaction },
    )) as [Array<{ id: string; siteId: string }>, unknown];

    const published = rows[0];
    if (published) {
      const [draftRows] = (await queryInterface.sequelize.query(
        `INSERT INTO site_config_versions ("siteId", version, status, note, "configJson", "createdBy")
         VALUES ($1, 2, 'draft', 'Initial draft config', $2::jsonb, NULL)
         RETURNING id`,
        { bind: [published.siteId, JSON.stringify(cfg)], transaction },
      )) as [Array<{ id: string }>, unknown];

      const draft = draftRows[0];
      await queryInterface.sequelize.query(
        `INSERT INTO site_config_pointers ("siteId", "publishedVersionId", "draftVersionId")
         VALUES ($1, $2, $3)`,
        { bind: [published.siteId, published.id, draft?.id ?? null], transaction },
      );
    }
  });
}

export async function down(queryInterface: QueryInterface) {
  await queryInterface.sequelize.transaction(async (transaction) => {
    await queryInterface.dropTable("site_config_pointers", { transaction });
    await queryInterface.dropTable("site_config_versions", { transaction });
  });
}

