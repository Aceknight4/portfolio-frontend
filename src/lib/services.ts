/*
 * What the "Build & Automate" page offers. Edit the text here; nothing else needs to change.
 * No prices on purpose: each job is quoted in writing after a short call.
 */
export interface Service {
  title: string;
  who: string;
  summary: string;
  examples: string[];
}

export const SERVICES: Service[] = [
  {
    title: 'Task & workflow automation',
    who: 'Small businesses, teams and individuals',
    summary:
      'Scripts and small services that take over work you repeat by hand, run on a schedule, and tell you when something fails.',
    examples: [
      'Clean, merge and format spreadsheets and CSV exports',
      'Weekly or monthly reports built and sent automatically',
      'File sorting, renaming and backups',
      'Reminders and notifications for deadlines and follow-ups',
    ],
  },
  {
    title: 'Custom backend & API',
    who: 'Startups and businesses that need their own system',
    summary:
      'A Django REST API with login, roles, an admin dashboard and a database, deployed and documented so someone else can maintain it.',
    examples: [
      'Booking, ordering, inventory or membership back ends',
      'Connecting two tools that do not talk to each other',
      'Token authentication, rate limiting and tests included',
    ],
  },
  {
    title: 'Dashboards & reports',
    who: 'Anyone who keeps data in spreadsheets',
    summary:
      'A web page that turns your data into clear tables and charts, with filters and a downloadable report.',
    examples: [
      'Sales, stock or activity overview',
      'Log and alert summaries for IT teams',
      'Simple admin screens in place of shared spreadsheets',
    ],
  },
  {
    title: 'Small-business security check',
    who: 'Small organisations with no security team',
    summary:
      'A practical review of accounts, passwords, backups, devices and access, based on ISO/IEC 27001 controls. You get a written report and a short list of fixes in priority order. It is a review, not a penetration test.',
    examples: [
      'Checklist-led review and short interview',
      'Written findings with a prioritised fix list',
      'Basic security policy templates',
    ],
  },
];

export const PROCESS: { title: string; text: string }[] = [
  { title: 'Short call', text: 'You describe the problem. I ask what it costs you today and what "done" looks like.' },
  { title: 'Scope in writing', text: 'A fixed scope, timeline and price for the first version, so there are no surprises.' },
  { title: 'Build in small steps', text: 'You see working pieces early and can change direction before it is expensive.' },
  { title: 'Handover', text: 'Documentation, tests, and a plain explanation of what to do if something breaks.' },
];
