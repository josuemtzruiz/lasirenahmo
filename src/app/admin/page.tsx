'use client';

import { useRouter } from 'next/navigation';
import LoginForm from '@/components/account/LoginForm';

export default function AdminLoginPage() {
  const router = useRouter();
  return (
    <main className="flex min-h-dvh items-center justify-center p-4">
      <div className="card w-full max-w-md p-8">
        <h1 className="mb-6 text-center text-3xl font-bold">Panel de La Sirena</h1>
        <LoginForm staffOnly next="/admin/dashboard" onDone={() => router.push('/admin/dashboard')} />
      </div>
    </main>
  );
}
