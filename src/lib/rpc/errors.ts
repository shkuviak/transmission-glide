export type DaemonErrorKind =
	/** No usable answer: network failure, timeout or a server error. */
	| 'unreachable'
	/** The password is missing or wrong. */
	| 'unauthorized'
	/** The Daemon's address or host allow-list turned us away. */
	| 'forbidden'
	/** The Daemon understood the request and refused it. */
	| 'rejected'
	/** The answer was not what the protocol promises. */
	| 'protocol';

export class DaemonError extends Error {
	override readonly name = 'DaemonError';

	constructor(
		readonly kind: DaemonErrorKind,
		message: string,
		options?: ErrorOptions
	) {
		super(message, options);
	}
}
