export function toBase64(bytes: Uint8Array): string {
	let binary = '';
	// In chunks, because each byte becomes a function argument.
	for (let start = 0; start < bytes.length; start += 0x8000) {
		binary += String.fromCharCode(...bytes.subarray(start, start + 0x8000));
	}
	return btoa(binary);
}
