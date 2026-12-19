const research = [
 ["urban trees","Seoul","satellite images","streets with mature trees were cooler","the study covered only summer"],
 ["marine noise","Bergen","underwater microphones","ship traffic raised background noise","the sensors were near the coast"],
 ["sleep and memory","Leeds","a word recall exercise","rested participants recalled more words","the sample included only adults"],
 ["soil carbon","Nairobi","soil core samples","organic farms stored more surface carbon","deeper soil was not measured"],
 ["electric buses","Oslo","battery logs","cold weather reduced driving range","only two bus routes were examined"],
 ["river insects","Kyoto","net sampling","cleaner streams supported more species","sampling occurred in spring"],
 ["library design","Helsinki","visitor interviews","quiet rooms were popular with students","weekend visitors were excluded"],
 ["solar panels","Madrid","roof inspections","shaded panels produced less power","the roofs were all residential"]
];
const events = [
 ["a photography workshop","Room 12","Tuesday","10:30","bring a camera"],
 ["a cycling tour","Central Park","Saturday","09:00","wear a helmet"],
 ["a cooking class","Market Hall","Friday","14:00","bring an apron"],
 ["a museum visit","City Museum","Wednesday","11:15","bring a student card"],
 ["a book club","West Library","Monday","16:00","read chapter three"],
 ["a music rehearsal","Studio B","Thursday","17:30","bring sheet music"],
 ["a science lecture","Hall 4","Sunday","13:00","register online"],
 ["a hiking trip","North Station","Saturday","07:45","bring water"],
 ["a language exchange","Cafe Lane","Tuesday","18:00","prepare an introduction"],
 ["a gardening session","Botanical Garden","Friday","08:30","bring gloves"]
];
const korean = [
 ["사진 수업","12번 교실","화요일","10시 30분","카메라를 가져오세요"],
 ["자전거 여행","중앙 공원","토요일","9시","헬멧을 쓰세요"],
 ["요리 수업","시장 회관","금요일","14시","앞치마를 가져오세요"],
 ["박물관 견학","시립 박물관","수요일","11시 15분","학생증을 가져오세요"],
 ["독서 모임","서쪽 도서관","월요일","16시","3장을 읽어 오세요"],
 ["음악 연습","B 연습실","목요일","17시 30분","악보를 가져오세요"],
 ["과학 강연","4번 강당","일요일","13시","온라인으로 신청하세요"],
 ["등산 모임","북쪽 역","토요일","7시 45분","물을 가져오세요"],
 ["언어 교환","레인 카페","화요일","18시","자기소개를 준비하세요"],
 ["정원 체험","식물원","금요일","8시 30분","장갑을 가져오세요"]
];
const engR = ["What did the researchers study?","Where was the study conducted?","What method did the researchers use?","Which finding was reported?","What limitation did the researchers mention?"];
const engL = ["What event is being arranged?","Where should participants go?","On which day is the event?","What time does it start?","What should participants do?"];
const kor = ["어떤 행사입니까?","어디에서 진행합니까?","무슨 요일에 합니까?","몇 시에 시작합니까?","참가자는 무엇을 해야 합니까?"];
function question(rows, row, col, prompt, id) {
 const correct = rows[row][col];
 const distractors = [...new Set(rows.filter((_, i) => i !== row).map(r => r[col]))].filter(v => v !== correct).slice(0, 3);
 const options = [...distractors];
 const index = (row + col * 2) % 4;
 options.splice(index, 0, correct);
 return { id, prompt, options, answer: index };
}
function makeSection(type, lang, count) {
 const rows = lang === "ielts" && type === "reading" ? research : lang === "ielts" ? events : korean;
 const prompts = lang === "ielts" ? (type === "reading" ? engR : engL) : kor;
 const groups = [];
 for (let i = 0; i < rows.length && groups.length * 5 < count; i++) {
  const row = rows[i];
  let passage;
  if (rows === research) passage = `A research team studying ${row[0]} conducted a project in ${row[1]}. The team used ${row[2]}. The report concluded that ${row[3]}. The authors noted that ${row[4]}. They recommended further investigation before applying the findings elsewhere.`;
  else if (rows === events) passage = `Hello, this is a reminder about ${row[0]}. Please go to ${row[1]} on ${row[2]}. The session starts at ${row[3]}. Remember to ${row[4]}. We look forward to seeing you.`;
  else passage = type === "listening" ? `안내 말씀드립니다. ${row[0]} 행사가 있습니다. 장소는 ${row[1]}입니다. ${row[2]}에 진행합니다. 시작 시간은 ${row[3]}입니다. ${row[4]}.` : `안내문 · ${row[0]} 참가자를 모집합니다. 장소는 ${row[1]}이며, 날짜는 ${row[2]}입니다. 시작 시간은 ${row[3]}입니다. 참가 안내를 확인하세요. ${row[4]}.`;
  const qs = prompts.map((p, col) => question(rows, i, col, p, type + "-" + i + "-" + col));
  groups.push({ passage, questions: qs });
 }
 return groups;
}
function sections(kind) {
 const make = (type, lang, count, minutes) => ({ type, minutes, groups: makeSection(type, lang, count).map(g => ({ ...g, questions: g.questions.slice(0, Math.max(0, count)) })) });
 if (kind === "ielts") return [
  make("listening", kind, 40, 30), make("reading", kind, 40, 60),
  { type: "writing", minutes: 60, tasks: ["Describe the main trends in the following practice data: library visits in 2021: 1200, 2022: 1500, 2023: 1800. Write at least 150 words.", "Some people believe public libraries should focus on digital services. To what extent do you agree or disagree? Write at least 250 words."] },
  { type: "speaking", minutes: 15, tasks: ["Part 1: Describe your daily routine and interests.", "Part 2: Describe a place where you enjoy studying. Prepare for one minute, then speak for up to two minutes.", "Part 3: How might public learning spaces change in the future?"] }
 ];
 const ii = kind === "topik2";
 const out = [make("listening", "topik", ii ? 50 : 30, ii ? 60 : 40)];
 if (ii) out.push({ type: "writing", minutes: 50, tasks: ["다음 문장을 완성하세요. 건강을 유지하려면 …", "학교 도서관 이용 시간을 늘려 달라는 글을 쓰세요.", "표를 보고 설명하세요. 이용자 수: 월요일 20명, 화요일 35명, 수요일 50명.", "환경 보호를 위해 개인이 할 수 있는 일을 주제로 글을 쓰세요."] });
 out.push(make("reading", "topik", ii ? 50 : 40, ii ? 70 : 60));
 return out;
}
function visible(section) {
 return { ...section, groups: section.groups?.map(g => ({ passage: section.type === "listening" ? undefined : g.passage,
   questions: g.questions.map(({ answer, ...q }) => q) })), audioScripts: section.type === "listening" ? section.groups.map(g => g.passage) : undefined };
}
function grade(section, answers) {
 const qs = (section.groups || []).flatMap(g => g.questions);
 return { correct: qs.filter(q => Number(answers[q.id]) === q.answer && answers[q.id] !== undefined && answers[q.id] !== "").length, total: qs.length };
}
module.exports = { sections, visible, grade };
