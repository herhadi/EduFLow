'use client';

import { useRouter } from 'next/navigation';
import { FormEvent, useEffect, useState } from 'react';
import { api, type LoginResult } from '../../lib/api';
import { saveSession } from '../../lib/session';
import { PasswordToggleIcon } from '../ui/password-toggle-icon';
import { LoginLayout } from './login-layout';
import { getDashboardPathForRoles } from '../../lib/navigation.config';

export function CredentialLogin({ audience }: { audience: 'staff' | 'student' }) {
  const router = useRouter();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [repeatPassword, setRepeatPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isRedirecting, setIsRedirecting] = useState(false);
  const [isRequestingReset, setIsRequestingReset] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [forgotPasswordMessage, setForgotPasswordMessage] = useState('');
  const [showForgotPasswordHelp, setShowForgotPasswordHelp] = useState(false);
  const [pendingSession, setPendingSession] = useState<LoginResult | null>(null);

  useEffect(() => {
    const searchParams = new URLSearchParams(window.location.search);

    if (searchParams.get('reason') === 'session-expired') {
      setErrorMessage('Session berakhir atau token tidak valid. Silakan login ulang.');
      return;
    }

    const accessToken = localStorage.getItem('accessToken');
    const expiresAt = localStorage.getItem('sessionExpiresAt');

    if (!accessToken || !expiresAt || new Date(expiresAt).getTime() <= Date.now()) {
      return;
    }

    let isActive = true;
    setIsRedirecting(true);

    void api.getMyProfile()
      .then((response) => {
        if (!isActive) return;
        const roles = response.data.roles ?? [];
        if (audience === 'student' && !roles.includes('siswa')) {
          setIsRedirecting(false);
          setErrorMessage('Akun ini bukan akun Portal Siswa. Silakan gunakan halaman Login KBM.');
          return;
        }
        redirectToDashboard(roles);
      })
      .catch(() => {
        if (!isActive) return;
        setIsRedirecting(false);
      });

    return () => {
      isActive = false;
    };
  }, []);

  function redirectToDashboard(roles: string[] = []) {
    setIsRedirecting(true);
    router.replace(getDashboardPathForRoles(roles));
    router.refresh();
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsLoading(true);
    setErrorMessage('');
    let keepLoadingForRedirect = false;

    try {
      const formData = new FormData(event.currentTarget);
      const submittedUsername = String(formData.get('username') ?? '').trim();
      const submittedPassword = String(formData.get('password') ?? '');

      if (!submittedUsername || !submittedPassword) {
        setErrorMessage('Username/email dan password wajib diisi.');
        return;
      }

      const session = await api.login({
        username: submittedUsername,
        password: submittedPassword,
      });
      if (audience === 'student' && !(session.user.roles ?? []).includes('siswa')) {
        setErrorMessage('Akun ini bukan akun Portal Siswa. Silakan gunakan halaman Login KBM.');
        return;
      }
      setUsername(submittedUsername);
      saveSession(session);

      if (session.user.mustChangePassword) {
        setPendingSession(session);
        setPassword('');
        setErrorMessage('');
        return;
      }

      keepLoadingForRedirect = true;
      redirectToDashboard(session.user.roles ?? []);
    } catch {
      setErrorMessage('Username/email atau password salah. Periksa kembali data login Anda.');
    } finally {
      if (!keepLoadingForRedirect) {
        setIsLoading(false);
      }
    }
  }

  async function handleChangeInitialPassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!pendingSession) {
      return;
    }

    setIsLoading(true);
    setErrorMessage('');
    let keepLoadingForRedirect = false;

    const formData = new FormData(event.currentTarget);
    const submittedNewPassword = String(formData.get('newPassword') ?? '');
    const submittedRepeatPassword = String(formData.get('repeatPassword') ?? '');

    if (!submittedNewPassword || !submittedRepeatPassword) {
      setIsLoading(false);
      setErrorMessage('Password baru dan konfirmasi wajib diisi.');
      return;
    }

    if (submittedNewPassword !== submittedRepeatPassword) {
      setIsLoading(false);
      setErrorMessage('Konfirmasi password tidak sama.');
      return;
    }

    try {
      const response = await api.changeInitialPassword({
        newPassword: submittedNewPassword,
        repeatPassword: submittedRepeatPassword,
      });
      const nextSession = {
        ...pendingSession,
        user: response.data,
      };

      if (audience === 'student' && !(response.data.roles ?? []).includes('siswa')) {
        setErrorMessage('Akun ini bukan akun Portal Siswa. Silakan gunakan halaman Login KBM.');
        return;
      }
      saveSession(nextSession);
      keepLoadingForRedirect = true;
      redirectToDashboard(response.data.roles ?? []);
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : 'Password baru belum bisa disimpan.',
      );
    } finally {
      if (!keepLoadingForRedirect) {
        setIsLoading(false);
      }
    }
  }

  async function handleRequestPasswordReset() {
    const submittedUsername = username.trim();
    setForgotPasswordMessage('');
    setErrorMessage('');

    if (!submittedUsername) {
      setForgotPasswordMessage('Isi username atau email terlebih dahulu.');
      return;
    }

    setIsRequestingReset(true);

    try {
      const response = await api.requestPasswordReset({
        username: submittedUsername,
      });
      setForgotPasswordMessage(
        response.message ?? 'Jika username valid, request reset password akan diteruskan ke admin sekolah.',
      );
    } catch (error) {
      setForgotPasswordMessage(
        error instanceof Error
          ? error.message
          : 'Request reset password belum bisa dikirim.',
      );
    } finally {
      setIsRequestingReset(false);
    }
  }

  return (
    <>
      {isRedirecting ? (
        <div className="absolute inset-0 z-30 grid place-items-center bg-white/85 px-6 text-center backdrop-blur-md dark:bg-slate-950/80">
          <div className="surface-card max-w-sm rounded-[2rem] p-6">
            <p className="text-xs font-black uppercase tracking-[0.12em] text-brand-600">
              Login berhasil
            </p>
            <h2 className="mt-2 text-2xl font-black text-ink">
              Membuka beranda...
            </h2>
            <p className="mt-2 text-sm font-semibold leading-6 text-muted">
              Session sudah tersimpan. Anda sedang diarahkan ke dashboard sesuai role akun.
            </p>
          </div>
        </div>
      ) : null}
      <LoginLayout
        portalLabel={audience === 'student' ? 'Portal Siswa' : 'Login KBM'}
        asideTitle={audience === 'student' ? 'Ruang belajar digital yang mudah diakses.' : 'Monitoring KBM yang lebih tenang dan tertata.'}
        asideDescription={audience === 'student' ? 'Akses kuis, rapor, dan informasi pembelajaran melalui satu portal siswa.' : 'Jadwal, agenda harian, presensi, perangkat ajar, nilai, dan laporan sekolah dalam satu ruang kerja.'}
        features={audience === 'student' ? [['Kuis', 'Tugas pembelajaran'], ['Rapor', 'Riwayat belajar'], ['Informasi', 'Update sekolah']] : [['Jadwal', 'Agenda efektif'], ['Presensi', 'KBM harian'], ['Laporan', 'Pantauan siswa']]}
      >
        <section className="surface-card rounded-[2rem] p-5 sm:p-7">
          <p className="text-xs font-black tracking-[0.12em] text-brand-600 uppercase">
            {pendingSession ? 'Password Default' : audience === 'student' ? 'Akun Siswa' : 'Login KBM'}
          </p>
          <h1 className="mt-2 text-3xl font-black tracking-tight text-ink">
            {pendingSession ? 'Ganti Password' : audience === 'student' ? 'Masuk Portal Siswa' : 'Masuk ke EduFlow'}
          </h1>
          <p className="mt-2 text-sm leading-6 text-muted">
            {pendingSession
              ? 'Akun masih memakai password default. Buat password baru sebelum masuk dashboard.'
              : audience === 'student' ? 'Masuk menggunakan akun siswa yang diberikan oleh sekolah.' : 'Masuk memakai username atau email. Session aktif selama 24 jam.'}
          </p>

          <form
            className="mt-6 space-y-4"
            noValidate
            onSubmit={pendingSession ? handleChangeInitialPassword : handleSubmit}
          >
            {pendingSession ? null : (
              <>
                <label className="grid gap-2 text-sm font-bold text-slate-700">
                  {audience === 'student' ? 'NIS / Username' : 'Username atau Email'}
                  <input
                    autoComplete="username"
                    className="rounded-2xl border border-blue-100 bg-blue-50/50 px-4 py-3 text-sm font-normal outline-none transition focus:border-brand-600 focus:bg-white"
                    name="username"
                    onChange={(event) => setUsername(event.target.value)}
                    placeholder={audience === 'student' ? 'Masukkan NIS atau username' : 'Masukkan username atau email'}
                    type="text"
                    value={username}
                  />
                </label>

                <label className="grid gap-2 text-sm font-bold text-slate-700">
                  Password
                  <span className="flex overflow-hidden rounded-2xl border border-blue-100 bg-blue-50/50 transition focus-within:border-brand-600 focus-within:bg-white">
                    <input
                      autoComplete="current-password"
                      className="min-w-0 flex-1 bg-transparent px-4 py-3 text-sm font-normal outline-none"
                      maxLength={10}
                      minLength={6}
                      name="password"
                      onChange={(event) => setPassword(event.target.value)}
                      placeholder=""
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                    />
                    <button
                      aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
                      className="grid place-items-center px-4 text-brand-700"
                      onClick={() => setShowPassword((current) => !current)}
                      type="button"
                    >
                      <PasswordToggleIcon visible={showPassword} />
                    </button>
                  </span>
                </label>

                <div className="flex items-center justify-between gap-3 text-sm">
                  <label className="flex items-center gap-2 font-semibold text-muted">
                    <input className="size-4 accent-brand-600" type="checkbox" />
                    Ingat saya
                  </label>
                  <button
                    className="cursor-pointer font-bold text-brand-700 underline-offset-4 transition hover:text-brand-800 hover:underline"
                    onClick={() => setShowForgotPasswordHelp((current) => !current)}
                    type="button"
                  >
                    Lupa password?
                  </button>
                </div>
              </>
            )}

            {!pendingSession && showForgotPasswordHelp ? (
              <div className="rounded-2xl border border-orange-200 bg-orange-50/90 p-4 text-sm leading-6 text-orange-950 shadow-sm shadow-orange-100">
                <p className="font-black">Reset password lewat operator sekolah.</p>
                <p className="mt-1 font-semibold text-orange-900">
                  Isi username atau email, lalu kirim request. Jika data valid,
                  request akan masuk ke Inbox admin/root untuk ditindaklanjuti.
                </p>
                <button
                  className="mt-3 rounded-2xl border border-amber-300 bg-amber-100 px-4 py-2 text-xs font-black text-amber-900 transition hover:border-amber-400 hover:bg-amber-200 disabled:cursor-not-allowed disabled:border-slate-200 disabled:bg-slate-100 disabled:text-slate-400"
                  disabled={isRequestingReset}
                  onClick={() => void handleRequestPasswordReset()}
                  type="button"
                >
                  {isRequestingReset ? 'Mengirim...' : 'Kirim Request Reset'}
                </button>
                {forgotPasswordMessage ? (
                  <p className="mt-3 rounded-xl border border-orange-100 bg-white/90 p-3 text-xs font-bold text-orange-900">
                    {forgotPasswordMessage}
                  </p>
                ) : null}
              </div>
            ) : null}

            {pendingSession ? (
              <>
                <PasswordField
                  label="Password Baru"
                  name="newPassword"
                  onChange={setNewPassword}
                  value={newPassword}
                />
                <PasswordField
                  label="Ulangi Password Baru"
                  name="repeatPassword"
                  onChange={setRepeatPassword}
                  value={repeatPassword}
                />
              </>
            ) : null}

            {errorMessage ? (
              <div className="rounded-2xl border border-rose-100 bg-rose-50 p-3 text-sm font-semibold text-rose-700">
                {errorMessage}
              </div>
            ) : null}

            <button
              className="mt-8 block w-full rounded-2xl bg-brand-600 px-5 py-4 text-center text-sm font-black text-white transition hover:bg-brand-700 disabled:cursor-not-allowed disabled:bg-slate-400 disabled:text-slate-100 disabled:opacity-70 dark:disabled:bg-slate-700 dark:disabled:text-slate-400"
              disabled={isLoading || isRedirecting}
              type="submit"
            >
              {isRedirecting
                ? 'Membuka beranda...'
                : isLoading
                ? pendingSession
                  ? 'Menyimpan...'
                  : 'Masuk...'
                : pendingSession
                  ? 'Simpan Password & Masuk'
                  : audience === 'student' ? 'Masuk Portal Siswa' : 'Masuk Sistem EduFlow'}
            </button>
          </form>
        </section>
      </LoginLayout>
    </>
  );
}

function PasswordField({
  label,
  name,
  onChange,
  value,
}: {
  label: string;
  name: string;
  onChange: (value: string) => void;
  value: string;
}) {
  const [visible, setVisible] = useState(false);

  return (
    <label className="grid gap-2 text-sm font-bold text-slate-700">
      {label}
      <span className="flex overflow-hidden rounded-2xl border border-blue-100 bg-blue-50/50 transition focus-within:border-brand-600 focus-within:bg-white">
        <input
          autoComplete="new-password"
          className="min-w-0 flex-1 bg-transparent px-4 py-3 text-sm font-normal outline-none"
          maxLength={10}
          minLength={6}
          name={name}
          onChange={(event) => onChange(event.target.value)}
          type={visible ? 'text' : 'password'}
          value={value}
        />
        <button
          aria-label={visible ? 'Sembunyikan password' : 'Tampilkan password'}
          className="grid place-items-center px-4 text-brand-700"
          onClick={() => setVisible((current) => !current)}
          type="button"
        >
          <PasswordToggleIcon visible={visible} />
        </button>
      </span>
    </label>
  );
}
