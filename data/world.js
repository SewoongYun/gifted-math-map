/* ═══════════════════════════════════════════════════════════════
   우연의 군도 — 영재교육원 체험 맵의 분류표
   선생님이 고치는 파일은 이것 하나입니다.

   · 건물(places) 한 곳 = 수업 한 회.
   · 책(books) 한 권 = 자료 하나. 건물 안 받침대에 한 권씩 놓입니다.
       kind  : story 이야기 / lab 실험 / lock 자물쇠 / note 수첩 / guide 길잡이(교사용)
       state : ready   자료가 들어 있음 → 펼친 책
               planned 구상·메모만 있음  → 덮인 책
               empty   아직 재료 없음    → 빈 받침
       open  : 책을 펼쳤을 때 여는 것 (state 가 ready 일 때)
               { type: "page",  src: "자료/폴더/파일.html" }   화면 안에 띄움
               { type: "video", src: "자료/폴더/파일.mp4" }
               { type: "link",  url: "https://…" }             새 창
               { type: "lock",  q, answer, hint, why }         답이 열쇠
               { type: "note",  fields: ["예상", "실험", …] }   적어 두는 수첩(각자 기기에만 저장)
   · 자료를 넣는 법: 파일을 자료/ 폴더에 두고, 그 책의 state 를 "ready" 로 바꾸고 open 을 적습니다.
   ═══════════════════════════════════════════════════════════════ */
window.WORLD = {
  title: "우연의 군도",
  sub: "2027 포천 영재교육원 · 확률과 통계로 세상 읽기",
  intro: "이 섬들 사람들은 무슨 일이든 \"그냥 운이야\" 하고 말아요. 탐험대는 다리를 건너 섬에서 섬으로, 운처럼 보이는 일 뒤에 숨은 규칙을 찾아 건물의 불을 하나씩 밝힙니다.",

  /* 모둠 이름: 처음 꾸미기 화면에서 고른다. 비우면([]) 묻지 않는다 */
  teams: ["1모둠", "2모둠", "3모둠", "4모둠", "5모둠", "6모둠"],

  /* 구글 시트 연동: url 이 비어 있으면 기록은 각자 기기에만 남는다.
     "구글 시트 연동하기.md" 대로 만든 웹 앱 주소(https://script.google.com/macros/s/…/exec)를 url 에, 정한 암호를 key 에 적는다 */
  sheet: { url: "", key: "" },

  /* 열어 둘 건물. "all" 이면 모두 열림. 주마다 하나씩 열려면 ["truss", "temple"] 처럼 적거나 주소 끝에 ?open=truss,temple */
  open: "all",

  /* ── 직업 = 모둠에서 맡는 일 ── */
  jobs: [
    { id: "hero",    name: "용사",     role: "이끔이", line: "무엇을 밝힐지 정하고 끝까지 이끈다." },
    { id: "warrior", name: "전사",     role: "실험꾼", line: "던지고 옮기고 만든다. 손이 먼저 간다." },
    { id: "sword",   name: "검사",     role: "검산꾼", line: "계산을 한 번 더 베어 본다. 틀린 곳을 찾는다." },
    { id: "mage",    name: "마법사",   role: "규칙꾼", line: "표에서 규칙을 찾아 식으로 바꾼다." },
    { id: "archer",  name: "궁수",     role: "기록꾼", line: "결과를 빠짐없이 적는다. 빗나가지 않는다." },
    { id: "bard",    name: "음유시인", role: "발표꾼", line: "찾아낸 것을 이야기로 전한다." }
  ],

  /* ── 자료 갈래 = 책의 종류 ── */
  kinds: {
    story: { name: "이야기 책", what: "전설과 사건으로 수수께끼를 연다", ex: "도입 영상 · 발표자료 · 읽을거리" },
    lab:   { name: "실험 책",   what: "직접 만지고 던지고 옮겨 본다",   ex: "실험대 · 시뮬레이션 · 교구" },
    lock:  { name: "자물쇠 책", what: "구한 답이 열쇠가 된다",           ex: "문제 · 미션 · 방탈출" },
    note:  { name: "탐험 수첩", what: "예상 → 실험 → 계산 → 결론을 적는다", ex: "활동지 · 기록표" },
    guide: { name: "길잡이의 책", what: "선생님만 보는 운영 안내와 해설", ex: "교사용 안내 · 평가표 · 참고 메모", teacher: true }
  },

  /* ── 막 = 섬 하나 ── isle: 그 섬의 이름 ── */
  acts: [
    { id: "pro",  isle: "나루 섬",     name: "서장 · 입단 시험",    line: "군도로 들어가는 첫 섬. 여기서 탐험대원이 뽑힌다." },
    { id: "one",  isle: "불어나는 섬", name: "1막 · 불어나는 것들",  line: "두 배, 또 두 배. 폭발하듯 늘어나는 수를 쫓는다." },
    { id: "two",  isle: "우연의 섬",   name: "2막 · 우연의 얼굴",    line: "운처럼 보이는 것을 많이 되풀이해 규칙을 본다." },
    { id: "three", isle: "탐구의 섬",  name: "3막 · 우리의 탐구",   line: "우리 모둠의 수수께끼를 정하고, 밝히고, 알린다." },
    { id: "extra", isle: "수정 섬",    name: "닫힌 곳 · 다음 탐험", line: "아직 다리가 놓이지 않은 섬." }
  ],

  /* ── 건물 ── at: 지도 위 문 앞 자리 [x, y] ── */
  places: [
    {
      id: "truss", act: "pro", look: "truss", at: [345, 930],
      no: "선교육", date: "2026.12.2", name: "버티는 다리 공방",
      lesson: "버티는 구조의 비밀 — 삼각형으로 설계하는 4D프레임 챌린지",
      math: ["삼각형의 안정성", "압축과 인장", "효율 = 버틴 무게 ÷ 쓴 재료"],
      riddle: "똑같은 막대인데, 왜 삼각형은 버티고 사각형은 찌그러질까?",
      keeper: { name: "다리 목수", line: "섬에 들어오려면 다리부터 놓아야지. 삼각형을 어디에 넣을지 먼저 생각해 봐." },
      books: [
        { kind: "story", state: "ready", title: "버티는 구조의 비밀", text: "스파게티면 다리, 밀면 찌그러지는 사각형, 압축과 인장. 발표자료 20장입니다. ← → 로 넘깁니다.", open: { type: "page", src: "자료/00 다리 공방(선교육)/slides.html" } },
        { kind: "lab", state: "ready", title: "트러스 설계 실험실 (3D)", text: "점을 눌러 파이프를 뻗어 가며 다리나 탑을 짓고, 추를 걸어 봅니다.", open: { type: "page", src: "자료/00 다리 공방(선교육)/lab.html" } },
        { kind: "lab", state: "planned", title: "실험실 사용법 (1분 36초)", text: "3D 실험실을 처음 쓸 때 보는 영상입니다." },
        { kind: "lock", state: "ready", title: "찌그러지지 않는 틀", text: "공방 문에 걸린 자물쇠. 답이 열쇠입니다.", open: { type: "lock", q: "막대 6개로 만든 육각형 틀은 옆에서 밀면 찌그러집니다. 꼭짓점끼리 잇는 막대를 최소 몇 개 더 넣어야 단단해질까요?", answer: "3", hint: "사각형은 1개, 오각형은 2개였어요. 한 꼭짓점에서 대각선을 모두 그어 보세요.", why: "한 꼭짓점에서 대각선을 그으면 n각형은 삼각형 n − 2개로 나뉘고, 그때 넣은 막대는 n − 3개입니다. 육각형은 6 − 3 = 3개." } },
        { kind: "note", state: "ready", title: "설계 수첩", text: "활동지의 네 칸을 화면으로 옮겼습니다. 설계하고, 실험하고, 계산하고, 돌아봅니다.", open: { type: "note", fields: ["설계 — 삼각형을 어디에, 왜 넣었나요?", "실험 — 추를 몇 개까지 버텼나요? 어디가 먼저 휘었나요?", "계산 — 효율 = 버틴 무게 ÷ 쓴 파이프 수", "결론 — 다시 만든다면 무엇을 바꿀까요?"] } },
      ]
    },
    {
      id: "temple", act: "one", look: "temple", at: [215, 520],
      no: "9회", date: "4.28 (수)", name: "무너지는 탑의 사원",
      lesson: "하노이탑과 폭발적 증가",
      math: ["재귀 규칙", "거듭제곱", "2ⁿ − 1"],
      riddle: "원판 64장을 다 옮기면 세상이 끝난다는 전설. 정말 언제 끝날까?",
      keeper: { name: "사원지기", line: "원판은 한 번에 한 장, 작은 것 위에 큰 것은 못 올린다. 다 옮기면 세상이 끝난다더군. 그게 언제냐고?" },
      books: [
        { kind: "story", state: "planned", title: "사원의 전설", text: "다이아몬드 막대 세 개와 금 원판 64장. 영상으로 흥미를 끌어올리는 도입.", from: "옵시디언 › (1~3차시) 영재교육원 아이디어" },
        { kind: "lab", state: "empty", title: "원판 옮기기", text: "원판 3장, 4장, 5장을 직접 옮기며 가장 적은 횟수를 찾는다." },
        { kind: "lock", state: "planned", title: "몇 번 만에 옮길까", text: "n장을 옮기는 가장 적은 횟수 2ⁿ − 1. 64장이면 얼마나 걸릴까.", from: "지원서 수업계획서 1일" },
        { kind: "note", state: "planned", title: "사원 기록", text: "원판 수와 옮긴 횟수를 표로 적고 규칙을 말로 쓴다. 활동지를 만들 예정.", from: "옵시디언 › (1~3차시) 영재교육원 아이디어" }
      ]
    },
    {
      id: "clinic", act: "one", look: "clinic", at: [430, 320],
      no: "10회", date: "5.12 (수)", name: "열병의 마을",
      lesson: "메르스 역학조사",
      math: ["등비적 증가", "일차부등식", "2(1 − p) < 1"],
      riddle: "한 사람이 두 명에게 옮긴다면, 옮길 기회를 얼마나 막아야 감염자가 줄어들까?",
      keeper: { name: "방역 대장", line: "어제 한 집, 오늘 두 집, 내일은 네 집이다. 절반을 막으면 될까? 절반으로는 모자랄까?" },
      books: [
        { kind: "story", state: "planned", title: "송우시 방역대책본부", text: "2015년 메르스 보도를 살펴보고, 방역대책본부 요원이 되어 미션을 받는다.", from: "옵시디언 › (4~6차시) 영재교육원 아이디어" },
        { kind: "lock", state: "planned", title: "방탈출 — 확산을 막아라", text: "자물쇠 5개. 10명 → 20명 → 40명의 규칙을 찾고 3세대 새 감염자 10 × 2³ 을 구한다. 옮기는 대상이 겹치면 왜 규칙이 깨지는지도.", from: "옵시디언 › (4~6차시) 영재교육원 아이디어" },
        { kind: "lab", state: "planned", title: "차단 미션 — 화살표 20개", text: "화살표 20개 중 5개 · 10개 · 15개를 막아 다음 세대 인원을 견준다. 절반을 막으면 그대로, 절반보다 많이 막아야 줄어든다.", from: "옵시디언 › (4~6차시) 영재교육원 아이디어" },
        { kind: "lock", state: "planned", title: "심화 — 얼마나 막아야 하나", text: "막은 비율을 p라 하면 2(1 − p) < 1. 한 명이 3명에게 옮길 때는?", from: "옵시디언 › (4~6차시) 영재교육원 아이디어" },
        { kind: "note", state: "planned", title: "역학조사 기록", text: "모둠 역할(역학조사관 · 계산 · 기록 · 발표)을 나누고 단계마다 답과 까닭을 적는다.", from: "옵시디언 › (4~6차시) 영재교육원 아이디어" },
      ]
    },
    {
      id: "market", act: "two", look: "market", at: [840, 300],
      no: "11회", date: "5.19 (수)", name: "주사위 상인의 시장",
      lesson: "공정한 주사위 미션 — 이 차이는 우연일까?",
      math: ["수학적 확률과 통계적 확률", "우연의 폭", "조건부확률"],
      riddle: "상인의 주사위가 수상하다. 몇 번 던져 봐야 속임수라고 말할 수 있을까?",
      keeper: { name: "주사위 상인", line: "내 주사위가 수상하다고? 어디, 몇 번 던져 보고 하는 소리야?" },
      books: [
        { kind: "story", state: "planned", title: "수상한 상인", text: "\"수상한 로봇 찾기\"를 탐정 미션으로 꾸민다.", from: "옵시디언 › 확률 실험 묶음 수업 아이디어" },
        { kind: "lab", state: "planned", title: "수상한 로봇 찾기", text: "모둠마다 가위바위보 로봇의 규칙을 몰래 바꾸고, 다른 모둠이 100번 자료로 가려낸다. 로봇이 없으면 웹 시뮬레이터로.", from: "옵시디언 › 확률 실험 묶음 ⑥" },
        { kind: "lock", state: "planned", title: "잣대 밖인가", text: "공정해도 100번 중 가위가 24~43번쯤 나온다. 이 폭을 벗어나야 수상하다고 말할 수 있다.", from: "옵시디언 › 확률 실험 묶음 ⑥" },
        { kind: "note", state: "planned", title: "판정문", text: "판정과 근거를 쓰고, 로봇 두 대의 대결표 9칸으로 조건부확률을 본다.", from: "옵시디언 › 확률 실험 묶음 ⑥" },
      ]
    },
    {
      id: "barn", act: "two", look: "barn", at: [1050, 250],
      no: "15회", date: "6.16 (수)", name: "콩밭과 둥근 연못",
      lesson: "몬테카를로 방법 탐구하기",
      math: ["넓이의 비", "여사건", "많이 되풀이하면 보인다"],
      riddle: "콩을 뿌려서 연못의 넓이를 잴 수 있을까? 축제에 온 23명 가운데 생일이 같은 사람이 있을까?",
      keeper: { name: "콩밭 주인", line: "연못 넓이? 자로는 못 재지. 콩을 한 줌 뿌려 봐. 연못에 빠진 콩을 세면 돼." },
      books: [
        { kind: "story", state: "empty", title: "콩밭 주인의 내기", text: "연못 넓이를 재는 내기로 여는 도입." },
        { kind: "lab", state: "planned", title: "콩으로 원주율", text: "네모 안에 콩을 뿌려 원 안에 든 비율로 넓이와 원주율을 어림한다.", from: "지원서 수업계획서 3일" },
        { kind: "lock", state: "planned", title: "축제의 생일", text: "23명이 모이면 생일이 같은 두 사람이 있을 확률이 50.7%. 여사건으로 구한다.", from: "옵시디언 › 신도 주사위 놀이를 한다" },
        { kind: "note", state: "empty", title: "콩밭 기록", text: "뿌린 수, 연못에 든 수, 어림한 넓이." },
      ]
    },
    {
      id: "harbor", act: "two", look: "harbor", at: [1290, 385],
      no: "16회", date: "6.23 (수)", name: "소문의 항구",
      lesson: "표본의 힘과 함정",
      math: ["상대도수", "큰 수의 법칙", "같은 가능성이라는 전제"],
      riddle: "\"항구 사람 모두가 그렇대.\" 그건 몇 명에게 물어본 말일까?",
      keeper: { name: "항구 관리인", line: "소문은 세 사람만 말해도 '모두'가 되지. 몇 명한테 물어봐야 믿을 만할까?" },
      books: [
        { kind: "story", state: "empty", title: "항구의 소문", text: "몇 명에게 물었는지 모르는 소문으로 여는 도입." },
        { kind: "lab", state: "planned", title: "주사위 100번 쌓기", text: "한 사람 100번 → 모둠 → 반 전체로 합치며 한 눈의 상대도수를 꺾은선으로 그린다. 6분의 1에 빨간 줄.", from: "옵시디언 › 확률 실험 묶음 ⑦" },
        { kind: "lab", state: "planned", title: "갈톤 보드 A · B · C", text: "기본 판과 장애물을 넣은 판 두 가지. 구슬이 어디에 쌓이는지 예측하고 견준다.", from: "옵시디언 › 확률 실험 묶음 ⑧" },
        { kind: "lock", state: "planned", title: "길의 수는 왜 14일까", text: "장애물이 있으면 길의 수 합이 16이 아니라 14가 된다. 길을 세는 것과 확률은 언제 같고 언제 다를까.", from: "옵시디언 › 확률 실험 묶음 ⑧" },
        { kind: "note", state: "planned", title: "누적 기록표", text: "던진 횟수와 상대도수를 단계마다 적는 표.", from: "옵시디언 › 확률 실험 묶음 ⑦" },
      ]
    },
    {
      id: "works", act: "two", look: "works", at: [1150, 545],
      no: "17회", date: "6.30 (수)", name: "기계 공방",
      lesson: "확률로 보는 인공지능",
      math: ["상대도수"],
      riddle: "로봇은 고양이를 어떻게 알아볼까?",
      keeper: { name: "공방 기술자", line: "이 녀석은 고양이를 본 적이 없어. 사진을 천 장쯤 보여 주면 달라질까?" },
      books: [
        { kind: "story", state: "empty", title: "고양이를 모르는 로봇", text: "기계가 '알아본다'는 것이 무엇인지 묻는 도입." },
        { kind: "lab", state: "empty", title: "알아맞히는 기계", text: "아직 재료가 없습니다." },
        { kind: "lock", state: "empty", title: "기계의 확신", text: "아직 재료가 없습니다." },
        { kind: "note", state: "empty", title: "공방 기록", text: "아직 재료가 없습니다." },
      ]
    },
    {
      id: "hq", act: "three", look: "hq", at: [900, 905],
      no: "18회", date: "7.07 (수)", name: "탐험대 본부",
      lesson: "통계 탐구 설계하기",
      math: ["앞에서 배운 수학 다시 쓰기"],
      riddle: "우리 모둠이 밝힐 수수께끼를 스스로 정한다.",
      keeper: { name: "탐험대장", line: "이제 수수께끼를 받는 게 아니라 정할 차례다. 무엇이 '운'인지 '규칙'인지, 어떻게 가려낼 텐가?" },
      books: [
        { kind: "story", state: "empty", title: "본부의 게시판", text: "모둠이 고를 수수께끼의 보기들." },
        { kind: "lab", state: "empty", title: "탐구 설계대", text: "무엇을, 몇 번, 어떻게 셀지 정한다." },
        { kind: "lock", state: "empty", title: "계획 승인", text: "아직 재료가 없습니다." },
        { kind: "note", state: "empty", title: "탐구 계획서", text: "질문 · 모을 자료 · 방법 · 역할." }
      ]
    },
    {
      id: "archive", act: "three", look: "archive", at: [1110, 935],
      no: "19회", date: "7.14 (수)", name: "기록 보관소",
      lesson: "자료 분석과 근거 세우기",
      math: ["앞에서 배운 수학 다시 쓰기"],
      riddle: "모은 자료로 \"운이 아니다\"를 증명한다.",
      keeper: { name: "기록관", line: "\"그런 것 같다\"는 기록이 아니야. 몇 번 가운데 몇 번이었는지 가져와." },
      books: [
        { kind: "story", state: "empty", title: "낡은 기록", text: "근거 없는 기록과 근거 있는 기록을 견준다." },
        { kind: "lab", state: "empty", title: "분석대", text: "표와 그래프로 정리한다." },
        { kind: "lock", state: "empty", title: "근거의 문", text: "아직 재료가 없습니다." },
        { kind: "note", state: "empty", title: "분석 기록", text: "자료 · 계산 · 근거 · 남은 의문." }
      ]
    },
    {
      id: "light", act: "three", look: "light", at: [1330, 905],
      no: "20회", date: "7.21 (수)", name: "등대 광장",
      lesson: "통계 포스터 만들기 및 발표회",
      math: ["앞에서 배운 수학 다시 쓰기"],
      riddle: "모든 건물의 불이 켜지고, 발표회가 열린다.",
      keeper: { name: "등대지기", line: "섬의 불이 다 켜지면 등대도 켠다. 그날 광장에서 너희 이야기를 들려줘." },
      books: [
        { kind: "story", state: "empty", title: "발표회 초대장", text: "발표회 순서와 규칙." },
        { kind: "lab", state: "empty", title: "포스터 작업대", text: "아직 재료가 없습니다." },
        { kind: "lock", state: "empty", title: "서로 묻기", text: "다른 모둠의 발표에 질문을 남긴다." },
        { kind: "note", state: "empty", title: "돌아보기", text: "아홉 번의 탐험에서 남은 것." }
      ]
    },
    {
      id: "cave", act: "extra", look: "cave", at: [600, 752], sealed: true,
      no: "다음", date: "2028 후보", name: "수정 동굴",
      lesson: "다면체 — 정다면체는 왜 다섯 가지뿐일까",
      math: ["V − E + F = 2", "분수 부등식"],
      riddle: "정육각형으로는 왜 입체를 만들 수 없을까?",
      keeper: { name: "", line: "" },
      books: [
        { kind: "story", state: "planned", title: "코스모스라는 말", text: "피타고라스 학파와 다섯 입체, \"기하학에는 왕도가 없다\".", from: "옵시디언 › 다면체 수업 아이디어" },
        { kind: "lab", state: "planned", title: "빨대로 짓는 입체", text: "빨대 · 자석 블록으로 정다면체를 만들고, 정육각형으로는 왜 안 되는지 부딪혀 본다.", from: "옵시디언 › 다면체 수업 아이디어" },
        { kind: "lock", state: "planned", title: "다섯 가지뿐", text: "직접 센 V, E, F 에서 V − E + F = 2 를 찾고, 분수 부등식으로 다섯 가지뿐임을 보인다.", from: "옵시디언 › 다면체 수업 아이디어" },
      ]
    }
  ],

  /* 12~14회는 과학 수업: 지도에는 공사 중인 다리로만 보인다 */
  gap: { no: "12~14회", name: "공사 중인 다리", text: "우연의 섬 남쪽에서 과학 탐구 섬으로 가는 다리. 3주 뒤에 이어집니다." },

  /* ── 길에서 만나는 주민 ── */
  folk: [
    { at: [192, 938], hair: "bob", hairc: "navy", color: "#3f8f8f", cloth: "plain", name: "나루지기", line: "어서 와, 탐험대! 다리를 건너면 우연의 섬이야. 직업을 정했으면 출발하자." },
    { at: [410, 968], hair: "short", hairc: "brown", color: "#b9773f", cloth: "plain", name: "섬 주민", line: "비가 온 것도, 고기가 안 잡힌 것도… 그냥 운이지 뭐." },
    { at: [474, 398], hair: "bob", hairc: "gray", color: "#7a5a9c", cloth: "apron", name: "마을 할머니", line: "옆집이 앓더니 그 옆집, 또 그 옆집이야. 운이 나빴던 게지." },
    { at: [926, 348], hair: "short", hairc: "red", color: "#3f6fc4", cloth: "plain", name: "시장 손님", line: "저 상인 주사위는 6만 나오는 것 같아. 세 번 던졌는데 두 번이나 6이었다고!" },
    { at: [1026, 452], hair: "bob", hairc: "blond", color: "#5a9e4f", cloth: "apron", name: "연못지기", line: "이 연못이 얼마나 넓냐고? 둥글어서 자로는 못 재. 다들 '대충 이만큼'이라고만 해." },
    { at: [1346, 428], hair: "short", hairc: "black", color: "#4a7fb5", cloth: "plain", name: "뱃사람", line: "올해는 풍어래. 누가 그러냐고? 다들 그러던데." },
    { at: [788, 954], hair: "short", hairc: "white", color: "#8f3338", cloth: "plain", name: "늙은 탐험가", line: "운이라고 부르는 것에도 규칙이 있단다. 많이, 아주 많이 되풀이해 보면 보이지." },
    { at: [906, 490], hair: "short", hairc: "brown", color: "#c98a2b", cloth: "plain", name: "다리 일꾼", line: "과학 탐구 섬으로 가는 다리야. 3주 뒤에 이어질 거야. 그동안 다른 곳을 둘러봐." }
  ]
};
