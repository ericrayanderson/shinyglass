// Shared by the documentation tools. Keep file generation in the browser.
export const byId = id => document.getElementById(id);

const liveTimers = new WeakMap();
export function announce(message, region = byId('feedback')) {
  clearTimeout(liveTimers.get(region));
  region.textContent = message;
  liveTimers.set(region, setTimeout(() => { region.textContent = ''; }, 3500));
}

export async function copy(text, message, region = byId('feedback')) {
  try {
    await navigator.clipboard.writeText(text);
    announce(message, region);
  } catch {
    // Restricted browsers still allow selecting and copying text manually.
    const manual = document.createElement('dialog');
    manual.className = 'manual-copy';
    const label = document.createElement('label');
    label.textContent = 'Copy the selected text';
    const field = document.createElement('textarea');
    field.value = text;
    field.readOnly = true;
    label.append(field);
    const close = document.createElement('button');
    close.textContent = 'Done';
    close.addEventListener('click', () => manual.close());
    manual.append(label, close);
    manual.setAttribute('aria-label', 'Copy manually');
    document.body.append(manual);
    manual.addEventListener('close', () => manual.remove(), { once: true });
    manual.showModal();
    field.focus();
    field.select();
  }
}

export function fileLink(anchor, text, name, type = 'text/plain') {
  if (anchor.href.startsWith('blob:')) URL.revokeObjectURL(anchor.href);
  anchor.download = name;
  anchor.href = URL.createObjectURL(new Blob([text], { type: type + ';charset=utf-8' }));
}
