import { readToken } from './decap-token.js';

const section = document.querySelector('#role-resumes');
const token = () => { try { return readToken(localStorage); } catch { return null; } };
let generation = 0;
let previewUrl;
function clear() {
  generation++;
  section.hidden = true;
  section.replaceChildren();
  if (previewUrl) URL.revokeObjectURL(previewUrl);
  previewUrl = undefined;
}
async function refresh() {
  clear();
  const current = token();
  if (!current) return;
  const attempt = generation;
  const active = () => attempt === generation && token() === current;
  const get = path => fetch(path, { headers: { authorization: 'Bearer ' + current }, cache: 'no-store' });
  try {
    const response = await get('/api/resumes');
    if (!response.ok) return;
    const roles = await response.json();
    if (!active()) return;
    const heading = document.createElement('h2');
    heading.textContent = 'Role-specific resumes';
    section.append(heading);
    const output = document.createElement('div');
    let selection = 0;
    for (const { id, label } of roles) {
      const button = document.createElement('button');
      button.textContent = 'View ' + label + ' resume';
      button.onclick = async () => {
        if (!active()) return clear();
        const selected = ++selection;
        output.textContent = 'Loading resume…';
        try {
          const result = await get('/api/resumes/' + encodeURIComponent(id));
          if (!result.ok) throw Error();
          const blob = await result.blob();
          if (!active() || selected !== selection) return;
          if (previewUrl) URL.revokeObjectURL(previewUrl);
          previewUrl = URL.createObjectURL(blob);
          const link = document.createElement('a');
          link.href = previewUrl;
          link.download = 'David_Vasandani_' + id + '.pdf';
          link.textContent = 'Download ' + label + ' PDF';
          const frame = document.createElement('iframe');
          frame.src = previewUrl;
          frame.title = label + ' resume';
          frame.style.cssText = 'width:100%;height:75vh;border:0';
          output.replaceChildren(link, frame);
        } catch {
          if (active() && selected === selection) output.textContent = 'Unable to load this resume. Check your sign-in and try again.';
        }
      };
      section.append(button);
    }
    section.append(output);
    section.hidden = false;
  } catch { if (active()) clear(); }
}
window.addEventListener('storage', event => {
  if (!event.key || event.key === 'decap-cms-user') void refresh();
});
window.addEventListener('pagehide', clear);
window.addEventListener('pageshow', refresh);
