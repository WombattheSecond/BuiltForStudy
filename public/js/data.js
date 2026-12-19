/* ------------------------------------------------------------------
   EDIT THIS FILE to change tutors, subjects, hours and contact details.
   The website and the booking server both read it.
------------------------------------------------------------------- */
(function (root) {
  const DATA = {
    business: {
      name: 'Built For Study',
      // Leave a contact blank and it stays hidden on the site.
      email: '',
      phone: '',
      location: '',
      timezone: 'Australia/Sydney',
      timezoneLabel: 'Sydney time',
      sessionMinutes: 60,
      bookAheadWeeks: 8,
      closedDates: ['2026-12-25', '2026-12-26', '2027-01-01']
    },

    // years: [lowest, highest]. 0 means Prep / Kindergarten.
    // colour: blue, deep, navy, green, yellow, paper
    subjects: [
      { id: 'primary',    name: 'Primary foundations', years: [0, 6],   colour: 'yellow', blurb: 'Reading, writing and number skills' },
      { id: 'maths',      name: 'Mathematics',         years: [5, 12],  colour: 'blue',   blurb: 'Fractions through to calculus' },
      { id: 'english',    name: 'English',             years: [5, 12],  colour: 'green',  blurb: 'Essays, texts and clear writing' },
      { id: 'science',    name: 'Junior science',      years: [7, 10],  colour: 'paper',  blurb: 'The groundwork for senior science' },
      { id: 'biology',    name: 'Biology',             years: [11, 12], colour: 'green',  blurb: 'Cells, genetics and ecosystems' },
      { id: 'chemistry',  name: 'Chemistry',           years: [11, 12], colour: 'yellow', blurb: 'Reactions, bonding and the mole' },
      { id: 'physics',    name: 'Physics',             years: [11, 12], colour: 'navy',   blurb: 'Motion, fields and waves' },
      { id: 'humanities', name: 'Humanities',          years: [7, 12],  colour: 'blue',   blurb: 'History, geography and economics' }
    ],

    /* SAMPLE TUTORS. Replace these with your real team.
       sample: true shows a "Sample profile" label. Delete that line on real tutors.
       photo:  put a picture in public/assets and write e.g. 'assets/jo.jpg' (optional).
       hours:  0 = Sunday, 1 = Monday ... 6 = Saturday. 24-hour start times. */
    tutors: [
      {
        id: 'amara', name: 'Amara Lewis', sample: true, photo: '', colour: 'blue', years: [5, 12],
        subjects: ['maths', 'physics'], modes: ['Online', 'In person'],
        line: 'Draws it first, solves it second.',
        bio: 'I start with a sketch. Once you can see what a problem is asking, the algebra has something to hold on to. Bring the question you keep skipping.',
        hours: { 1: ['15:30', '16:30', '17:30'], 3: ['15:30', '16:30', '17:30', '18:30'], 6: ['09:00', '10:00', '11:00'] }
      },
      {
        id: 'theo', name: 'Theo Marsh', sample: true, photo: '', colour: 'green', years: [5, 12],
        subjects: ['english', 'humanities'], modes: ['Online', 'In person'],
        line: 'Turns a blank page into a plan.',
        bio: 'Most essays go wrong before the first sentence. We work out what you think, build a plan around it, then make each paragraph earn its place.',
        hours: { 2: ['15:30', '16:30', '17:30'], 4: ['15:30', '16:30', '17:30', '18:30'], 6: ['10:00', '11:00', '12:00'] }
      },
      {
        id: 'priya', name: 'Priya Nair', sample: true, photo: '', colour: 'yellow', years: [7, 12],
        subjects: ['chemistry', 'biology', 'science'], modes: ['Online'],
        line: 'Explains the why behind the rule.',
        bio: 'Science gets easier when it stops being a list. We connect each idea to the one before it, then test it with exam-style questions.',
        hours: { 1: ['16:30', '17:30', '18:30'], 2: ['16:30', '17:30', '18:30'], 5: ['15:30', '16:30'] }
      },
      {
        id: 'jonah', name: 'Jonah Reid', sample: true, photo: '', colour: 'navy', years: [0, 7],
        subjects: ['primary', 'maths', 'english'], modes: ['In person', 'Online'],
        line: 'Patient with first tries.',
        bio: 'Younger students learn best when a mistake feels ordinary. Sessions are short activities, lots of talking, and one small win to take home.',
        hours: { 1: ['15:30', '16:30'], 3: ['15:30', '16:30'], 4: ['15:30', '16:30'], 6: ['09:00', '10:00'] }
      },
      {
        id: 'mei', name: 'Mei Tanaka', sample: true, photo: '', colour: 'green', years: [7, 12],
        subjects: ['maths', 'chemistry', 'science'], modes: ['Online', 'In person'],
        line: 'Keeps asking until it makes sense.',
        bio: 'I ask a lot of questions, and I want you to ask more. If you can teach the idea back to me at the end of the hour, you own it.',
        hours: { 2: ['15:30', '16:30', '17:30'], 5: ['15:30', '16:30', '17:30'], 0: ['13:00', '14:00', '15:00'] }
      },
      {
        id: 'oscar', name: 'Oscar Bell', sample: true, photo: '', colour: 'deep', years: [5, 12],
        subjects: ['humanities', 'english', 'primary'], modes: ['Online'],
        line: 'Finds the story in the syllabus.',
        bio: 'Dates and definitions stick when they belong to a story. We read closely, argue politely and practise writing under time.',
        hours: { 3: ['16:30', '17:30', '18:30'], 4: ['16:30', '17:30'], 0: ['10:00', '11:00', '12:00'] }
      }
    ]
  };

  /* ---------- Shared helpers (no need to edit below here) ---------- */
  DATA.yearName = y => (y === 0 ? 'Prep' : 'Year ' + y);
  DATA.yearRange = r => (r[0] === 0 ? 'Prep to Year ' : 'Years ' + r[0] + ' to ') + r[1];
  DATA.subject = id => DATA.subjects.find(s => s.id === id);
  DATA.tutor = id => DATA.tutors.find(t => t.id === id);
  DATA.canTeach = (t, subjectId, year) => {
    const s = DATA.subject(subjectId);
    return !!s && t.subjects.includes(subjectId) && year >= Math.max(s.years[0], t.years[0]) && year <= Math.min(s.years[1], t.years[1]);
  };
  DATA.addDays = (iso, n) => {
    const d = new Date(iso + 'T00:00:00Z');
    d.setUTCDate(d.getUTCDate() + n);
    return d.toISOString().slice(0, 10);
  };
  DATA.today = () => new Intl.DateTimeFormat('en-CA', { timeZone: DATA.business.timezone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
  DATA.firstDay = () => DATA.addDays(DATA.today(), 1);
  DATA.lastDay = () => DATA.addDays(DATA.today(), DATA.business.bookAheadWeeks * 7);
  DATA.slotsFor = (t, iso) => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(iso) || iso < DATA.firstDay() || iso > DATA.lastDay() || DATA.business.closedDates.includes(iso)) return [];
    return t.hours[new Date(iso + 'T00:00:00Z').getUTCDay()] || [];
  };
  DATA.timeName = t => {
    const [h, m] = t.split(':').map(Number);
    return (h % 12 || 12) + ':' + String(m).padStart(2, '0') + (h < 12 ? ' am' : ' pm');
  };
  DATA.dateName = (iso, opts) => new Date(iso + 'T00:00:00Z').toLocaleDateString('en-AU', Object.assign({ timeZone: 'UTC', weekday: 'long', day: 'numeric', month: 'long' }, opts));

  if (typeof module !== 'undefined' && module.exports) module.exports = DATA;
  else root.BFS = DATA;
})(typeof window !== 'undefined' ? window : globalThis);
