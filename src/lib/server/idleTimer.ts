// Starts counting at once; each call starts the count over.
export function idleTimer(idleMs: number, onIdle: () => void): () => void {
	let timer = setTimeout(onIdle, idleMs);
	return () => {
		clearTimeout(timer);
		timer = setTimeout(onIdle, idleMs);
	};
}
