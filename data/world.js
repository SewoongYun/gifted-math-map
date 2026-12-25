/* ═══════════════════════════════════════════════════════════════
   우연의 군도 — 영재교육원 체험 맵의 분류표
   여기에는 모든 차시에 공통인 것(제목·모둠·직업)만 있습니다.
   차시의 내용은 "차시/01차 …/수업.js" 처럼 차시마다 폴더 하나에 따로 들어 있습니다.

   · 차시 폴더 하나 = 섬 하나 = 수업 한 회. 수업.js 와 자료 폴더가 들어 있습니다.
   · 새 차시: 폴더를 만들고 아래 lessons 에 폴더 이름을 적습니다(적은 차례가 1차, 2차 …).
   · 책(books) 한 권 = 자료 하나. 건물 안 받침대에 한 권씩 놓입니다.
       kind  : story 이야기 / lab 실험 / lock 자물쇠 / note 수첩 / guide 길잡이(교사용)
       state : ready   자료가 들어 있음 → 펼친 책
               planned 구상·메모만 있음  → 덮인 책
               empty   아직 재료 없음    → 빈 받침
       open  : 책을 펼쳤을 때 여는 것 (state 가 ready 일 때)
               { type: "page",  src: "자료/파일.html" }   그 차시 폴더 안의 파일을 화면 안에 띄움
               { type: "video", src: "자료/파일.mp4" }
               { type: "link",  url: "https://…" }             새 창
               { type: "lock",  q, answer, hint, why }         답이 열쇠
               { type: "note",  fields: ["예상", "실험", …] }   적어 두는 수첩(각자 기기에만 저장)
               { type: "story", tale: ["첫 장", "둘째 장", …] }  지기가 들려주는 짧은 그림 이야기
               { type: "toy" }                                방 가운데의 만지는 체험물(js/toys.js)
       extra : true 면 안 해도 되는 덤, teacher : true 면 선생님 보기에서만 보임
       memo  : 수업 구상 메모(선생님 보기에서만 보임)
   · 차시마다 ask 에 나눔판에 걸 질문 한 줄을 적는다(없어도 된다)
   · 건물의 불은 "체험물 미션"과 "자물쇠"를 마치면 켜집니다. 이야기와 수첩은 자유롭게.
   · 자료를 넣는 법: 파일을 그 차시의 자료 폴더에 두고, 수업.js 에서 그 책의 state 를 "ready" 로 바꾸고 open 을 적습니다.
   ═══════════════════════════════════════════════════════════════ */
window.WORLD = {
  title: "우연의 군도",
  sub: "2027 포천 영재교육원 · 확률과 통계로 세상 읽기",
  intro: "하늘에 떠 있는 이 섬들에서는 다들 무슨 일이든 \"그냥 운이야\" 하고 말아요. 탐험대는 출렁다리를 건너 섬에서 섬으로, 운처럼 보이는 일 뒤에 숨은 규칙을 찾아 건물의 불을 하나씩 밝힙니다.",

  /* 모둠 이름: 처음 꾸미기 화면에서 고른다. 비우면([]) 묻지 않는다 */
  teams: ["1모둠", "2모둠", "3모둠", "4모둠", "5모둠", "6모둠"],

  /* 구글 시트 연동: url 이 비어 있으면 기록은 각자 기기에만 남는다.
     "나눔판 켜기.md" 대로 만든 웹 앱 주소(https://script.google.com/macros/s/…/exec)를 url 에 적으면 나눔판이 열린다.
     log 를 true 로 바꾸면 학생의 탐험 기록(방문·펼친 책·수첩)도 시트로 모은다("구글 시트 연동하기.md"). 나눔판만 쓸 때는 false 로 둔다 */
  sheet: { url: "https://script.google.com/macros/s/AKfycbxkc_fb_XfFNrH9YtmyNGWku0dSJwWjZZdxPESDWLVIrBihavhhQdbQ9wlMYrQa0GLM/exec", key: "", log: false },

  /* 나눔판(함께 쓰는 게시판): "auto" 면 위의 sheet.url 이 적혀 있을 때 학생에게 보인다. false 면 숨긴다.
     files 에 패들렛 주소를 적으면 "패들렛 열기" 단추가 생긴다. 비우면 없다 */
  board: { on: "auto", cats: ["궁금해요", "알아냈어요", "내 풀이", "제안해요"], max: 500, files: "" },

  /* 친구와 함께 걷기: db 에 Firebase 웹 앱 설정을 적으면 위쪽에 '친구' 단추가 생긴다. null 이면 없다.
     수업 암호를 아는 사람끼리만 보인다. 켜는 법은 "친구 함께 걷기 켜기.md" */
  pals: { on: true, db: { apiKey: "AIzaSyCiy-d3NZoaxosGkNF7OZ4sG04dHCDUA1o", databaseURL: "https://gifted-math-map-default-rtdb.asia-southeast1.firebasedatabase.app", projectId: "gifted-math-map", appId: "1:159756927140:web:f7f7ade4a613b30da02631" } },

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

  /* ── 막 = 구역 하나 ── 섬 무리 하나가 한 막이다. isle: 구역 이름, ses: 그 구역의 회차, base: 바탕이 되는 수학.
     빛깔과 바위는 js/tiles.js 의 ZC 에서 정한다. 섬이 없는 구역(sci)은 도감에 자리만 보인다 ── */
  acts: [
    { id: "pro",   isle: "나루 섬",      name: "서장 · 입단 시험",   ses: "선교육",    base: "도형과 구조", line: "군도로 들어가는 첫 구역. 여기서 탐험대원이 뽑힌다." },
    { id: "one",   isle: "불어나는 섬",  name: "1막 · 불어나는 것들", ses: "9~10회",    base: "거듭제곱과 폭발적 증가", line: "두 배, 또 두 배. 폭발하듯 늘어나는 수를 쫓는다." },
    { id: "two",   isle: "우연의 섬",    name: "2막 · 우연의 얼굴",   ses: "11 · 15~17회", base: "확률", line: "운처럼 보이는 것을 많이 되풀이해 규칙을 본다." },
    { id: "sci",   isle: "과학 탐구 섬", name: "막간 · 과학 탐구",    ses: "12~14회",   base: "과학", line: "2막 사이에 3주 동안 다녀오는 다른 수업의 구역. 이 지도에서는 다리만 놓여 있다.", away: true },
    { id: "three", isle: "탐구의 섬",    name: "3막 · 우리의 탐구",   ses: "18~20회",   base: "통계", line: "우리 모둠의 수수께끼를 정하고, 밝히고, 알린다." },
    { id: "extra", isle: "수정 섬",      name: "닫힌 곳 · 다음 탐험", ses: "2028 후보", base: "다면체", line: "아직 다리가 놓이지 않은 구역." }
  ],

  /* ── 차시 ── 여기에는 이름만. 내용은 차시 폴더 안의 수업.js 에 하나씩 들어 있다 ── */
  lessons: [
    "01차 버티는 다리 공방",
    "02차 무너지는 탑의 사원",
    "03차 열병의 마을",
    "04차 주사위 상인의 시장",
    "05차 콩밭과 둥근 연못",
    "06차 소문의 항구",
    "07차 기계 공방",
    "08차 탐험대 본부",
    "09차 기록 보관소",
    "10차 등대 광장",
    "다음 수정 동굴"
  ],
  places: [],

  /* 12~14회는 과학 수업: 지도에는 공사 중인 다리로만 보인다 */
  gap: { no: "12~14회", name: "공사 중인 다리", text: "우연의 섬 남쪽에서 과학 탐구 섬으로 가는 다리. 3주 뒤에 이어집니다." },

  /* ── 입구 섬의 주민 ── 다른 주민은 그 차시의 수업.js 에 있다 ── */
  folk: [
    { on: "home", at: [150, 122], name: "나루지기", line: "어서 와, 탐험대! 다리를 건너면 첫 집, 버티는 다리 공방이야. 초록 지붕이 보이지? 목수가 기다리고 있어." }
  ]
};

/* 차시 폴더의 수업.js 가 이것을 부른다. "자료/…" 는 그 폴더 안의 자료로 읽는다 */
WORLD.add = (dir, p) => {
  if (!p.sealed) { p.ch = WORLD.places.filter(q => !q.sealed).length + 1; p.tag = p.ch + "차"; } else p.tag = "다음";
  p.dir = "차시/" + dir + "/"; for (const b of p.books) if (b.open && b.open.src && b.open.src.startsWith("자료/")) b.open.src = p.dir + b.open.src;
  for (const f of p.folk || []) WORLD.folk.push({ on: p.id, ...f }); WORLD.places.push(p);
};
if (typeof document !== "undefined") for (const n of WORLD.lessons) document.write('<script src="차시/' + n + '/수업.js"><\/script>');
