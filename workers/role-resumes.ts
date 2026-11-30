import netflix from '../resume/roles/netflix.json';
import charlie from '../resume/roles/charlie-health.json';
import { authorizeEditor } from './siteping-auth';

const roles = [
  { id: 'netflix', label: 'Netflix', bundle: netflix },
  { id: 'charlie-health', label: 'Charlie Health', bundle: charlie },
];
const headers = { 'cache-control': 'private, no-store', 'x-content-type-options': 'nosniff' };
const decode = (value: string) => Uint8Array.from(atob(value), ch => ch.charCodeAt(0));

export async function roleResumes(request: Request, secret?: string) {
  const editor = await authorizeEditor(request);
  if (editor instanceof Response) return editor;
  if (request.method !== 'GET') return new Response(null, { status: 405, headers });
  const path = new URL(request.url).pathname;
  if (!secret) return new Response(null, { status: 503, headers });
  if (path === '/api/resumes') {
    return Response.json(roles.map(({ id, label }) => ({ id, label })), { headers });
  }
  const role = roles.find(({ id }) => path === '/api/resumes/' + id);
  if (!role) return new Response(null, { status: 404, headers });
  try {
    const key = await crypto.subtle.importKey('raw', decode(secret), 'AES-GCM', false, ['decrypt']);
    const data = decode(role.bundle.pdf);
    const pdf = await crypto.subtle.decrypt({
      name: 'AES-GCM', iv: data.subarray(0, 12), additionalData: new TextEncoder().encode(role.id + '/pdf'),
    }, key, data.subarray(12));
    return new Response(pdf, { headers: { ...headers, 'content-type': 'application/pdf',
      'content-disposition': 'inline; filename="David_Vasandani_' + role.id + '.pdf"' } });
  } catch {
    return new Response(null, { status: 503, headers });
  }
}
