/**
 * URL for a file in `public/`, under the deploy base path
 * (`/pzonetrading-website/` on GitHub Pages, `/` in dev).
 */
export const asset = (path: string) => `${import.meta.env.BASE_URL}${path.replace(/^\//, '')}`;
