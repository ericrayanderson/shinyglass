// Copy the replacement call on its own. The usual pkgdown copy button would
// also copy the deleted line and both diff markers into the user's app.
document.addEventListener('DOMContentLoaded', () => {
  // Pandoc emits empty links to code lines when producing HTML diffs.
  for (const link of document.querySelectorAll('pre.sourceCode a[href^="#cb"][tabindex="-1"]:empty')) {
    const id = link.getAttribute('href').match(/^#cb(\d+)-(\d+)$/);
    if (id) link.setAttribute('aria-label', 'Code block ' + id[1] + ', line ' + id[2]);
  }

  for (const pre of document.querySelectorAll('main pre.diff')) {
    const added = pre.textContent.split('\n').find(line => /^\+ shinyglass::glass_app\(/.test(line));
    if (!added) continue;
    const launcher = added.slice(2);
    const box = pre.parentElement;
    box.classList.add('launcher-diff');
    const button = document.createElement('button');
    button.className = 'copy-launcher';
    button.type = 'button';
    button.textContent = 'Copy new line';
    const status = document.createElement('span');
    status.setAttribute('role', 'status');
    status.className = 'visually-hidden';
    let timer;
    button.addEventListener('click', async () => {
      clearTimeout(timer);
      try {
        await navigator.clipboard.writeText(launcher);
        status.textContent = 'Copied ' + launcher;
        button.textContent = 'Copied';
      } catch {
        const field = document.createElement('textarea');
        field.className = 'manual-launcher';
        field.setAttribute('aria-label', 'Copy the selected launcher');
        field.readOnly = true;
        field.value = launcher;
        box.append(field);
        field.focus();
        field.select();
        field.addEventListener('blur', () => field.remove(), { once:true });
        status.textContent = 'Copy the selected line manually';
      }
      timer = setTimeout(() => {
        status.textContent = '';
        button.textContent = 'Copy new line';
      }, 3000);
    });
    box.append(button, status);
  }
});
