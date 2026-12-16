// Runs once when the website starts. In production, blog recordings that were queued, or interrupted by a restart
// (a deploy), carry on by themselves shortly after start-up instead of waiting for someone to open the admin.
export async function register() {
  if (process.env.NEXT_RUNTIME !== 'nodejs' || process.env.NODE_ENV !== 'production') return;
  setTimeout(() => {
    import('./lib/server/narration').then(({kickNarrator}) => kickNarrator()).catch(error => console.error('Narration resume failed:', error));
  }, 30_000).unref();
}
