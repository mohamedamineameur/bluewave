import type { QueryInterface } from "sequelize";

export async function up(queryInterface: QueryInterface) {
  await queryInterface.sequelize.transaction(async (transaction) => {
    await queryInterface.createTable(
      "service_categories",
      {
        id: {
          type: "UUID",
          primaryKey: true,
          allowNull: false,
          defaultValue: queryInterface.sequelize.literal("gen_random_uuid()"),
        },
        key: { type: "VARCHAR(24)", allowNull: false, unique: true },
        titleFr: { type: "VARCHAR(120)", allowNull: false },
        titleEn: { type: "VARCHAR(120)", allowNull: false },
        createdAt: {
          type: "TIMESTAMPTZ",
          allowNull: false,
          defaultValue: queryInterface.sequelize.literal("now()"),
        },
        updatedAt: {
          type: "TIMESTAMPTZ",
          allowNull: false,
          defaultValue: queryInterface.sequelize.literal("now()"),
        },
      },
      { transaction },
    );

    await queryInterface.createTable(
      "service_offerings",
      {
        id: {
          type: "UUID",
          primaryKey: true,
          allowNull: false,
          defaultValue: queryInterface.sequelize.literal("gen_random_uuid()"),
        },
        categoryId: {
          type: "UUID",
          allowNull: false,
          references: { model: "service_categories", key: "id" },
          onDelete: "RESTRICT",
        },
        slug: { type: "VARCHAR(80)", allowNull: false, unique: true },
        titleFr: { type: "VARCHAR(180)", allowNull: false },
        titleEn: { type: "VARCHAR(180)", allowNull: false },
        descriptionFr: { type: "TEXT", allowNull: true },
        descriptionEn: { type: "TEXT", allowNull: true },
        baseDurationMin: { type: "INTEGER", allowNull: false },
        basePriceCents: { type: "INTEGER", allowNull: false },
        currency: { type: "VARCHAR(3)", allowNull: false, defaultValue: "CAD" },
        isActive: { type: "BOOLEAN", allowNull: false, defaultValue: true },
        createdAt: {
          type: "TIMESTAMPTZ",
          allowNull: false,
          defaultValue: queryInterface.sequelize.literal("now()"),
        },
        updatedAt: {
          type: "TIMESTAMPTZ",
          allowNull: false,
          defaultValue: queryInterface.sequelize.literal("now()"),
        },
      },
      { transaction },
    );
    await queryInterface.addIndex("service_offerings", ["categoryId"], { transaction });
    await queryInterface.addIndex("service_offerings", ["isActive"], { transaction });

    await queryInterface.createTable(
      "addresses",
      {
        id: {
          type: "UUID",
          primaryKey: true,
          allowNull: false,
          defaultValue: queryInterface.sequelize.literal("gen_random_uuid()"),
        },
        userId: { type: "UUID", allowNull: false, references: { model: "users", key: "id" }, onDelete: "CASCADE" },
        label: { type: "VARCHAR(80)", allowNull: true },
        line1: { type: "VARCHAR(180)", allowNull: false },
        line2: { type: "VARCHAR(180)", allowNull: true },
        city: { type: "VARCHAR(120)", allowNull: false },
        region: { type: "VARCHAR(120)", allowNull: false },
        postalCode: { type: "VARCHAR(30)", allowNull: false },
        country: { type: "VARCHAR(2)", allowNull: false, defaultValue: "CA" },
        createdAt: { type: "TIMESTAMPTZ", allowNull: false, defaultValue: queryInterface.sequelize.literal("now()") },
        updatedAt: { type: "TIMESTAMPTZ", allowNull: false, defaultValue: queryInterface.sequelize.literal("now()") }
      },
      { transaction },
    );
    await queryInterface.addIndex("addresses", ["userId"], { transaction });

    await queryInterface.createTable(
      "bookings",
      {
        id: {
          type: "UUID",
          primaryKey: true,
          allowNull: false,
          defaultValue: queryInterface.sequelize.literal("gen_random_uuid()"),
        },
        publicRef: { type: "VARCHAR(32)", allowNull: false, unique: true },
        userId: { type: "UUID", allowNull: false, references: { model: "users", key: "id" }, onDelete: "CASCADE" },
        serviceOfferingId: { type: "UUID", allowNull: false, references: { model: "service_offerings", key: "id" }, onDelete: "RESTRICT" },
        addressId: { type: "UUID", allowNull: false, references: { model: "addresses", key: "id" }, onDelete: "RESTRICT" },
        scheduledStart: { type: "TIMESTAMPTZ", allowNull: false },
        scheduledEnd: { type: "TIMESTAMPTZ", allowNull: false },
        status: { type: "VARCHAR(24)", allowNull: false, defaultValue: "requested" },
        notesClient: { type: "TEXT", allowNull: true },
        notesInternal: { type: "TEXT", allowNull: true },
        createdAt: { type: "TIMESTAMPTZ", allowNull: false, defaultValue: queryInterface.sequelize.literal("now()") },
        updatedAt: { type: "TIMESTAMPTZ", allowNull: false, defaultValue: queryInterface.sequelize.literal("now()") }
      },
      { transaction },
    );
    await queryInterface.addIndex("bookings", ["userId", "createdAt"], { transaction });
    await queryInterface.addIndex("bookings", ["status", "scheduledStart"], { transaction });

    await queryInterface.createTable(
      "booking_events",
      {
        id: {
          type: "UUID",
          primaryKey: true,
          allowNull: false,
          defaultValue: queryInterface.sequelize.literal("gen_random_uuid()"),
        },
        bookingId: { type: "UUID", allowNull: false, references: { model: "bookings", key: "id" }, onDelete: "CASCADE" },
        type: { type: "VARCHAR(60)", allowNull: false },
        payload: { type: "JSONB", allowNull: false, defaultValue: queryInterface.sequelize.literal("'{}'::jsonb") },
        actorUserId: { type: "UUID", allowNull: true, references: { model: "users", key: "id" }, onDelete: "SET NULL" },
        createdAt: { type: "TIMESTAMPTZ", allowNull: false, defaultValue: queryInterface.sequelize.literal("now()") }
      },
      { transaction },
    );
    await queryInterface.addIndex("booking_events", ["bookingId", "createdAt"], { transaction });
    await queryInterface.addIndex("booking_events", ["type"], { transaction });

    // Minimal seed for initial offerings (MVP).
    const [rows] = (await queryInterface.sequelize.query(
      "INSERT INTO service_categories (key, \"titleFr\", \"titleEn\") VALUES ('pool','Piscines','Pools'),('handyman','Homme à tout faire','Handyman') RETURNING id, key",
      { transaction },
    )) as [Array<{ id: string; key: string }>, unknown];
    const poolId = rows.find((r) => r.key === "pool")!.id;
    const handymanId = rows.find((r) => r.key === "handyman")!.id;

    await queryInterface.sequelize.query(
      `INSERT INTO service_offerings ("categoryId", slug, "titleFr", "titleEn", "baseDurationMin", "basePriceCents")
       VALUES
       ($1,'ouverture-piscine','Ouverture de piscine','Pool opening',180,24900),
       ($1,'fermeture-piscine','Fermeture de piscine','Pool closing',180,24900),
       ($2,'handyman-standard','Intervention standard','Standard visit',120,14900)`,
      { bind: [poolId, handymanId], transaction },
    );
  });
}

export async function down(queryInterface: QueryInterface) {
  await queryInterface.sequelize.transaction(async (transaction) => {
    await queryInterface.dropTable("booking_events", { transaction });
    await queryInterface.dropTable("bookings", { transaction });
    await queryInterface.dropTable("addresses", { transaction });
    await queryInterface.dropTable("service_offerings", { transaction });
    await queryInterface.dropTable("service_categories", { transaction });
  });
}

