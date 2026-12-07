import {
  Profile, Project, Skill, Experience,
  ContactMessage, ContactPayload, PaginatedResponse
} from './types';
import { request, checkHealth, ApiHealth } from './lib/http';

// Production URL comes from REACT_APP_API_URL (Netlify env var, or .env.production).
// The localhost fallback is for `npm start` against a local Django only.
const BASE = (process.env.REACT_APP_API_URL || 'http://127.0.0.1:8000/api').replace(/\/+$/, '');

const token    = (): string | null  => localStorage.getItem('token');
const headers  = (): HeadersInit    => ({
  'Content-Type': 'application/json',
  ...(token() && { Authorization: `Token ${token()}` }),
});

// ── auth ────────────────────────────────────────────────────────────────────

export const login = async (username: string, password: string): Promise<string> => {
  const res  = await fetch(`${BASE}/auth/login/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error('Invalid credentials');
  return data.token as string;
};

// ── public ──────────────────────────────────────────────────────────────────
// These go through lib/http.ts: long cold-start timeout, retries on transient
// failures, and typed ApiErrors (callers must surface them - never swallow).

export const API_BASE = BASE;

let warmUp: Promise<ApiHealth> | null = null;

/**
 * Health-check request that wakes the free instance. Shared: every caller gets
 * the same in-flight promise. Pass force=true to try again after a failure.
 */
export const wakeApi = (force = false): Promise<ApiHealth> => {
  if (!warmUp || force) warmUp = checkHealth(BASE);
  return warmUp;
};

const asPage = <T>(data: PaginatedResponse<T> | T[]): PaginatedResponse<T> =>
  Array.isArray(data)
    ? { count: data.length, next: null, previous: null, results: data }
    : data;

const getPage = async <T>(
  resource: string,
  params: Record<string, string> = {},
  signal?: AbortSignal,
): Promise<PaginatedResponse<T>> => {
  const qs = new URLSearchParams(params).toString();
  const data = await request<PaginatedResponse<T> | T[]>(
    `${BASE}/${resource}/${qs ? '?' + qs : ''}`,
    { signal },
  );
  return asPage(data);
};

const MAX_PAGES = 20;

/** Every row of a paginated resource (follows `next` by page number). */
const getAll = async <T>(
  resource: string,
  params: Record<string, string> = {},
  signal?: AbortSignal,
): Promise<T[]> => {
  const rows: T[] = [];
  for (let page = 1; page <= MAX_PAGES; page += 1) {
    const data = await getPage<T>(resource, { ...params, page: String(page) }, signal);
    rows.push(...data.results);
    if (!data.next) break;
  }
  return rows;
};

export const getProfile = (signal?: AbortSignal): Promise<Profile> =>
  request<Profile>(`${BASE}/profile/`, { signal });

export const getProject = (id: number, signal?: AbortSignal): Promise<Project> =>
  request<Project>(`${BASE}/projects/${id}/`, { signal });

export const getProjects = (params: Record<string, string> = {}): Promise<PaginatedResponse<Project>> =>
  getPage<Project>('projects', params);

export const getSkills = (): Promise<PaginatedResponse<Skill>> => getPage<Skill>('skills');

export const getExperience = (): Promise<PaginatedResponse<Experience>> =>
  getPage<Experience>('experience');

export const getAllProjects   = (signal?: AbortSignal): Promise<Project[]>    => getAll<Project>('projects', {}, signal);
export const getAllSkills     = (signal?: AbortSignal): Promise<Skill[]>      => getAll<Skill>('skills', {}, signal);
export const getAllExperience = (signal?: AbortSignal): Promise<Experience[]> => getAll<Experience>('experience', {}, signal);

export const sendContact = async (payload: ContactPayload): Promise<void> => {
  // POST: lib/http only retries it on a gateway 502/503/504 (request never reached the app).
  await request<unknown>(`${BASE}/contact/`, { method: 'POST', body: payload });
};

// ── admin ───────────────────────────────────────────────────────────────────

export const adminGetProfile  = async (): Promise<Profile> => {
  const res = await fetch(`${BASE}/admin/profile/`, { headers: headers() });
  if (!res.ok) throw new Error('Unauthorized');
  return res.json();
};

export const adminUpdateProfile = async (data: Partial<Profile>): Promise<Profile> => {
  const res = await fetch(`${BASE}/admin/profile/`, {
    method: 'PATCH', headers: headers(), body: JSON.stringify(data),
  });
  const json = await res.json();
  if (!res.ok) throw new Error(JSON.stringify(json));
  return json;
};

export const adminGetProjects = async (): Promise<PaginatedResponse<Project>> => {
  const res = await fetch(`${BASE}/admin/projects/`, { headers: headers() });
  if (!res.ok) throw new Error('Unauthorized');
  return res.json();
};

export const adminCreateProject = async (data: Partial<Project>): Promise<Project> => {
  const res = await fetch(`${BASE}/admin/projects/`, {
    method: 'POST', headers: headers(), body: JSON.stringify(data),
  });
  const json = await res.json();
  if (!res.ok) throw new Error(JSON.stringify(json));
  return json;
};

export const adminUpdateProject = async (id: number, data: Partial<Project>): Promise<Project> => {
  const res = await fetch(`${BASE}/admin/projects/${id}/`, {
    method: 'PATCH', headers: headers(), body: JSON.stringify(data),
  });
  const json = await res.json();
  if (!res.ok) throw new Error(JSON.stringify(json));
  return json;
};

export const adminDeleteProject = async (id: number): Promise<void> => {
  const res = await fetch(`${BASE}/admin/projects/${id}/`, {
    method: 'DELETE', headers: headers(),
  });
  if (!res.ok) throw new Error('Could not delete project');
};

export const adminGetSkills = async (): Promise<PaginatedResponse<Skill>> => {
  const res = await fetch(`${BASE}/admin/skills/`, { headers: headers() });
  if (!res.ok) throw new Error('Unauthorized');
  return res.json();
};

export const adminCreateSkill = async (data: Partial<Skill>): Promise<Skill> => {
  const res = await fetch(`${BASE}/admin/skills/`, {
    method: 'POST', headers: headers(), body: JSON.stringify(data),
  });
  const json = await res.json();
  if (!res.ok) throw new Error(JSON.stringify(json));
  return json;
};

export const adminUpdateSkill = async (id: number, data: Partial<Skill>): Promise<Skill> => {
  const res = await fetch(`${BASE}/admin/skills/${id}/`, {
    method: 'PATCH', headers: headers(), body: JSON.stringify(data),
  });
  const json = await res.json();
  if (!res.ok) throw new Error(JSON.stringify(json));
  return json;
};

export const adminDeleteSkill = async (id: number): Promise<void> => {
  const res = await fetch(`${BASE}/admin/skills/${id}/`, {
    method: 'DELETE', headers: headers(),
  });
  if (!res.ok) throw new Error('Could not delete skill');
};

export const adminGetExperience = async (): Promise<PaginatedResponse<Experience>> => {
  const res = await fetch(`${BASE}/admin/experience/`, { headers: headers() });
  if (!res.ok) throw new Error('Unauthorized');
  return res.json();
};

export const adminCreateExperience = async (data: Partial<Experience>): Promise<Experience> => {
  const res = await fetch(`${BASE}/admin/experience/`, {
    method: 'POST', headers: headers(), body: JSON.stringify(data),
  });
  const json = await res.json();
  if (!res.ok) throw new Error(JSON.stringify(json));
  return json;
};

export const adminUpdateExperience = async (id: number, data: Partial<Experience>): Promise<Experience> => {
  const res = await fetch(`${BASE}/admin/experience/${id}/`, {
    method: 'PATCH', headers: headers(), body: JSON.stringify(data),
  });
  const json = await res.json();
  if (!res.ok) throw new Error(JSON.stringify(json));
  return json;
};

export const adminDeleteExperience = async (id: number): Promise<void> => {
  const res = await fetch(`${BASE}/admin/experience/${id}/`, {
    method: 'DELETE', headers: headers(),
  });
  if (!res.ok) throw new Error('Could not delete experience');
};

export const adminGetMessages = async (): Promise<PaginatedResponse<ContactMessage>> => {
  const res = await fetch(`${BASE}/admin/messages/`, { headers: headers() });
  if (!res.ok) throw new Error('Unauthorized');
  return res.json();
};

export const adminMarkRead = async (id: number): Promise<ContactMessage> => {
  const res = await fetch(`${BASE}/admin/messages/${id}/`, {
    method: 'PATCH', headers: headers(), body: JSON.stringify({ is_read: true }),
  });
  const json = await res.json();
  if (!res.ok) throw new Error(JSON.stringify(json));
  return json;
};

export const adminDeleteMessage = async (id: number): Promise<void> => {
  const res = await fetch(`${BASE}/admin/messages/${id}/`, {
    method: 'DELETE', headers: headers(),
  });
  if (!res.ok) throw new Error('Could not delete message');
};

export const saveSession  = (t: string): void => localStorage.setItem('token', t);
export const clearSession = ():  void => localStorage.removeItem('token');
export const isLoggedIn   = (): boolean => !!localStorage.getItem('token');