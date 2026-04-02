import type { QueryInterface } from "sequelize";

export async function up(queryInterface: QueryInterface) {
  await queryInterface.sequelize.transaction(async (transaction) => {
    await queryInterface.createTable(
      "cms_pages",
      {
        id: {
          type: "UUID",
          primaryKey: true,
          allowNull: false,
          defaultValue: queryInterface.sequelize.literal("gen_random_uuid()"),
        },
        slug: { type: "VARCHAR(120)", allowNull: false },
        locale: { type: "VARCHAR(5)", allowNull: false },
        title: { type: "VARCHAR(200)", allowNull: false },
        metaTitle: { type: "VARCHAR(200)", allowNull: true },
        metaDescription: { type: "VARCHAR(500)", allowNull: true },
        published: { type: "BOOLEAN", allowNull: false, defaultValue: false },
        publishedAt: { type: "TIMESTAMPTZ", allowNull: true },
        blocks: { type: "JSONB", allowNull: false, defaultValue: queryInterface.sequelize.literal("'[]'::jsonb") },
        createdAt: { type: "TIMESTAMPTZ", allowNull: false, defaultValue: queryInterface.sequelize.literal("now()") },
        updatedAt: { type: "TIMESTAMPTZ", allowNull: false, defaultValue: queryInterface.sequelize.literal("now()") },
      },
      { transaction },
    );
    await queryInterface.addIndex("cms_pages", ["slug", "locale"], {
      unique: true,
      name: "cms_pages_slug_locale_unique",
      transaction,
    });
    await queryInterface.addIndex("cms_pages", ["published", "locale"], { transaction });
  });
}

export async function down(queryInterface: QueryInterface) {
  await queryInterface.dropTable("cms_pages");
}
