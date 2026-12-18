// المعرّف، العربي، الإنجليزي، العضلة، الأداة، النوع (wr وزن وتكرار، bw وزن الجسم، time دقائق)، الراحة بالثواني
const R = `bench|بنش بار مستوي|Barbell Bench Press|صدر|بار|wr|150
incbench|بنش بار علوي|Incline Barbell Bench Press|صدر|بار|wr|150
dbbench|بنش دمبل مستوي|Dumbbell Bench Press|صدر|دمبل|wr|120
incdb|بنش دمبل علوي|Incline Dumbbell Press|صدر|دمبل|wr|120
chestpress|ضغط صدر جهاز|Machine Chest Press|صدر|جهاز|wr|90
pecdeck|فراشة جهاز|Pec Deck Fly|صدر|جهاز|wr|75
cablefly|تفتيح كيبل|Cable Fly|صدر|كيبل|wr|75
pushup|ضغط أرضي|Push-up|صدر|وزن الجسم|bw|75
dips|متوازي|Dips|صدر|وزن الجسم|bw|120
deadlift|رفعة ميتة|Deadlift|ظهر|بار|wr|180
pullup|عقلة|Pull-up|ظهر|وزن الجسم|bw|120
latpull|سحب أمامي|Lat Pulldown|ظهر|كيبل|wr|90
closepull|سحب أمامي قبضة ضيقة|Close-Grip Pulldown|ظهر|كيبل|wr|90
barrow|سحب بار منحني|Barbell Row|ظهر|بار|wr|120
dbrow|سحب دمبل بيد واحدة|One-Arm Dumbbell Row|ظهر|دمبل|wr|90
cablerow|سحب أرضي كيبل|Seated Cable Row|ظهر|كيبل|wr|90
tbar|سحب تي بار|T-Bar Row|ظهر|بار|wr|120
machrow|سحب جهاز|Machine Row|ظهر|جهاز|wr|90
straightpull|سحب بذراع ممدودة|Straight-Arm Pulldown|ظهر|كيبل|wr|75
backext|تمديد أسفل الظهر|Back Extension|ظهر|وزن الجسم|bw|75
shrug|هز أكتاف دمبل|Dumbbell Shrug|ظهر|دمبل|wr|75
ohp|ضغط كتف بار واقف|Overhead Press|كتف|بار|wr|150
dbohp|ضغط كتف دمبل|Dumbbell Shoulder Press|كتف|دمبل|wr|120
machohp|ضغط كتف جهاز|Machine Shoulder Press|كتف|جهاز|wr|90
lateral|رفرفة جانبية دمبل|Lateral Raise|كتف|دمبل|wr|60
cablelat|رفرفة جانبية كيبل|Cable Lateral Raise|كتف|كيبل|wr|60
frontraise|رفع أمامي|Front Raise|كتف|دمبل|wr|60
reardelt|رفرفة خلفية|Rear Delt Fly|كتف|دمبل|wr|60
revpec|فراشة عكسية جهاز|Reverse Pec Deck|كتف|جهاز|wr|60
facepull|سحب للوجه|Face Pull|كتف|كيبل|wr|60
bbcurl|بايسبس بار|Barbell Curl|بايسبس|بار|wr|75
ezcurl|بايسبس بار متعرج|EZ-Bar Curl|بايسبس|بار متعرج|wr|75
dbcurl|بايسبس دمبل|Dumbbell Curl|بايسبس|دمبل|wr|75
hammer|بايسبس مطرقة|Hammer Curl|بايسبس|دمبل|wr|75
inccurl|بايسبس دمبل علوي|Incline Dumbbell Curl|بايسبس|دمبل|wr|75
preacher|بايسبس ارتكاز|Preacher Curl|بايسبس|جهاز|wr|75
cablecurl|بايسبس كيبل|Cable Curl|بايسبس|كيبل|wr|60
pushdown|ترايسبس كيبل|Triceps Pushdown|ترايسبس|كيبل|wr|60
ropepush|ترايسبس حبل|Rope Pushdown|ترايسبس|كيبل|wr|60
ohext|ترايسبس فوق الرأس|Overhead Triceps Extension|ترايسبس|كيبل|wr|75
skull|ترايسبس بار مستلقي|Skull Crusher|ترايسبس|بار متعرج|wr|90
closebench|بنش قبضة ضيقة|Close-Grip Bench Press|ترايسبس|بار|wr|120
squat|سكوات بار|Barbell Back Squat|فخذ أمامي|بار|wr|180
frontsquat|سكوات أمامي|Front Squat|فخذ أمامي|بار|wr|180
hack|هاك سكوات|Hack Squat|فخذ أمامي|جهاز|wr|150
goblet|سكوات دمبل|Goblet Squat|فخذ أمامي|دمبل|wr|90
legpress|ضغط أرجل|Leg Press|فخذ أمامي|جهاز|wr|150
legext|تمديد أرجل|Leg Extension|فخذ أمامي|جهاز|wr|75
lunge|طعن دمبل|Dumbbell Lunge|فخذ أمامي|دمبل|wr|90
bulgarian|سكوات بلغاري|Bulgarian Split Squat|فخذ أمامي|دمبل|wr|120
rdl|رفعة رومانية|Romanian Deadlift|فخذ خلفي|بار|wr|120
legcurl|ثني أرجل مستلقي|Lying Leg Curl|فخذ خلفي|جهاز|wr|75
seatcurl|ثني أرجل جالس|Seated Leg Curl|فخذ خلفي|جهاز|wr|75
hipthrust|دفع الورك|Hip Thrust|مؤخرة|بار|wr|120
glutebridge|جسر المؤخرة|Glute Bridge|مؤخرة|وزن الجسم|bw|60
abduct|إبعاد الورك جهاز|Hip Abduction|مؤخرة|جهاز|wr|60
kickback|ركل خلفي كيبل|Cable Kickback|مؤخرة|كيبل|wr|60
calfstand|سمانة واقف|Standing Calf Raise|سمانة|جهاز|wr|60
calfseat|سمانة جالس|Seated Calf Raise|سمانة|جهاز|wr|60
crunch|كرنش|Crunch|بطن|وزن الجسم|bw|45
cablecrunch|كرنش كيبل|Cable Crunch|بطن|كيبل|wr|60
legraise|رفع أرجل معلق|Hanging Leg Raise|بطن|وزن الجسم|bw|60
plank|بلانك|Plank|بطن|وزن الجسم|time|60
treadmill|سير|Treadmill|كارديو|جهاز|time|0
walk|مشي|Walking|كارديو|بدون أداة|time|0
bike|دراجة|Stationary Bike|كارديو|جهاز|time|0
elliptical|جهاز بيضاوي|Elliptical|كارديو|جهاز|time|0
rower|تجديف|Rowing Machine|كارديو|جهاز|time|0
stairs|صعود درج|Stair Climber|كارديو|جهاز|time|0`;
export const EX = R.split('\n').map(l => { const [id, n, en, m, q, k, rest] = l.split('|'); return { id, n, en, m, q, k, rest: +rest }; });
export const MUSCLES = ['صدر', 'ظهر', 'كتف', 'بايسبس', 'ترايسبس', 'فخذ أمامي', 'فخذ خلفي', 'مؤخرة', 'سمانة', 'بطن', 'كارديو'];
const r = (name, s) => ({ name, ex: s.split(' ').map(x => { const [eid, n] = x.split(':'); return { eid, sets: +n, rest: EX.find(e => e.id === eid).rest }; }) });
export const PROGRAMS = [
  { name: 'جسم كامل', sub: 'جدولان يتناوبان، 3 أيام في الأسبوع', r: [r('جسم كامل أ', 'squat:3 bench:3 cablerow:3 lateral:3 bbcurl:2 plank:2'), r('جسم كامل ب', 'rdl:3 ohp:3 latpull:3 legpress:3 pushdown:2 calfstand:3')] },
  { name: 'علوي وسفلي', sub: '4 أيام في الأسبوع', r: [r('علوي', 'bench:4 barrow:4 dbohp:3 latpull:3 dbcurl:3 pushdown:3'), r('سفلي', 'squat:4 rdl:3 legpress:3 legcurl:3 calfstand:4 cablecrunch:3')] },
  { name: 'دفع وسحب وأرجل', sub: '3 أو 6 أيام في الأسبوع', r: [r('دفع', 'bench:4 incdb:3 dbohp:3 lateral:4 pushdown:3 ohext:3'), r('سحب', 'deadlift:3 latpull:3 cablerow:3 facepull:3 bbcurl:3 hammer:3'), r('أرجل', 'squat:4 rdl:3 legpress:3 legcurl:3 calfstand:4')] },
];
