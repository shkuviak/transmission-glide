/** Browsers offer the clipboard API only over HTTPS and on localhost, which a NAS often is not. */
export async function copyText(text: string): Promise<void> {
	if (window.isSecureContext) {
		await navigator.clipboard.writeText(text);
		return;
	}
	let isCopied = false;
	const fill = (event: ClipboardEvent) => {
		event.preventDefault();
		event.clipboardData?.setData('text/plain', text);
		isCopied = true;
	};
	document.addEventListener('copy', fill, { once: true });
	document.execCommand('copy');
	document.removeEventListener('copy', fill);
	if (!isCopied) throw new Error('The browser did not allow it.');
}
