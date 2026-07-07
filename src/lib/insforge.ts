import { createClient, type InsForgeClient } from '@insforge/sdk';

const baseUrl =
  import.meta.env.VITE_INSFORGE_URL ??
  import.meta.env.VITE_INSFORGE_API_BASE ??
  'https://m9t44d3y.us-east.insforge.app';
const anonKey = import.meta.env.VITE_INSFORGE_ANON_KEY ?? '';

export const insforge: InsForgeClient = createClient({ baseUrl, anonKey });

export function setSessionToken(token: string | null) {
  insforge.setAccessToken(token);
}

export async function login(email: string, password: string): Promise<string> {
  const { data, error } = await insforge.auth.signInWithPassword({ email, password });
  if (error) throw new Error(error.message || 'Login failed');
  const token = data?.accessToken;
  if (!token) throw new Error('No token returned');
  return token;
}

export async function signup(email: string, password: string): Promise<string> {
  const { data, error } = await insforge.auth.signUp({ email, password });
  if (error) throw new Error(error.message || 'Signup failed');
  return data?.accessToken ?? '';
}

export async function fetchCurrentUser(): Promise<{ id: string; email: string } | null> {
  const { data, error } = await insforge.auth.getCurrentUser();
  if (error || !data?.user) return null;
  return { id: data.user.id, email: data.user.email ?? '' };
}

export async function uploadPhoto(
  userId: string,
  boardId: string,
  itemId: string,
  blob: Blob
): Promise<{ url: string; key: string }> {
  const path = `${userId}/${boardId}/${itemId}.jpg`;
  const bucket = insforge.storage.from('board-photos');
  await bucket.remove(path);
  const { data, error } = await bucket.upload(path, blob);
  if (error) throw new Error(error.message || 'Upload failed');
  return { url: data!.url, key: data!.key };
}
