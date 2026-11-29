/** Text and images of the home page, copied from the WordPress home page (GEN-6.4). */

export const homeIntro = {
  eyebrow: 'What is Offload?',
  title: 'Offload is where female rugby players take control of their career',
  tagline: 'No agent. No politics. Just your game.',
  text: 'At Offload, we empower female rugby players by helping create meaningful connections between players, clubs, and unions. Our platform showcases player talent, skills, and ambition, while providing clubs and unions with an efficient tool for recruitment and eligibility tracking. We believe in the power of transparency, integrity, and relentless effort to support every player’s journey to achieving their goals — whether it’s playing for their dream club or representing their country. Offload is here to simplify communication and elevate rugby’s reach and inclusivity worldwide.',
  button: 'Build your free player profile',
  photo: { src: '/images/home/intro-background.png', alt: 'A player waving to the crowd after a match' },
  images: [
    { src: '/images/home/intro-1.jpg', alt: 'Players celebrating on the pitch' },
    { src: '/images/home/intro-2.jpg', alt: 'A team photo' },
  ],
} as const

export const sponsors = [
  { src: '/images/home/sponsor-2.png', alt: 'Sponsor' },
  { src: '/images/home/sponsor-3.png', alt: 'Sponsor' },
  { src: '/images/home/sponsor-4.png', alt: 'Sponsor' },
  { src: '/images/home/sponsor-1.jpg', alt: 'Sponsor: UBWB' },
] as const

export const whyChoose = [
  {
    title: 'Players',
    badge: 'For players',
    image: '/images/home/why-players.jpg',
    text: 'You know what you bring to the game. Now it’s time the world knows too. Build a profile with your highlights, experience, and stats — and put yourself in front of the clubs and unions that matter.',
    points: ['Build a digital rugby CV', 'Be discoverable by clubs worldwide', 'Built for women’s rugby'],
    button: 'Start Showcasing Yourself',
  },
  {
    title: 'Clubs, Unions',
    badge: 'For clubs and unions',
    image: '/images/directories/unions.png',
    text: 'Discover talent faster. Stay connected. Make smarter decisions. Offload gives you direct access to a verified pool of rugby players. Find the right fit — from local gems to global prospects.',
    points: [
      'Scout talent with filters',
      'Track player eligibility across countries',
      'Communicate directly through the platform',
    ],
    button: 'Start Recruiting Smarter',
  },
  {
    title: 'Universities, Colleges',
    badge: 'For universities and colleges',
    image: '/images/home/why-universities.png',
    text: 'Find your next rugby scholar — on and off the pitch. Offload connects you with student-athletes looking to study and compete at the highest level.',
    points: [
      'Recruit the right student-athletes',
      'Access players actively looking for scholarships',
      'Track eligibility and nationality for international students',
    ],
    button: 'Find Your Next Scholar-Athletes',
  },
] as const

export const testimonials = [
  {
    quote:
      '“Playing rugby in different countries and cultures doesn’t just help you grow as an athlete — it transforms you as a person, while enjoying the passion we all share. I know how hard it is to access these kinds of opportunities — especially in the women’s game — and that’s why I’m joining Offload, the only global platform for women’s rugby. Offload gives players and clubs the chance to connect and grow together. This is exactly what women’s rugby has been missing: visibility, opportunity, and a global network.”',
    name: 'Laura Delgado',
    role: 'Spain XVs Captain',
    image: '/images/home/testimonial-3.jpg',
  },
  {
    quote:
      '“I’ve always wantes to play abroad. I wasn’t sure where to start to contact clubs. Offload allowed me to get in touch with Leicester. I recommend it to all players and clubs. It’s easy to use and there is all the information needed on there.”',
    name: 'Eneka Labeyrie',
    role: 'Leicester’s Signing through Offload',
    image: '/images/home/testimonial-1.png',
  },
  {
    quote:
      '“Offload is a fantastic platform for players to further showcase themselves, and for clubs and coaches to have a different way of viewing players they might not have had the chance to before. Eneka was able to contact me through the website and we are excited to have her join tigers”',
    name: 'Fraser Goatcher',
    role: 'Leicester’s Women Head Coach',
    image: '/images/home/testimonial-2.png',
  },
] as const

export const benefits = [
  {
    id: 'player',
    label: 'As a Player',
    points: [
      'Create your profile - the stronger the profile, the more chance you have to connect with clubs/unions.',
      'Apply for offers - clubs can post offers which you can directly apply for if you meet the criteria.',
      'Search through the map if you want to travel somewhere and would like to play rugby abroad, if a club is available they will appear on that map.',
      'Use smart filters to search through the list of Clubs.',
      'Message a club directly',
    ],
  },
  {
    id: 'club',
    label: 'As a Club',
    points: [
      'Create your profile with information about you season layout (pre-season, season and off-season), information about your training times and days - this will allow players to tailor their working hours accordingly.',
      'Reach out to players if their profile is of interest.',
      'Use smart filters to find specific players profiles.',
      'Post and manage offers if you are looking for a specific profile. Example: Hooker, EQP, U20.',
    ],
  },
  {
    id: 'union',
    label: 'As a Union',
    points: [
      'Find players with smart filters who are eligible to play for you and get in touch.',
      'Post and manage offers if you are looking for anyone eligible to play. For example: Players Eligible for Canada - for an initial chat.',
    ],
  },
  {
    id: 'university',
    label: 'As a University',
    points: [
      'Create your profile with information about you season layout (pre-season, season and off-season), information about your training times and days - this will allow players to tailor their studying and timetables accordingly.',
      'Reach out to players if their profile is of interest - and help with their application processes.',
      'Get in touch with players to find out if they have the academic background to enter your University/college.',
      'Post and manage offers to find specific profiles',
    ],
  },
] as const
