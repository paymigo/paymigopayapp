// Build-time config. mode 'test' = mock providers + ZZ TEST data. No keys ever live here.
window.PAYMIGO_CONFIG = { mode: 'test', apiBase: 'https://pay-api.getpaymigo.com', getSession: async () => localStorage.getItem('pm_session') || '' };
