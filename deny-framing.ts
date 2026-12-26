import type { Connect, Plugin } from 'vite';

/**
 * Keeps other sites from showing the app in a frame and tricking the user into clicking in it.
 * Vite's own `headers` options do not reach the page, because SvelteKit serves it.
 */
export function denyFraming(): Plugin {
	const addHeaders: Connect.NextHandleFunction = (_request, response, next) => {
		response.setHeader('X-Frame-Options', 'DENY');
		response.setHeader('Content-Security-Policy', "frame-ancestors 'none'");
		next();
	};
	return {
		name: 'deny-framing',
		configureServer: ({ middlewares }) => void middlewares.use(addHeaders),
		configurePreviewServer: ({ middlewares }) => void middlewares.use(addHeaders)
	};
}
