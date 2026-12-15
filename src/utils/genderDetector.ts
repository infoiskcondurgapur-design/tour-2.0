/**
 * Detects likely gender ('Male' | 'Female') from an Indian / Bengali / ISKCON devotee name.
 * Returns null when the name is too short or genuinely ambiguous.
 */

const FEMALE_TITLES = new Set([
  'smt', 'srimati', 'shrimati', 'mrs', 'ms', 'miss', 'kumari', 'mataji', 'devi', 'dasi', 'dd',
]);

const MALE_TITLES = new Set([
  'hg', 'hh', 'shri', 'sri', 'mr', 'prabhu', 'das', 'adhikari', 'brahmachari', 'swami', 'goswami', 'maharaj', 'babu',
]);

const FEMALE_NAMES = new Set([
  'aparna', 'purnima', 'babita', 'mamata', 'sandhya', 'manika', 'swapna', 'barnali',
  'santana', 'lakshi', 'lakshmi', 'ankita', 'moumita', 'sutapa', 'arpita', 'ananya',
  'puja', 'pooja', 'priya', 'rina', 'rita', 'sita', 'gita', 'geeta', 'lata', 'mira',
  'meera', 'radha', 'tulsi', 'tulasi', 'kalpana', 'archana', 'vandana', 'bandana',
  'kalyani', 'shampa', 'champa', 'papia', 'piya', 'riya', 'diya', 'tiya', 'shreya',
  'sreya', 'susmita', 'sumita', 'sunita', 'anita', 'kabita', 'sabita', 'mamoni',
  'keya', 'jaya', 'maya', 'chaya', 'kakali', 'kaveri', 'madhuri', 'malati', 'nandini',
  'pampa', 'payel', 'pinki', 'pinky', 'poly', 'priti', 'preeti', 'rakhi', 'rekha',
  'roma', 'ruma', 'rupa', 'rupali', 'sadhana', 'sangita', 'sangeeta', 'sanjukta',
  'sarbani', 'sarmistha', 'sharmila', 'shilpa', 'shilpi', 'shipra', 'shrabani',
  'shukla', 'sikha', 'simi', 'smita', 'sneha', 'soma', 'sonali', 'srabani', 'subhra',
  'suchitra', 'sudeshna', 'sujata', 'sulagna', 'sulekha', 'sumana', 'suparna',
  'suprava', 'suravi', 'sushma', 'swati', 'tanushree', 'tanusree', 'tapasi', 'tripti',
  'tumpa', 'uma', 'urmila', 'usha', 'basanti', 'bharati', 'bina', 'chaitali',
  'chandana', 'chhanda', 'debjani', 'deblina', 'deepa', 'dipanwita', 'dipa', 'dipti',
  'dola', 'durga', 'gouri', 'gauri', 'hema', 'indira', 'indrani', 'ishita', 'jharna',
  'jhuma', 'juthika', 'kajal', 'kanika', 'karabi', 'kasturi', 'keka', 'kuntala',
  'laila', 'latika', 'lipika', 'madhabi', 'madhumita', 'mahua', 'maitreyi', 'malabika',
  'manasi', 'manisha', 'manju', 'manjushree', 'mithu', 'monalisa', 'monika', 'mou',
  'mousumi', 'mridula', 'munmun', 'namita', 'nandita', 'neelima', 'nilima', 'nipa',
  'nirupama', 'nivedita', 'padma', 'panchali', 'parbati', 'parimala', 'parna',
  'paromita', 'paulomi', 'piali', 'piyali', 'prabha', 'pragati', 'pramila', 'pranati',
  'pratima', 'priyanka', 'proma', 'punam', 'pushpa', 'putul', 'rabeya', 'rachana',
  'ragini', 'rajashree', 'rajlakshmi', 'ramola', 'ranjana', 'rasmita', 'ratna',
  'reena', 'reema', 'reshmi', 'rimpa', 'rituparna', 'roshni', 'ruby', 'ruchi',
  'ruchira', 'runa', 'runu', 'rupashi', 'sabitri', 'sagarika', 'sahana', 'sanchita',
  'sanjana', 'saraswati', 'sarita', 'sathi', 'saheli', 'sayani', 'seema', 'seuli',
  'shabnam', 'shailaja', 'shakuntala', 'shalini', 'shanta', 'shanti', 'sharmistha',
  'shefali', 'shikha', 'shila', 'shraboni', 'shravani', 'shubhra', 'shyamali',
  'sima', 'simran', 'smriti', 'snigdha', 'sohini', 'sona', 'sonia', 'soumi',
  'srabonti', 'sreemoyee', 'subhadra', 'subhasree', 'sucheta', 'sudha', 'suhasini',
  'sukanya', 'sukla', 'sulata', 'sumi', 'sumona', 'sunanda', 'sunetra', 'supriya',
  'suranjana', 'sushila', 'suvarna', 'swarnali', 'tania', 'tanima', 'tanuja', 'tanya',
  'tara', 'tarulata', 'tithi', 'trina', 'trisha', 'tuhina', 'tulika', 'upasana',
  'vaishali', 'varsha', 'vasudha', 'veena', 'vibha', 'vidya', 'vijaya', 'yamuna',
  'yashoda', 'ranita', 'sukriti', 'arpana', 'baisakhi', 'baishakhi', 'kakoli',
  'munmun', 'niva', 'nibha', 'probha', 'shova', 'sobha', 'bela', 'chabi', 'chhabi',
]);

const MALE_NAMES = new Set([
  'gouranga', 'gauranga', 'krishna', 'govinda', 'nanda', 'chaitanya', 'nitai',
  'nityananda', 'balaram', 'ram', 'shyam', 'hari', 'madhav', 'keshav', 'gopal',
  'damodar', 'narayan', 'vishnu', 'arjun', 'bhim', 'subrata', 'subhash', 'subhas',
  'sujit', 'sumit', 'amit', 'ankit', 'anirban', 'arnab', 'arup', 'ashis', 'ashish',
  'ashok', 'asit', 'avinash', 'bapi', 'bappa', 'bibek', 'bikash', 'bimal', 'binod',
  'biplab', 'biswajit', 'buddha', 'chandan', 'chandi', 'chiranjit', 'debasish',
  'debashis', 'debabrata', 'deepak', 'dipak', 'dipankar', 'dibyendu', 'dilip',
  'dinesh', 'dulal', 'gautam', 'goutam', 'gangadhar', 'girish', 'gobinda',
  'haradhan', 'haridas', 'harish', 'hemanta', 'indrajit', 'jagadish', 'jagannath',
  'jayanta', 'jiten', 'jitendra', 'kalipada', 'kamal', 'kanai', 'kartik', 'kaushik',
  'koushik', 'kishor', 'kishore', 'kunal', 'lakshman', 'lalit', 'madan',
  'madhusudan', 'mahesh', 'malay', 'manas', 'manik', 'manish', 'manoj', 'milan',
  'mithun', 'mohan', 'mrinal', 'mukesh', 'nabin', 'nagen', 'nagendra', 'nalini',
  'narottam', 'naresh', 'niladri', 'nimai', 'niranjan', 'nirmal', 'nitish',
  'pabitra', 'palash', 'pankaj', 'paresh', 'partha', 'pinaki', 'piyush', 'prabir',
  'pradip', 'pradyut', 'prafulla', 'prakash', 'pramod', 'pranab', 'prashanta',
  'pratap', 'prasenjit', 'pritam', 'prosenjit', 'pulak', 'rabindra', 'raghu',
  'rahul', 'raj', 'raja', 'rajat', 'rajesh', 'rajib', 'rajiv', 'rakesh', 'raman',
  'ramesh', 'ranajit', 'ranjan', 'ranjit', 'ratan', 'ravi', 'rishabh', 'robin',
  'rohit', 'rudra', 'rupesh', 'sachin', 'sadananda', 'sagar', 'saikat', 'sajal',
  'samir', 'samiran', 'sanat', 'sanatan', 'sandip', 'sanjay', 'sanjib', 'sanjit',
  'sankar', 'santanu', 'santosh', 'saroj', 'satish', 'satya', 'satyajit', 'saumya',
  'sayan', 'shambhu', 'shankar', 'shantanu', 'shekhar', 'shib', 'shibaji',
  'shishir', 'shuvam', 'shubham', 'shyamal', 'siddhartha', 'sisir', 'snehasis',
  'somnath', 'soumen', 'soumik', 'soumya', 'sourav', 'srikanta', 'srimanta',
  'subham', 'subhankar', 'subhasis', 'subhendu', 'subir', 'sudeb', 'sudhir',
  'sudip', 'sujoy', 'sukanta', 'sukumar', 'sumanta', 'sunit', 'sunil', 'supratim',
  'suraj', 'suresh', 'surya', 'susanta', 'sushanta', 'swapan', 'swarup', 'tamal',
  'tanmay', 'tapan', 'tapas', 'tarak', 'tarun', 'tathagata', 'tridib', 'tushar',
  'uday', 'ujjwal', 'umesh', 'utpal', 'uttam', 'vijay', 'vikas', 'vikram',
  'vinod', 'vivek', 'achintya', 'chand', 'sundar', 'bimal', 'nirapada', 'sukdeb',
]);

export function detectGenderFromName(fullName: string): 'Male' | 'Female' | null {
  const cleaned = (fullName || '')
    .toLowerCase()
    .replace(/[^a-z\s]/g, ' ')
    .trim();
  if (cleaned.length < 2) return null;

  const tokens = cleaned.split(/\s+/).filter(Boolean);
  if (tokens.length === 0) return null;

  // 1. Check explicit honorifics / ISKCON titles first (highest priority)
  for (const token of tokens) {
    if (FEMALE_TITLES.has(token)) return 'Female';
  }
  for (const token of tokens) {
    if (MALE_TITLES.has(token)) return 'Male';
  }

  // 2. Check known first/middle names
  for (const token of tokens) {
    if (FEMALE_NAMES.has(token)) return 'Female';
    if (MALE_NAMES.has(token)) return 'Male';
  }

  // 3. Suffix heuristics on first name (when >= 4 chars)
  const first = tokens[0];
  if (first.length >= 4) {
    if (/(?:devi|dasi|kumari|bala|rani|ita|ika|ini|shree|sree|lata|mati|wati|priya|rekha)$/.test(first)) {
      return 'Female';
    }
    if (/(?:kumar|nath|jeet|jit|esh|endra|ananda|swami)$/.test(first)) {
      return 'Male';
    }
  }

  return null;
}
