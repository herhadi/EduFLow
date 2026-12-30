ALTER TABLE "User"
ADD COLUMN "authVersion" INTEGER NOT NULL DEFAULT 0;

INSERT INTO "Permission" ("id", "key")
VALUES (gen_random_uuid(), 'finance.read')
ON CONFLICT ("key") DO NOTHING;

-- Akses baca keuangan untuk Operator Sekolah dan TU.
INSERT INTO "RolePermission" ("roleId", "permissionId")
SELECT r."id", p."id"
FROM "Role" r
CROSS JOIN "Permission" p
WHERE r."name" IN ('operator_sekolah', 'tu', 'root')
  AND p."key" = 'finance.read'
ON CONFLICT ("roleId", "permissionId") DO NOTHING;
