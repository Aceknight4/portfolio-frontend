/*
 * Optional résumé links, one per side. They are set in Netlify's environment
 * variables, not in code. Create React App only inlines `process.env.REACT_APP_*`
 * when it is written out in full like this, so do not build these names dynamically.
 */
export const RESUME_URL = {
  // Falls back to the single REACT_APP_RESUME_URL used before the site had two sides.
  security: process.env.REACT_APP_RESUME_URL_SECURITY || process.env.REACT_APP_RESUME_URL || '',
  build: process.env.REACT_APP_RESUME_URL_BUILD || '',
};
