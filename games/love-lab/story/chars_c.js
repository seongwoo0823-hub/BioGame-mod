// 박시우 · 최재현 루트
export default String.raw`
// ======================================================= 박시우
# siwoo_t1
@bg cafeteria_lounge
@bgm daily
@show siwoo happy center
siwoo[happy]: 오, {n} 후배님 등장! 마침 잘 왔어. 신상 젤리 시식단 모집 중이었거든.
siwoo[laugh]: 이건 포도맛, 이건 콜라맛, 이건… 음, 나도 모르는 맛. 도전?
> 모르는 맛, 도전합니다! -> .brave | siwoo+3
> 무난하게 포도맛이요. -> .safe | siwoo+2
# siwoo_t1.brave
@se pop
나: …어, 이거… 민트초코?
siwoo[laugh,note]: 하하하! 표정 봐! 합격! 넌 오늘부터 정식 시식단이야.
@goto .phone
# siwoo_t1.safe
siwoo[smile]: 안정 지향형이구나. 임상 체질이네. 우리 팀 와라.
@goto .phone
# siwoo_t1.phone
@se phone
선배의 휴대폰이 울렸다. 화면을 본 선배의 표정이 순간 굳었다.
siwoo[ser]: …네, 박시우입니다. 네. 수치가… 네. 바로 확인하겠습니다.
siwoo[smile]: 아, 미안. 임상 참여자분 검사 결과 때문에. 별일 아니야.
나: (방금 그 얼굴은, 별일 아닌 얼굴이 아니었다.)
> 선배, 괜찮아요? -> .ask | siwoo+3
> (젤리 봉지를 통째로 선배 손에 쥐여 준다) -> .jelly | siwoo+2
# siwoo_t1.ask
siwoo[sur]: ……
siwoo[smile]: …눈치 빠르네. 괜찮아. 고마워, 진짜로.
@goto .end
# siwoo_t1.jelly
siwoo[laugh]: 하하, 이거 내 젤리잖아! …근데 위로는 됐다.
@goto .end
# siwoo_t1.end
@hide all

# siwoo_s1
@bg cafeteria_lounge
@bgm fun
@show siwoo pout center
siwoo[pout,anger]: {n}… 너 혹시 냉장고에 있던 내 푸딩 봤어? 「시우 거」라고 써 둔 거.
> 저 아니에요! 수아가 아까 숟가락 들고 있던데요. -> .sua | siwoo+2
> …죄송해요. 너무 맛있어 보여서. -> .me | siwoo+3
# siwoo_s1.sua
siwoo[shock]: 수아?! 그 해맑은 얼굴로?!
@show sua flust right
sua[flust,sweat]: 하, 한 입만 먹었어요오…!
siwoo[laugh]: 하하하, 이 연구실에 믿을 사람이 없네!
@goto .end
# siwoo_s1.me
siwoo[sur]: …솔직하네? 그럼 벌로, 다음 주엔 네가 두 개 사 와. 하나는 같이 먹고.
@goto .end
# siwoo_s1.end
@hide all

# siwoo_s2
@bg lab_sunset
@bgm daily
@show siwoo n center
siwoo[think]: {n}, 임상시험 동의서 검토하는 거 좀 도와줄래? 어르신들이 읽기 쉽게 고쳐야 해서.
siwoo: 「무작위 배정」을 어떻게 쉽게 쓰지… 「제비뽑기」라고 하면 너무 가벼운가.
> 「동전 던지기처럼 공평하게 정해져요」는 어때요? -> . | siwoo+3 ethics+1
> 그림으로 그려 넣으면 어때요? -> . | siwoo+3
siwoo[happy,spark]: 오, 그거다! 역시 신입의 눈은 다르네. 네 이름 감사의 글에 넣는다.
@hide all

# siwoo_s3
@bg rooftop_night
@bgm night
@show siwoo n center c
옥상. 시우 선배가 난간에 기대 캔 음료를 마시고 있었다.
siwoo[smile]: 왔어? 여기 내 비밀 장소야. 아무한테도 말하지 마.
siwoo[think]: 나 사실 맨날 웃는 거, 좀 버릇이야. 웃고 있으면 다들 편하게 말 걸어 주니까.
> 안 웃어도 돼요. 저한테는. -> . | siwoo+4
> 저는 선배 웃는 거 좋아요. -> . | siwoo+3
siwoo[shy]: ……너 그런 말, 아무한테나 하지 마. 위험하니까.
@hide all

# siwoo_s4
@bg cafeteria_lounge
@bgm daily
@show siwoo happy center
siwoo[happy]: 짠! 오늘은 내가 직접 만든 쿠키야. 이름하여 「세포 쿠키」. 핵은 초코칩.
> 미토콘드리아는 어디 있어요? -> . | siwoo+3
> (하나 먹고) 맛있어요! 가게 차려도 되겠어요. -> . | siwoo+2
siwoo[laugh]: 하하, 그런 질문 해 주는 사람 너밖에 없어. 그래서 좋아.
siwoo[flust]: 아, 아니, 쿠키 평가해 줘서 좋다고.
@hide all

# siwoo_t2
@bg cafeteria_lounge
@bgm romance
@show siwoo happy center
siwoo[happy]: {n}! 오늘 일 끝나고 시간 있어? 학교 앞에 새로 생긴 디저트 카페, 혼자 가기 좀 그래서.
@hide all
@cg e09
창가 자리. 선배가 딸기 타르트를 반으로 갈라 내 접시에 놓아 주었다.
siwoo[smile]: 반 줄게. 원래 한 입도 안 뺏기는 사람인데, 너니까 특별히.
siwoo[think]: …있잖아, 나 꿈이 하나 있어. 시골 보건소에서도 쓸 수 있는, 싸고 빠른 진단 키트를 만드는 거.
siwoo: 임상 하면서 봤거든. 진단이 늦어서 치료 시기를 놓치는 분들. 큰 병원까지 세 시간씩 걸리니까.
siwoo[shy]: 언젠가 회사를 차리고 싶어. 그때… 너도 같이 해 줄래? 농담 아니고.
> 좋아요. 선배 꿈이라면 같이 할게요. -> .yes | siwoo+4 flag:startup
> 멋진 꿈이에요. 꼭 이루실 거예요. -> .cheer | siwoo+2
# siwoo_t2.yes
siwoo[sur]: ……진짜?
siwoo[love,hop]: 와, 어떡하지. 지금 회사 이름 정할까? 「시우랑{n}」? 아니다, 너무 유치하다.
siwoo[smile]: …고마워. 처음으로 이 꿈이 진짜가 될 것 같아.
@goto .end
# siwoo_t2.cheer
siwoo[smile]: 응. 그 말 들으니까 힘난다. 고마워.
@goto .end
# siwoo_t2.end
@cg off
@hide all

# siwoo_t3
@bg campus_night
@bgm sad
@fx leaves
늦은 가을밤. 캠퍼스 벤치에 시우 선배가 혼자 앉아, 식은 캔커피를 볼에 대고 있었다. 입은 웃는데, 눈은 웃고 있지 않았다.
@cg e15
siwoo[sad]: …{n}. 이런 모습 보여 주기 싫었는데.
siwoo: 임상 참여한 아이가 있어. 열 살. 오늘 상태가 나빠져서 시험에서 빠지게 됐어.
siwoo[cry,tear]: 내가 동의서 받을 때 그랬거든. 「이 약 먹으면 좋아질 거야」라고. …그 말, 하면 안 되는 거였어.
> (말없이 옆에 앉아 어깨를 내어 준다) -> .shoulder | siwoo+4
> 선배는 그 아이한테 희망을 준 거예요. 거짓말이 아니라. -> .hope | siwoo+3
> 다음엔 더 신중하게 말하면 돼요. -> .advice | siwoo+1
# siwoo_t3.shoulder
선배가 조심스럽게 머리를 기댔다. 낙엽이 소리 없이 떨어졌다.
siwoo[shy]: …따뜻하다. 오 분만. 오 분만 이러고 있을게.
@goto .end
# siwoo_t3.hope
siwoo[think]: ……희망.
siwoo[smile,tear]: 그 애가 그랬어. 「선생님이 매일 와서 좋았어요」. …그 말이 제일 아팠는데, 지금은 조금 다르게 들린다.
@goto .end
# siwoo_t3.advice
siwoo[sad]: …응. 맞는 말이야.
선배는 웃었지만, 그 웃음은 금방 꺼졌다.
@goto .end
# siwoo_t3.end
@cg off
@fx none
@hide all

# siwoo_t4
@bg lounge_xmas
@fx snow
@bgm romance
@show siwoo shy center c
크리스마스이브. 라운지에 작은 트리가 세워져 있었다. 선배가 쭈뼛거리며 상자 하나를 내밀었다.
siwoo[shy]: …메리 크리스마스. 열어 봐.
상자 안에는 작은 푸딩 하나와, 「시우 거」라는 글씨 위에 두 줄을 긋고 고쳐 쓴 스티커가 있었다. 「{n} 거」.
siwoo[flust,sweat]: 내 이름 붙은 걸 남한테 준 거 처음이야. …무슨 뜻인지 알지?
@hide all
@cg x05
siwoo[shy,heart]: 좋아해. 농담 아니고, 장난도 아니고. 웃으면서 말하면 네가 안 믿을까 봐, 오늘은 안 웃을래.
> [!lover] 저도 선배 좋아해요. 웃는 얼굴도, 안 웃는 얼굴도. -> .yes | siwoo+5 flag:loveSiwoo
> [!lover] …선배는 좋은 사람이에요. 그래서 거짓말 못 하겠어요. -> .no | siwoo-6
> [lover] 선배, 고마워요. 그런데 저 사귀는 사람이 있어요. -> .no | siwoo-4
# siwoo_t4.yes
siwoo[cry,tear]: ……아, 진짜. 안 웃으려고 했는데.
siwoo[laugh,heart]: 하하… 망했다. 너무 좋아서 웃음이 멈추질 않아.
@fx hearts
@goto .end
# siwoo_t4.no
siwoo[smile]: …응. 알아. 그래도 푸딩은 받아 줘. 그건 진짜 네 거니까.
@goto .end
# siwoo_t4.end
@cg off
@fx snow
@hide all

// ======================================================= 최재현
# jaehyun_t1
@bg lab_day
@bgm daily
@show jaehyun n center
교수 연구실. 책장 가득한 논문 사이로 오후 햇살이 비쳐 들었다.
jaehyun[calm]: {n} 씨, 앉으세요. 첫 연구 주제를 정해야죠. 하고 싶은 게 있습니까?
> 사람을 직접 살리는 연구를 하고 싶어요. -> .cure | jaehyun+2 ethics+1
> 아직 기초부터 제대로 배우고 싶어요. -> .basic | jaehyun+3 research+2
> 교수님이 하시는 연구가 궁금해요. -> .yours | jaehyun+2 secret+1
# jaehyun_t1.cure
jaehyun[smile]: 좋은 동기입니다. 다만, 급한 마음은 연구를 망칩니다. 천천히 가죠.
@goto .end
# jaehyun_t1.basic
jaehyun[nod]: …그 대답을 하는 신입은 드뭅니다. 기초가 단단한 사람이 결국 멀리 갑니다.
@goto .end
# jaehyun_t1.yours
jaehyun[ser]: ……제 연구요.
jaehyun[calm]: 언젠가, {n} 씨가 충분히 자라면 이야기하죠. 지금은 기초 실험 프로토콜부터.
@goto .end
# jaehyun_t1.end
jaehyun[calm]: 막히면 언제든 문을 두드리세요. 이 방 문은 학생에게 늘 열려 있습니다.
@hide all

# jaehyun_s1
@bg lab_day
@bgm daily
@show jaehyun ser center
jaehyun[ser]: {n} 씨. 지난주 데이터, 그래프가 너무 깔끔합니다. 원본을 보여 주겠습니까?
나: (식은땀이 났다. 하지만 숨길 건 없다.)
> 원본 여기 있어요. 실패한 것까지 전부요. -> . | jaehyun+3 ethics+1
> 몇 개는 이상치라서 뺐어요. 기준도 같이 보여 드릴게요. -> . | jaehyun+2 research+1
jaehyun[smile]: …좋습니다. 의심한 게 아니라, 확인한 겁니다. 그 습관을 잃지 마세요.
@hide all

# jaehyun_s2
@bg lab_night
@bgm night
@show jaehyun tired center
늦은 밤, 교수님 방 불이 아직 켜져 있었다. 교수님이 안경을 벗고 눈을 비비고 있었다.
jaehyun[tired]: 아직 남아 있었습니까. 너무 무리하지 마세요. …라고 말할 자격은 없군요, 저는.
> (편의점 비타민 음료를 건넨다) 교수님도 쉬셔야 해요. -> . | jaehyun+3
> 연구 질문 하나만 드려도 될까요? -> . | jaehyun+2 research+2
jaehyun[smile]: …고맙습니다. 학생에게 챙김을 받다니, 연구실 책임자로서 반성해야겠군요.
@hide all

# jaehyun_s3
@bg conference_hall
@bgm daily
@show jaehyun n center
세미나가 끝난 강당. 교수님이 텅 빈 객석을 바라보고 있었다.
jaehyun[think]: 처음 발표하던 날이 생각나는군요. 질문 하나에 대답을 못 해서, 3분 동안 서 있었습니다.
나: 교수님도요?
jaehyun[smile]: 저도 그랬습니다. 그러니 {n} 씨도 실패를 두려워하지 마세요.
> 그 3분, 어떻게 버티셨어요? -> . | jaehyun+3
> 위로가 돼요. 감사합니다. -> . | jaehyun+2 stress-3
jaehyun[calm]: 모르는 건 「모릅니다」라고 말하는 게 연구자의 용기입니다.
@hide all

# jaehyun_s4
@bg lab_sunset
@bgm daily
@show jaehyun n center
jaehyun[n]: {n} 씨의 실험 노트, 읽었습니다. 마지막 장에 적은 아이디어… 흥미롭더군요.
jaehyun: 다음 연구비 신청서에 그 아이디어를 넣고 싶습니다. 물론, {n} 씨 이름으로.
> 제 이름으로요? 영광이에요! -> . | jaehyun+3 research+3
> 아직 부족한데… 같이 다듬어 주실 수 있나요? -> . | jaehyun+3 research+2
jaehyun[smile]: 학생의 아이디어는 학생의 것입니다. 저는 길만 같이 걷죠.
@hide all

# jaehyun_t2
@bg lab_sunset
@bgm romance
늦은 여름 오후의 교수 연구실. 블라인드 사이로 햇살이 비쳐 드는 책상에서, 논문 원고를 함께 고쳤다.
@cg e10
jaehyun[calm]: 여기 문장은 결론을 너무 세게 썼습니다. 데이터가 말하는 만큼만 말해야 합니다.
나: 네…
jaehyun[smile]: 많이 늘었습니다. 처음 왔을 때와는 전혀 다른 사람 같군요.
책상 위 액자 하나가 눈에 들어왔다. 교수님과 닮은 어린 소년이 웃고 있었다.
> 동생분이세요? -> .bro | jaehyun+3 secret+1 flag:bro
> (묻지 않고 원고로 시선을 돌린다) -> .quiet | jaehyun+2
# jaehyun_t2.bro
jaehyun[sad]: ……네. 재윤이라고 합니다. 저보다 열 살 어린.
jaehyun: 3년 전부터 기억이 사라지는 병을 앓고 있습니다. 젊은 나이에 오는, 드문 경우라더군요.
jaehyun[think]: 지금은 저를 「친절한 의사 선생님」이라고 부릅니다. …그래도 웃는 얼굴은 그대로라, 다행이죠.
나: (그 담담한 목소리가, 더 아프게 들렸다.)
jaehyun[calm]: 이 얘기는 연구실에서 처음입니다. 이상하군요, {n} 씨 앞에서는.
@goto .end
# jaehyun_t2.quiet
jaehyun[calm]: ……배려해 주는군요. 고맙습니다.
jaehyun[smile]: 언젠가 소개할 날이 있겠죠. 오늘은 3장까지만 끝냅시다.
@goto .end
# jaehyun_t2.end
@cg off
@hide all

# jaehyun_t3
@bg lab_sunset
@bgm mystery
@show jaehyun ser center
jaehyun[ser]: {n} 씨. 문을 닫아 주겠습니까.
jaehyun: 학생에게 이런 부탁을 하는 게 옳은지 모르겠습니다만… 의견을 듣고 싶습니다. 연구자로서.
jaehyun[think]: 기억을 다루는 단백질에 관한 연구가 있습니다. 한 번 실패했습니다. 사람이 다칠 뻔했죠.
jaehyun: 다시 시작할 방법이 보입니다. 하지만 윤리위원회에 올리면 몇 년이 걸리고, 그동안… 기다려 줄 수 없는 사람이 있습니다.
jaehyun[sad]: {n} 씨라면, 어떻게 하겠습니까.
> 몇 년이 걸려도, 정식 절차로 가야 해요. 교수님이 가르쳐 주신 거예요. -> .right | jaehyun+4 ethics+2
> 기다릴 수 없는 사람이 있다면… 저라도 서두를 것 같아요. -> .rush | jaehyun+2 dark+1
> 혼자 짊어지지 마세요. 연구실 모두와 함께 고민해요. -> .share | jaehyun+3 ethics+1
# jaehyun_t3.right
jaehyun[sur]: ……
jaehyun[smile,tear]: 제가 했던 말을, 제게 돌려주는군요. …맞습니다. 그게 맞습니다.
@flag jaeRight
@goto .end
# jaehyun_t3.rush
jaehyun[think]: …그렇습니까.
교수님은 오래도록 창밖을 보았다. 무언가를 결심하는 얼굴이었다.
@goto .end
# jaehyun_t3.share
jaehyun[think]: 모두와… 함께.
jaehyun[calm]: 오랫동안 혼자라고 생각했습니다. 생각해 보겠습니다. 고맙습니다.
@flag jaeRight
@goto .end
# jaehyun_t3.end
@hide all

# jaehyun_t4
@bg lab_night
@fx rain
@bgm mystery
차가운 겨울비가 내리는 밤, 교수님에게서 메시지가 왔다. 「잠시 연구실로 와 줄 수 있습니까.」
@cg e16
불 꺼진 연구실, 빗물이 창을 타고 흘렀다. 교수님이 검은 서류철 하나를 내밀었다.
@if flag.jaeRight -> .waver
@goto .offer
# jaehyun_t4.waver
jaehyun[sad]: 정식 절차로 가겠다고 했습니다. {n} 씨 말이 맞으니까요. …그런데 오늘, 동생이 제 얼굴을 보고 울었습니다. 모르는 사람이 무섭다고.
jaehyun[ser]: 몇 년을 기다릴 자신이, 없어졌습니다.
# jaehyun_t4.offer
jaehyun[ser]: 내년부터 비공개 연구를 다시 시작하려 합니다. B3에서. 외부엔 알리지 않고.
jaehyun: {n} 씨가 함께해 주었으면 합니다. 다른 과제는 모두 정리하고, 연구실 사람들과도… 거리를 둬야 할 겁니다.
jaehyun[gentle]: 필요한 건 전부 제가 준비하겠습니다. 생활도, 장래도. {n} 씨는 연구만 하면 됩니다. 제 곁에서.
나: (따뜻한 말이었다. 그런데 어딘가, 문이 닫히는 소리처럼 들렸다.)
> 하겠습니다. 교수님 곁에서라면. -> .accept | flag:cage dark+2
> 아니요. 숨어서 하는 연구라면 함께할 수 없어요. 함께 밖으로 나가요. -> .refuse | jaehyun+5 ethics+2
# jaehyun_t4.accept
jaehyun[smile]: …고맙습니다. 후회하지 않게 하겠습니다.
교수님의 미소는 부드러웠다. 서류철 안에는 B3 출입 카드와, 새 열쇠 하나가 들어 있었다.
@cg off
@goto .end
# jaehyun_t4.refuse
jaehyun[sur]: ……
jaehyun[think]: …거절당할 줄 알았습니다. 아니, 거절해 주기를 바랐는지도 모르겠습니다.
jaehyun[calm]: 윤리위원회에 정식으로 올리겠습니다. 실패한 기록까지 전부. 몇 년이 걸리더라도.
@flag jaeRight
@if lover -> .mentor
jaehyun[gentle]: 그리고 {n} 씨. 지금 이 마음에 이름을 붙이는 건, 제 위치에서 해선 안 되는 일입니다.
> 그럼 제가 졸업하고 동료가 되는 날, 다시 말씀해 주세요. -> .wait | flag:loveJaehyun
> 저는 교수님을 좋은 스승으로 존경해요. -> .mentor
# jaehyun_t4.wait
jaehyun[smile]: …기다리겠습니다. {n} 씨가 제 학생이 아니라, 동료 연구자가 되는 날까지.
@cg off
@goto .end
# jaehyun_t4.mentor
jaehyun[smile]: 좋은 제자를 두었습니다. 제가 더 배웠군요.
@cg off
@goto .end
# jaehyun_t4.end
@fx snow
@hide all
`;
