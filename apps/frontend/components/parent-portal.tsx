'use client';

import { useEffect, useState } from 'react';
import { api, type ParentPortalSummary } from '../lib/api';
import { ParentSummaryCard, ParentTodayBoard, StudentHistoryCard, StudentOverviewCard } from './parent-portal/parent-portal-sections';

type LoadState = 'idle' | 'loading' | 'success' | 'error';
type ParentPortalMode = 'overview' | 'history' | 'full';

export function ParentPortal({ initialContact = '', mode = 'full', title = 'Pantau Kehadiran Anak' }: {
  initialContact?: string; mode?: ParentPortalMode; title?: string;
}) {
  const [contact, setContact] = useState(initialContact);
  const [code, setCode] = useState('');
  const [otp, setOtp] = useState('');
  const [botUrl, setBotUrl] = useState('');
  const [portalToken, setPortalToken] = useState('');
  const [summary, setSummary] = useState<ParentPortalSummary | null>(null);
  const [stage, setStage] = useState<'contact' | 'activate' | 'otp' | 'success'>('contact');
  const [loadState, setLoadState] = useState<LoadState>('idle');
  const [message, setMessage] = useState('');

  async function requestOtp() {
    if (!contact.trim()) return;
    setLoadState('loading'); setMessage('');
    try {
      const response = await api.requestParentPortalOtp(contact);
      setMessage(response.message || 'Jika kontak terdaftar dan Telegram sudah aktif, OTP akan dikirim ke Telegram.');
      setStage('otp'); setLoadState('idle');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Permintaan OTP gagal.'); setLoadState('error');
    }
  }

  async function activate() {
    if (!code.trim()) return;
    setLoadState('loading'); setMessage('');
    try {
      const response = await api.startParentPortalActivation(code);
      setBotUrl(response.data?.botUrl ?? ''); setMessage(response.message ?? 'Buka bot Telegram EduFlow untuk menyelesaikan aktivasi.'); setLoadState('success');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Aktivasi gagal.'); setLoadState('error');
    }
  }

  async function verify() {
    if (!contact.trim() || !otp.trim()) return;
    setLoadState('loading'); setMessage('');
    try {
      const response = await api.verifyParentPortalOtp(contact, otp);
      const token = response.data?.accessToken;
      if (!token) throw new Error('Token Portal tidak diterima. Silakan ulangi verifikasi.');
      const portalResponse = await api.getParentPortalSummary(token);
      setPortalToken(token); setSummary(portalResponse.data); setStage('success'); setLoadState('success');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Verifikasi OTP gagal.'); setLoadState('error'); setSummary(null);
    }
  }

  useEffect(() => { setContact(initialContact); }, [initialContact]);

  const showIntroCard = stage !== 'success' || mode !== 'overview';
  return (
    <section className="mt-6 space-y-5">
      {showIntroCard ? <div className="surface-card rounded-[1.75rem] p-5">
        <p className="text-xs font-black uppercase tracking-[0.12em] text-brand-600">Portal Orang Tua</p>
        <h2 className="mt-1 text-xl font-black sm:text-2xl">{title}</h2>
        {stage === 'activate' ? <>
          <p className="mt-2 text-sm leading-6 text-muted">Masukkan kode aktivasi yang diberikan sekolah. Setelah itu, hubungkan Telegram melalui bot EduFlow. Kode ini hanya digunakan satu kali.</p>
          <div className="mt-4 flex flex-col gap-3 sm:flex-row">
            <input className="min-w-0 flex-1 rounded-2xl border bg-white px-4 py-3 text-sm" onChange={e => setCode(e.target.value.toUpperCase())} placeholder="Kode aktivasi sekolah" value={code}/>
            <button className="rounded-2xl bg-brand-600 px-5 py-3 text-sm font-black text-white disabled:opacity-60" disabled={loadState === 'loading' || !code.trim()} onClick={() => void activate()} type="button">{loadState === 'loading' ? 'Memproses...' : 'Hubungkan Telegram'}</button>
          </div>
          {botUrl ? <a className="mt-4 inline-flex rounded-2xl bg-sky-600 px-5 py-3 text-sm font-black text-white" href={botUrl} rel="noreferrer" target="_blank">Buka Bot Telegram EduFlow</a> : null}
          <button className="mt-3 block text-sm font-bold text-brand-700" onClick={() => { setStage('contact'); setMessage(''); }} type="button">Kembali ke verifikasi OTP</button>
        </> : stage === 'otp' ? <>
          <p className="mt-2 text-sm leading-6 text-muted">Masukkan kode OTP yang dikirim ke Telegram yang sudah terhubung dengan akun wali.</p>
          <div className="mt-4 flex flex-col gap-3 sm:flex-row">
            <input className="min-w-0 flex-1 rounded-2xl border bg-white px-4 py-3 text-sm tracking-[0.25em]" inputMode="numeric" maxLength={6} onChange={e => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))} placeholder="6 digit OTP" value={otp}/>
            <button className="rounded-2xl bg-brand-600 px-5 py-3 text-sm font-black text-white disabled:opacity-60" disabled={loadState === 'loading' || otp.length !== 6} onClick={() => void verify()} type="button">{loadState === 'loading' ? 'Memverifikasi...' : 'Verifikasi OTP'}</button>
          </div>
          <button className="mt-3 text-sm font-bold text-brand-700" onClick={() => void requestOtp()} type="button">Kirim ulang OTP</button>
        </> : stage === 'contact' ? <>
          <p className="mt-2 text-sm leading-6 text-muted">Masukkan nomor HP atau email yang terdaftar pada data wali. OTP akan dikirim melalui Telegram yang telah dihubungkan. Data anak hanya dibuka setelah OTP benar.</p>
          <div className="mt-4 flex flex-col gap-3 sm:flex-row">
            <input className="min-w-0 flex-1 rounded-2xl border bg-white px-4 py-3 text-sm" onChange={e => setContact(e.target.value)} placeholder="Email atau nomor HP wali" value={contact}/>
            <button className="rounded-2xl bg-brand-600 px-5 py-3 text-sm font-black text-white disabled:opacity-60" disabled={loadState === 'loading' || !contact.trim()} onClick={() => void requestOtp()} type="button">{loadState === 'loading' ? 'Mengirim...' : 'Kirim OTP Telegram'}</button>
          </div>
          <button className="mt-3 text-sm font-bold text-brand-700" onClick={() => { setStage('activate'); setMessage(''); }} type="button">Belum menghubungkan Telegram? Aktivasi di sini</button>
        </> : <p className="mt-2 text-sm leading-6 text-muted">Riwayat presensi dan nilai harian anak yang sudah disubmit guru.</p>}
        {message ? <p className={`mt-4 rounded-xl p-3 text-sm font-semibold ${loadState === 'error' ? 'bg-rose-50 text-rose-700' : 'bg-sky-50 text-sky-800'}`}>{message}</p> : null}
      </div> : null}

      {summary ? <>
        {mode === 'overview' ? <ParentTodayBoard summary={summary}/> : <>
          {mode === 'full' ? <ParentSummaryCard summary={summary}/> : null}
          <div className="space-y-4">{summary.students.map(student => mode === 'history' ? <StudentHistoryCard key={student.id} student={student}/> : <StudentOverviewCard key={student.id} showHistory student={student}/>)}</div>
        </>}
        <button className="text-sm font-bold text-brand-700" onClick={() => { setSummary(null); setPortalToken(''); setOtp(''); setStage('contact'); }} type="button">Keluar dari Portal</button>
      </> : <div className="surface-card rounded-[1.5rem] p-5 text-sm leading-6 text-muted">{stage === 'activate' ? 'Aktivasi Telegram diperlukan satu kali sebelum wali dapat meminta OTP.' : 'Verifikasi OTP diperlukan untuk membuka data anak.'}</div>}
    </section>
  );
}
