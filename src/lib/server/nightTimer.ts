// One timer for the end of the running party. Every change sets it again from the latest
// activity, so it only fires once the party has really gone quiet.
export function nightTimer(endsAt: () => number | null, onEnd: () => void): () => void {
	let timer: ReturnType<typeof setTimeout> | null = null;
	return () => {
		if (timer) clearTimeout(timer);
		timer = null;
		const at = endsAt();
		if (at === null) return;
		timer = setTimeout(onEnd, Math.max(0, at - Date.now()));
	};
}
