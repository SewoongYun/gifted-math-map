WORLD.add("08차 탐험대 본부", {
 "id": "hq",
 "act": "three",
 "no": "18회",
 "date": "7.07 (수)",
 "name": "탐험대 본부",
 "lesson": "통계 탐구 설계하기",
 "math": [
  "탐구 질문",
  "설문 설계",
  "표본 정하기"
 ],
 "riddle": "우리 모둠이 밝힐 수수께끼를 스스로 정한다.",
 "ask": "우리 모둠의 탐구 질문을 한 문장으로 적고, 다른 모둠 질문에는 고칠 점을 답해 봅시다.",
 "keeper": {
  "name": "탐험대장",
  "line": "이제 수수께끼를 받는 게 아니라 정할 차례다. 무엇이 '운'인지 '규칙'인지, 어떻게 가려낼 텐가?"
 },
 "books": [
  {
   "kind": "story",
   "state": "ready",
   "teacher": true,
   "title": "통계 탐구 설계하기",
   "text": "19~21차시 발표자료 17장입니다. ← → 로 넘깁니다.",
   "open": {
    "type": "page",
    "src": "자료/slides.html"
   }
  },
  {
   "kind": "lab",
   "state": "ready",
   "extra": true,
   "title": "탐구 설계 실험실",
   "text": "심사위원 되어 보기, 질문 만들기, 설문 클리닉, 몇 명에게 물을까.",
   "open": {
    "type": "page",
    "src": "자료/lab.html"
   }
  },
  {
   "kind": "lab",
   "state": "ready",
   "extra": true,
   "title": "통계포스터 대회 안내",
   "text": "2026년 제28회 요강으로 만들었습니다. 2027년 요강이 나오면 날짜와 규격을 다시 확인합니다.",
   "open": {
    "type": "page",
    "src": "자료/contest.html"
   }
  },
  {
   "kind": "lab",
   "state": "ready",
   "extra": true,
   "title": "대회 도우미",
   "text": "제출 점검표, 포스터 점검기, 글자 크기, 발표 타이머, AI 사용 기록.",
   "open": {
    "type": "page",
    "src": "자료/contest-tool.html"
   }
  },
  {
   "kind": "lab",
   "state": "ready",
   "extra": true,
   "title": "KOSIS 국가통계포털",
   "text": "나라에서 조사한 통계를 찾는 곳. 새 창으로 열립니다.",
   "open": {
    "type": "link",
    "url": "https://kosis.kr/"
   }
  },
  {
   "kind": "story",
   "state": "ready",
   "title": "본부의 게시판",
   "text": "그림 세 장짜리 짧은 이야기.",
   "open": {
    "type": "story",
    "tale": [
     "\"식빵은 늘 잼 바른 쪽으로 떨어져!\" 다들 그렇게 말하지. 정말일까?",
     "느낌으로는 알 수 없어. 무엇을, 몇 번, 어떻게 셀지 정해야 해.",
     "이제 수수께끼를 받는 게 아니라 네가 정하는 거야. 실험을 설계해 봐."
    ]
   }
  },
  {
   "kind": "lab",
   "state": "ready",
   "title": "식빵 실험 설계하기",
   "text": "세는 것 · 횟수 · 떨어뜨리는 방법을 정하고 실험합니다.",
   "open": {
    "type": "toy"
   }
  },
  {
   "kind": "lock",
   "state": "ready",
   "title": "식빵의 상대도수",
   "text": "답이 열쇠입니다.",
   "open": {
    "type": "lock",
    "q": "식빵을 200번 떨어뜨렸더니 잼 쪽이 아래로 124번 떨어졌어요. 잼 쪽이 아래로 떨어진 상대도수는? (소수로)",
    "answer": "0.62",
    "hint": "일어난 횟수 ÷ 전체 횟수예요.",
    "why": "124 ÷ 200 = 0.62. 절반(0.5)보다 꽤 크네요. 이만큼 되풀이했으니 근거가 됩니다."
   }
  },
  {
   "kind": "note",
   "state": "ready",
   "title": "탐구 계획서",
   "text": "예상부터 결론까지 네 칸을 적습니다.",
   "open": {
    "type": "note",
    "fields": [
     "질문 — 우리 모둠이 밝힐 수수께끼",
     "모을 자료 — 무엇을 셀까?",
     "방법 — 몇 번, 어떤 조건으로?",
     "역할 — 누가 무엇을 맡을까?"
    ]
   }
  }
 ],
 "folk": [
  {
   "at": [
    122,
    132
   ],
   "name": "늙은 탐험가",
   "line": "운이라고 부르는 것에도 규칙이 있단다. 많이, 아주 많이 되풀이해 보면 보이지."
  }
 ]
});
