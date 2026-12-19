// Filesystems cap a filename at 255 bytes. Next/Vercel write prerender
// artifacts as `<segment><suffix>` (e.g. `.prerender-config.json`), with the
// segment possibly percent-encoded. Keep a wide margin for those suffixes.
export const MAX_STATIC_SEGMENT_BYTES = 200;

// Paths that fail this are left out of generateStaticParams; they still
// render and cache on first request via ISR.
export function isSafeStaticSegment(segment: string): boolean {
	return encodeURIComponent(segment).length <= MAX_STATIC_SEGMENT_BYTES;
}
