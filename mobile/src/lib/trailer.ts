/** The video in a YouTube address, or nothing when it is some other link. */
export const videoId = (link: string) => link.match(/^https?:\/\/(?:www\.|m\.)?(?:youtube(?:-nocookie)?\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/)|youtu\.be\/)([\w-]{11})/)?.[1] || '';
let open: ((id: string, title: string) => void) | null = null;
export const onTrailer = (show: typeof open) => {open = show;};
/** Plays a trailer over the current screen. False when the link isn't a video this app can play. */
export function playTrailer(link: string, title = '') {
  const id = videoId(link); if (!id || !open) return false;
  open(id, title); return true;
}
