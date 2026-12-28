(() => {
  const dialog = document.createElement('dialog');
  dialog.className = 'community-dialog';
  dialog.setAttribute('aria-labelledby', 'community-dialog-title');
  dialog.innerHTML = `
    <div class="community-dialog-head">
      <h2 id="community-dialog-title">Find your people.</h2>
      <button class="community-dialog-close" type="button">Close</button>
    </div>
    <p>Choose how you’d like to connect with Confluence.</p>
    <nav aria-label="Ways to connect">
      <a href="https://docs.google.com/forms/d/e/1FAIpQLSfaSUq4_Lh7QuROzlxcZIDcEM2YG_56jb2qLpFfSZQgP0Rg3Q/viewform?usp=he" target="_blank" rel="noopener noreferrer">Volunteer with Confluence</a>
      <a href="https://chat.whatsapp.com/IBjrT0ifvZmFuFhdu8WW2w!" target="_blank" rel="noopener noreferrer">Join the community chat</a>
      <a href="https://www.instagram.com/confluence.society/" target="_blank" rel="noopener noreferrer">Follow on Instagram</a>
    </nav>`;
  document.body.append(dialog);

  document.addEventListener('click', event => {
    const trigger = event.target.closest('[data-community-popup]');
    if (!trigger) return;
    event.preventDefault();
    if (!dialog.open) dialog.showModal();
  });
  dialog.querySelector('.community-dialog-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => {
    if (event.target === dialog) dialog.close();
  });
})();
