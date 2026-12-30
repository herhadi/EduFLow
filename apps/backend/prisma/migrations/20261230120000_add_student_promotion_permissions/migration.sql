INSERT INTO "Permission" ("id", "key")
VALUES
  (gen_random_uuid(), 'student-promotion.read'),
  (gen_random_uuid(), 'student-promotion.recommend'),
  (gen_random_uuid(), 'student-promotion.finalize')
ON CONFLICT ("key") DO NOTHING;

INSERT INTO "RolePermission" ("roleId", "permissionId")
SELECT r."id", p."id"
FROM "Role" r
CROSS JOIN "Permission" p
WHERE
  (r."name" IN ('root', 'operator_sekolah', 'kepala_sekolah', 'wali_kelas') AND p."key" = 'student-promotion.read')
  OR (r."name" IN ('root', 'wali_kelas') AND p."key" = 'student-promotion.recommend')
  OR (r."name" IN ('root', 'operator_sekolah') AND p."key" = 'student-promotion.finalize')
ON CONFLICT ("roleId", "permissionId") DO NOTHING;
