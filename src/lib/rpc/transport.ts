import { DaemonError } from './errors';

/** Carries one JSON message to the Daemon and back. Knows nothing about its meaning. */
export interface Transport {
	send(message: unknown, options?: { timeoutMs?: number }): Promise<unknown>;
	/** Changes whenever the Daemon restarts, and about once an hour. Null before first contact. */
	readonly sessionId: string | null;
}

export interface HttpTransportOptions {
	url: string;
	fetch?: typeof fetch;
	timeoutMs?: number;
}

const SESSION_HEADER = 'X-Transmission-Session-Id';

export function createHttpTransport({
	url,
	fetch: doFetch = (...args) => fetch(...args),
	timeoutMs = 15_000
}: HttpTransportOptions): Transport {
	let sessionId: string | null = null;
	/** Until then the browser may be showing its password prompt, which a timeout would close. */
	let hasAnswered = false;

	async function post(body: string, timeout: number): Promise<Response> {
		const headers: Record<string, string> = { 'Content-Type': 'application/json' };
		if (sessionId !== null) headers[SESSION_HEADER] = sessionId;
		try {
			return await doFetch(url, {
				method: 'POST',
				headers,
				body,
				signal: hasAnswered ? AbortSignal.timeout(timeout) : null
			});
		} catch (cause) {
			throw new DaemonError('unreachable', 'The daemon did not answer.', { cause });
		}
	}

	return {
		get sessionId() {
			return sessionId;
		},
		async send(message, { timeoutMs: timeout = timeoutMs } = {}) {
			const body = JSON.stringify(message);
			let response = await post(body, timeout);
			if (response.status === 409) {
				// CSRF protection: the refusal carries the id to use from now on.
				sessionId = response.headers.get(SESSION_HEADER);
				response = await post(body, timeout);
			}
			if (!response.ok) throw errorFor(response.status);
			hasAnswered = true;
			try {
				return await response.json();
			} catch (cause) {
				throw new DaemonError('protocol', 'The daemon sent an unreadable answer.', { cause });
			}
		}
	};
}

function errorFor(status: number): DaemonError {
	switch (status) {
		case 401:
			return new DaemonError('unauthorized', 'The daemon needs a valid user name and password.');
		case 403:
			return new DaemonError(
				'forbidden',
				'The daemon does not allow connections from this address.'
			);
		case 404:
			return new DaemonError('unreachable', 'There is no Transmission daemon at this address.');
		case 421:
			return new DaemonError('forbidden', 'The daemon does not recognise this host name.');
		default:
			return new DaemonError('unreachable', `The daemon answered with HTTP ${status}.`);
	}
}
