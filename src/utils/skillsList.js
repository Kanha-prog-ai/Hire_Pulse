export const SKILLS = {
  'JavaScript': ['javascript', 'js', 'es6', 'es6+'],
  'TypeScript': ['typescript', 'ts'],
  'HTML': ['html', 'html5'],
  'CSS': ['css', 'css3'],
  'React': ['react', 'react.js', 'reactjs'],
  'Next.js': ['next.js', 'nextjs'],
  'Redux': ['redux', 'redux toolkit'],
  'Tailwind CSS': ['tailwind', 'tailwind css', 'tailwindcss'],
  'Bootstrap': ['bootstrap'],
  'Node.js': ['node', 'node.js', 'nodejs'],
  'Express.js': ['express', 'express.js', 'expressjs'],
  'REST API': ['rest api', 'rest apis', 'restful', 'restful api', 'restful apis'],
  'JWT': ['jwt', 'json web token', 'json web tokens'],
  'MongoDB': ['mongodb', 'mongo', 'mongoose'],
  'MySQL': ['mysql'],
  'PostgreSQL': ['postgresql', 'postgres'],
  'SQL': ['sql'],
  'Git': ['git'],
  'GitHub': ['github'],
  'Postman': ['postman'],
  'Docker': ['docker'],
  'AWS': ['aws', 'amazon web services'],
  'Vercel': ['vercel'],
  'Render': ['render.com'],
  'Python': ['python'],
  'Java': ['java'],
  'C++': ['c++'],
  'Django': ['django'],
  'Flask': ['flask'],
  'Spring Boot': ['spring boot', 'springboot'],
  'GraphQL': ['graphql'],
  'Redis': ['redis'],
  'Firebase': ['firebase'],
  'Jest': ['jest'],
  'Data Structures': ['data structures', 'dsa'],
  'OOP': ['oop', 'object-oriented programming', 'object oriented programming'],
  'Linux': ['linux'],
  'CI/CD': ['ci/cd', 'github actions'],
};

// alias (lowercase) -> canonical name
const aliasMap = new Map();
for (const [name, aliases] of Object.entries(SKILLS)) {
  aliasMap.set(name.toLowerCase(), name);
  aliases.forEach((a) => aliasMap.set(a.toLowerCase(), name));
}

export const canonicalSkill = (raw) =>
  aliasMap.get(String(raw).trim().toLowerCase()) || null;