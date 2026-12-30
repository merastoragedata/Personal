// No database is connected yet: the portal runs on made-up data in the browser only.
// The database will be a new schema of its own (see docs/DESIGN.md section 9). Do not fill this in before the
// calls in api.js are replaced: the old ones read and write the Karjat portal's data.
export const SUPABASE = { url: '', key: '' };

// Left from the Karjat portal; removed with the Google Sheet code.
export const SERVICE_VERSION = '2026-12-24b';
