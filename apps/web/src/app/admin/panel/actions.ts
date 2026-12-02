'use server';

import { redirect } from 'next/navigation';
import { endSession, passwordMatches, startSession } from '@/lib/admin-auth';

export async function login(formData: FormData): Promise<void> {
  const ok = await passwordMatches(String(formData.get('password') ?? ''));
  if (!ok) {
    // Frena los intentos repetidos; la defensa principal es una contraseña larga.
    await new Promise((r) => setTimeout(r, 1500));
    redirect('/admin/panel?e=1');
  }
  await startSession();
  redirect('/admin/panel');
}

export async function logout(): Promise<void> {
  await endSession();
  redirect('/admin/panel');
}
