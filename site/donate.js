// Opens a popup with a QR code and a PayPal button when a Donate link is clicked.
// Without JavaScript (or <dialog> support) the link still goes straight to PayPal.
(() => {
  const PAYPAL = 'https://www.paypal.com/donate/?hosted_button_id=BBHM3AD4HWZ5N';
  const LINK = 'a[href*="hosted_button_id=BBHM3AD4HWZ5N"]';
  let dialog;

  function build() {
    const style = document.createElement('style');
    style.textContent = `
.donate-dialog{box-sizing:border-box;width:min(400px,calc(100vw - 32px));max-height:calc(100dvh - 32px);overflow:auto;margin:auto;padding:28px;border:2.5px solid #17131F;border-radius:28px;background:#A8F0CF;color:#17131F;font-family:'Instrument Sans',system-ui,sans-serif;text-align:center}
.donate-dialog::backdrop{background:rgba(23,19,31,.65)}
.donate-dialog h2{font-family:'Bricolage Grotesque',sans-serif;font-size:32px;font-weight:800;letter-spacing:-.025em;line-height:1.1;margin:0 40px 12px}
.donate-dialog p{font-size:16px;line-height:1.5;margin:0 0 18px}
.donate-dialog img{display:block;box-sizing:content-box;width:192px;height:192px;margin:0 auto 18px;padding:24px;background:#fff;border:2.5px solid #17131F;border-radius:20px}
.donate-dialog .donate-paypal{display:block;padding:14px 20px;border:2.5px solid #17131F;border-radius:999px;background:#FFE26A;color:#17131F;font-size:17px;font-weight:700;text-decoration:none}
.donate-dialog .donate-paypal:hover{background:#fff}
.donate-dialog .donate-close{position:absolute;top:16px;right:16px;width:40px;height:40px;padding:0;border:2px solid #17131F;border-radius:50%;background:#fff;color:#17131F;font:700 22px/1 system-ui,sans-serif;cursor:pointer}
.donate-dialog :focus-visible{outline:3px solid #17131F;outline-offset:3px}`;
    document.head.append(style);

    dialog = document.createElement('dialog');
    dialog.className = 'donate-dialog';
    dialog.setAttribute('aria-labelledby', 'donate-title');
    dialog.innerHTML = `
<button type="button" class="donate-close" aria-label="Close">&times;</button>
<h2 id="donate-title">Support Vecto</h2>
<p>Scan the code with your phone, or donate on this device.</p>
<img src="./assets/donate-qr.png" width="192" height="192" alt="QR code that opens the Vecto donation page on PayPal">
<a class="donate-paypal" href="${PAYPAL}" target="_blank" rel="noopener">Donate via PayPal</a>`;
    dialog.addEventListener('click', event => {
      const box = dialog.getBoundingClientRect();
      const outside = event.target === dialog && (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom);
      if (outside || event.target.closest('.donate-close, .donate-paypal')) dialog.close();
    });
    document.body.append(dialog);
  }

  document.addEventListener('click', event => {
    if (event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    const link = event.target.closest?.(LINK);
    if (!link || link.closest('.donate-dialog') || !window.HTMLDialogElement) return;
    event.preventDefault();
    if (!dialog) build();
    if (!dialog.open) dialog.showModal();
  });
})();
