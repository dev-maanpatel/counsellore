// Starting data, added once when the database is empty. After that, edit everything in the admin portal.
export const SETTINGS = {
  fee: 590,
  waNumber: '916354829011', waDisplay: '+91 63548 29011',
  supportEmail: 'support@counsellore.com', supportPhone: '+91 90164 77418',
  company: { name: 'Counsellore LLP', address: 'Vesu, Surat, Gujarat 395007', gstin: '24AAVFC8861G1ZY', hsn: '998311' },
  callMinutes: 30,
  bookingsOpen: true,
  announcement: ''
};

/* The current team. Nobody is bookable until they save their schedule. */
export const EXPERTS = [
  { _id: 'bhavana-agrawal', n: 'Bhavana Agrawal', r: 'lawyer', t: ['Family law', 'Intellectual property'] },
  { _id: 'aadarsh-pandey', n: 'Aadarsh Pandey', r: 'lawyer', t: ['Corporate law', 'Intellectual property', 'Real estate'] },
  { _id: 'shivangi-malhotra', n: 'Shivangi Malhotra', r: 'lawyer', t: ['Criminal law', 'Family law'] },
  { _id: 'ankit-tanwar', n: 'Ankit Tanwar', r: 'ca', t: ['Audit', 'Taxation', 'Finance'] },
  { _id: 'neeraj-singla', n: 'Neeraj Singla', r: 'ca', t: ['Finance', 'Investment', 'International tax'] },
  { _id: 'ashish-bhatt', n: 'Ashish Ishwardatt Bhatt', r: 'ca', t: ['Taxation', 'Audit', 'Finance'] },
  { _id: 'chearshy-agarwal', n: 'Chearshy Agarwal', r: 'ca', t: ['Taxation', 'Audit', 'Finance'] },
  { _id: 'karan-parmar', n: 'Karan Parmar', r: 'ca', t: ['Taxation', 'Audit', 'Finance'] },
  { _id: 'sanchika-agarwal', n: 'Sanchika Agarwal', r: 'ca', t: ['Taxation', 'Audit'] },
  { _id: 'anuj-mohata', n: 'Anuj Mohata', r: 'ca', t: ['Investment', 'International tax'] },
  { _id: 'amish-ramgarhia', n: 'Amish Ramgarhia', r: 'ca', t: ['Taxation', 'Audit'] },
  { _id: 'ishwar-jivani', n: 'Ishwar Jivani', r: 'ca', t: ['Taxation', 'Finance', 'Investment'] },
  { _id: 'yasha-bhansali', n: 'Yasha Bhansali', r: 'ca', t: ['Investment'] },
  { _id: 'tamanna-agarwal', n: 'Tamanna Agarwal', r: 'ca', t: ['Taxation', 'Audit', 'Finance'] },
  { _id: 'rahul-goyal', n: 'Rahul Goyal', r: 'ca', t: ['Taxation', 'Audit', 'Finance'] },
  { _id: 'shreya-agarwal', n: 'Shreya Mahavir Agarwal', r: 'cs', t: ['Corporate law', 'Compliance', 'Governance'] },
  { _id: 'seema-kapadia', n: 'Seema Kapadia', r: 'cs', t: ['Corporate law', 'Governance', 'Securities'] },
  { _id: 'priyanka-agrawal', n: 'Priyanka Vijay Agrawal', r: 'cs', t: ['Corporate law', 'Compliance', 'Governance'] },
  { _id: 'siddhi-dalal', n: 'Siddhi Dalal', r: 'cs', t: ['Corporate law', 'Governance'] }
].map(e => ({ ...e, subs: {}, bio: '', languages: '', years: '', photo: '', status: 'active', team: true }));
