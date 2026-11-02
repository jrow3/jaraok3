import type { RequestHandler } from './$types';
import favicon from '$lib/assets/favicon.svg';
import { readFeatures } from '$lib/server/features';

// An iPhone only lets a page send notifications once it is on the Home Screen as an app,
// which takes a manifest that opens it standalone.
export const GET: RequestHandler = () => {
	const { appName } = readFeatures();
	return new Response(
		JSON.stringify({
			name: appName,
			short_name: appName,
			start_url: '/',
			scope: '/',
			display: 'standalone',
			icons: [{ src: favicon, sizes: 'any', type: 'image/svg+xml' }]
		}),
		{ headers: { 'content-type': 'application/manifest+json' } }
	);
};
