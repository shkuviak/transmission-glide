import type { Notifier } from '../state/alerts.svelte';

/** Browsers allow notifications only over HTTPS and on localhost. */
export const canNotify = window.isSecureContext && 'Notification' in window;

/** Asks the user if needed. Returns whether we may show notifications. */
export async function requestNotifications(): Promise<boolean> {
	return canNotify && (await Notification.requestPermission()) === 'granted';
}

export const browserNotifier: Notifier = {
	show(message, onclick) {
		// Whoever is looking at the app does not need to be called back to it.
		if (!canNotify || document.visibilityState === 'visible') return false;
		if (Notification.permission !== 'granted') return false;
		try {
			const notification = new Notification('Transmission Glide', { body: message });
			notification.onclick = () => {
				window.focus();
				notification.close();
				onclick();
			};
			return true;
		} catch {
			// Android has the API, but refuses to use it from a page.
			return false;
		}
	}
};
