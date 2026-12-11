'use client';

import { useEffect, useState } from 'react';
import { api } from '../lib/api';
import { MetricCard } from './ui/metric-card';
import { SurfaceCard } from './ui/card';
import { useToast } from './ui/toast';

export function BkCounselingAggregate() {
  const toast = useToast();
  const [data, setData] = useState<{ referrals: number; activeCases: number; followUpCases: number; closedCases: number } | null>(null);
  useEffect(() => {
    api.getCounselingAggregate().then((response) => setData(response.data)).catch((error) => {
      toast.error(error instanceof Error ? error.message : 'Ringkasan layanan BK gagal dimuat.');
    });
  }, []);
  if (!data) return <p className="text-sm text-muted">Memuat ringkasan layanan BK…</p>;
  return <div className="space-y-3">
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      <MetricCard label="Total Rujukan" value={data.referrals} />
      <MetricCard label="Kasus Aktif" value={data.activeCases} />
      <MetricCard label="Perlu Tindak Lanjut" value={data.followUpCases} />
      <MetricCard label="Kasus Ditutup" value={data.closedCases} />
    </div>
    <SurfaceCard>
      <h3 className="font-bold">Batas akses data BK</h3>
      <p className="mt-1 text-sm text-muted">Ringkasan ini hanya menampilkan jumlah layanan. Identitas siswa, isi rujukan, dan catatan sesi konseling tidak ditampilkan kepada Kepala Sekolah melalui halaman ini.</p>
    </SurfaceCard>
  </div>;
}
