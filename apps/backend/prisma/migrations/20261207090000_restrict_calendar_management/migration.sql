-- Kalender dapat dilihat seluruh role sekolah kecuali Root; hanya Operator Sekolah yang mengelola.
INSERT INTO "Permission" ("id", "key")
VALUES
  (gen_random_uuid(), 'academic-calendar.read'),
  (gen_random_uuid(), 'academic-calendar.manage')
ON CONFLICT ("key") DO NOTHING;

-- Pastikan permission baca tersedia untuk seluruh role non-Root.
INSERT INTO "RolePermission" ("roleId", "permissionId")
SELECT r."id", p."id"
FROM "Role" r
JOIN "Permission" p ON p."key" = 'academic-calendar.read'
WHERE r."name" <> 'root'
ON CONFLICT ("roleId", "permissionId") DO NOTHING;

-- Hak kelola hanya untuk Operator Sekolah.
DELETE FROM "RolePermission" rp
USING "Role" r, "Permission" p
WHERE rp."roleId" = r."id"
  AND rp."permissionId" = p."id"
  AND p."key" = 'academic-calendar.manage'
  AND r."name" <> 'operator_sekolah';

INSERT INTO "RolePermission" ("roleId", "permissionId")
SELECT r."id", p."id"
FROM "Role" r
JOIN "Permission" p ON p."key" = 'academic-calendar.manage'
WHERE r."name" = 'operator_sekolah'
ON CONFLICT ("roleId", "permissionId") DO NOTHING;

-- Root dikecualikan sepenuhnya dari Kaldik, termasuk jika role lain berubah.
DELETE FROM "RolePermission" rp
USING "Role" r, "Permission" p
WHERE rp."roleId" = r."id"
  AND rp."permissionId" = p."id"
  AND r."name" = 'root'
  AND p."key" IN ('academic-calendar.read', 'academic-calendar.manage');
