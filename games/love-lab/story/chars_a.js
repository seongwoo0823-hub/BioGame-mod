// 한서연 · 강도윤 루트
export default String.raw`
// ======================================================= 한서연
# seoyeon_t1
@bg lab_day
@bgm daily
@show seoyeon worry center
분자생물 실험실. 서연이 전기영동 장치 앞에서 머리를 감싸 쥐고 있었다.
seoyeon[worry,sweat]: 으으… 밴드가 또 번졌어. 세 번째인데.
나: 서연 씨, 무슨 일 있어요?
seoyeon[shock]: 앗, {n} 씨! 아, 아니에요. 그냥… 겔이 좀 말을 안 들어서.
seoyeon[gloom]: 다들 한 번에 척척 하는데, 저만 이러는 것 같아요. 들어오자마자 민폐만 끼치고.
> 같이 원인 찾아봐요. 버퍼 농도부터 볼까요? -> .help | seoyeon+3 research+2
> 세 번이면 아직 적은 거예요. 도윤 씨는 열 번 실패했대요. -> .joke | seoyeon+2 stress-2
> 전원이 들어온 채로 장치에서 젤을 꺼내 본다 -> die_k03
> 오늘은 쉬고 내일 다시 해요. -> .rest | seoyeon+1
# seoyeon_t1.help
seoyeon[think]: 버퍼…? 아, 혹시 어제 만든 거 농도를 잘못—
seoyeon[shock,bang]: 아! 10배 희석을 안 했어요! 원액을 그대로 썼어!
seoyeon[laugh]: 아하하… 이렇게 간단한 거였다니. {n} 씨 천재예요?
나: 저도 지난주에 똑같이 했거든요.
seoyeon[love]: 에헤헤. 그럼 우리 둘 다 바보네요. …같이 바보라서 다행이다.
@goto .end
# seoyeon_t1.joke
seoyeon[sur]: 정말요? 그 도윤 씨가?
@show doyun cold right
doyun[cold]: …열한 번이야. 정확하게는.
seoyeon[laugh]: 푸핫! 들었어요?
@hide doyun
seoyeon[smile]: 고마워요. 좀 살 것 같아요.
@goto .end
# seoyeon_t1.rest
seoyeon[sad]: …그럴까요. 머리가 하얘서 뭘 해도 안 될 것 같아요.
seoyeon[smile]: 그래도 말 걸어 줘서 고마워요. 혼자였으면 울 뻔했어요.
@goto .end
# seoyeon_t1.end
seoyeon[smile]: 저기, {n} 씨. 앞으로 막히면… 또 물어봐도 돼요?
나: 언제든지요. …그리고 우리 동기인데, 이제 말 놓을까요?
seoyeon[sur]: 어, 그래도 돼요? …돼? 아, 어색해!
seoyeon[laugh]: 아하하! 잘 부탁해, {n아}.
@flag sy
@hide all

# seoyeon_s1
@bg cafeteria_lounge
@bgm daily
@show seoyeon smile center
seoyeon[happy]: {n아}! 점심 아직이지? 오늘 학식 메뉴 돈가스래!
seoyeon[think]: 나는 돈가스 먹을 때 소스를 꼭 따로 찍어 먹거든. 바삭함 보존의 법칙이야.
> 부어 먹는 게 진리지. -> .pour | seoyeon+1
> 나도 찍먹파야! -> .dip | seoyeon+3
# seoyeon_s1.pour
seoyeon[pout,anger]: 이단이다…! 이 연구실에 이단이 있어!
seoyeon[laugh]: …농담이야. 그래도 내 거엔 붓지 마?
@goto .end
# seoyeon_s1.dip
seoyeon[love,spark]: 역시! 너랑은 뭔가 통한다니까.
@goto .end
# seoyeon_s1.end
@hide all

# seoyeon_s2
@bg lab_night
@bgm sad
@show seoyeon sad center
늦은 밤, 실험실 구석에서 훌쩍이는 소리가 들렸다.
seoyeon[cry,tear]: …아, {n}. 못 본 척해 줘. 금방 그칠게.
seoyeon[sad]: 두 달 키운 세포가 오염됐어요. 곰팡이가… 다 버려야 한대.
> (말없이 옆에 앉아 손수건을 건넨다) -> .sit | seoyeon+3
> 두 달 동안 배운 건 안 버려져. 다음엔 더 빨리 키울 수 있어. -> .word | seoyeon+2 research+1
# seoyeon_s2.sit
한참 동안, 둘 다 아무 말도 하지 않았다. 배양기의 낮은 소음만 들렸다.
seoyeon[shy]: …이상하다. 아무 말도 안 했는데, 위로받은 것 같아.
@goto .end
# seoyeon_s2.word
seoyeon[think]: …그러네. 이번엔 배지 갈 때 손이 덜 떨렸어.
seoyeon[smile]: 고마워. 내일 처음부터 다시 할래.
@goto .end
# seoyeon_s2.end
@hide all
@+ stress-2

# seoyeon_s3
@bg lab_day
@bgm daily
@show seoyeon n center
seoyeon[smile]: 이거 네 거. 바닐라 라떼. …맞지? 지난번에 마시는 거 봤어.
나: 기억하고 있었어?
seoyeon[flust,sweat]: 아, 아니, 그냥 우연히! 관찰력이 좋은 거야. 연구자니까!
> 고마워. 다음엔 내가 살게. -> .end | seoyeon+3
> 너는 뭐 좋아해? 나도 기억해 둘게. -> .ask | seoyeon+3
# seoyeon_s3.ask
seoyeon[shy]: 나는… 딸기 우유. 어린애 같지?
나: 귀여운데.
seoyeon[shy,heart]: …그런 말 갑자기 하지 마.
# seoyeon_s3.end
@hide all

# seoyeon_s4
@bg lab_sunset
@bgm romance
@show seoyeon n center
seoyeon[think]: 너는 왜 생명과학 하게 됐어?
나: 음… 살아 있는 게 어떻게 움직이는지 궁금해서. 너는?
seoyeon[smile]: 나는 할머니 때문이야. 시골에서 약초를 키우셨는데, 풀 하나하나에 이유가 있다고 하셨거든.
seoyeon: 그게 분자 단위로 보이는 순간이 너무 좋아. 「아, 할머니 말이 맞았구나」 하고.
> 할머니께 언젠가 연구 결과 보여 드리면 좋겠다. -> . | seoyeon+3
> 멋진 이유다. 나보다 훨씬. -> . | seoyeon+2
seoyeon[shy]: …이런 얘기, 연구실에서 처음 해 봐.
@hide all

# seoyeon_t2
@bg lab_day
@bgm romance
@show seoyeon happy center
seoyeon[happy]: {n아}! 빨리 와 봐, 빨리! 성공했어!
@hide all
@cg e01
공초점 현미경 앞. 서연이 자리를 비켜 주며 접안렌즈를 가리켰다.
seoyeon[love]: 봐. 내가 만든 형광 단백질이야. 세포 안에서 별처럼 빛나지?
렌즈 너머, 초록과 분홍의 빛이 은하처럼 번지고 있었다.
나: …예쁘다.
seoyeon[shy]: 그치? 처음 보여 주는 거야. 교수님보다도 먼저.
나: 왜 나한테 먼저?
seoyeon[flust,sweat]: 그, 그건… 실패할 때마다 옆에 있어 줬으니까. 성공도 제일 먼저 같이 보고 싶었어.
가까웠다. 어깨가 닿을 만큼.
> "네가 만든 거라 더 예뻐 보여." -> .sweet | seoyeon+4
> "이거 논문 1저자 확정이네. 축하해!" -> .proud | seoyeon+2 research+2
# seoyeon_t2.sweet
seoyeon[shy,heart]: ……
seoyeon[flust]: 바, 방금 그거 무슨 뜻이야? 아니, 대답하지 마! 심장이 터질 것 같으니까!
@goto .end
# seoyeon_t2.proud
seoyeon[happy,spark]: 에헤헤, 그치? 우리 같이 원인 찾던 날이 있었으니까 가능했어.
@goto .end
# seoyeon_t2.end
@cg off
@show seoyeon shy center
seoyeon[shy]: 저기… 우리만의 규칙 하나 만들자. 좋은 일이 있던 날엔, 실험 노트 마지막 줄에 작은 별 하나 그리기.
나: 좋아. 오늘은 하나 그려야겠네.
seoyeon[love]: …에헤헤. 나는 두 개 그릴래.
@hide all

# seoyeon_t3
@bg lab_sunset
@bgm sad
@show seoyeon sad center
서연이 노을 지는 창가에 서서, 휴대폰 화면을 한참 내려다보고 있었다.
seoyeon[worry]: {n아}. 나… 보스턴 연구소에서 연락이 왔어. 내년 봄부터 2년 동안 교환 연구원으로 오래.
seoyeon[sad]: 꿈에 그리던 곳이야. 그런데… 이상하게 바로 「갈게요」가 안 나와.
seoyeon[shy]: 여기 사람들이랑… 너랑, 헤어지는 게 생각보다 무서워서.
> 가. 네 꿈이잖아. 기다릴게. -> .go | seoyeon+4 flag:seoyeonWait
> …안 가면 안 돼? 나는 네가 여기 있었으면 좋겠어. -> .stay | seoyeon+3 flag:seoyeonStay
> 서연이가 어떤 선택을 해도 응원할게. -> .neutral | seoyeon+1
# seoyeon_t3.go
seoyeon[cry,tear]: …기다린다니. 그런 말, 반칙이야.
seoyeon[smile]: 고마워. 네가 그렇게 말해 주니까, 갈 용기가 나.
@goto .end
# seoyeon_t3.stay
seoyeon[sur]: ……
seoyeon[shy]: …솔직히, 그 말 듣고 싶었어. 바보 같지?
seoyeon[think]: 아직 결정은 못 했어. 조금만 더 생각해 볼게. 네 마음, 잊지 않을게.
@goto .end
# seoyeon_t3.neutral
seoyeon[sad]: …응. 고마워. 결국 내가 정해야 하는 거니까.
나: (서연의 목소리가 조금 쓸쓸하게 들렸다.)
@goto .end
# seoyeon_t3.end
@hide all

# seoyeon_t4
@bg rooftop_night
@fx snow
@bgm romance
@show seoyeon shy center c
연구동 옥상. 서연이 먼저 와서 눈 내리는 하늘을 보고 있었다.
seoyeon[shy]: 와 줬네. …오늘은 실험 얘기 말고, 다른 얘기 하고 싶어서 불렀어.
seoyeon[think]: 처음 만난 날 기억나? 꽃잎 떼어 줬을 때. 그때부터 이상했어. 너만 보면 피펫 눈금이 안 보여.
@hide all
@cg x01
seoyeon[shy,heart]: 좋아해, {n아}. 동기로서가 아니라… 그냥, 너를.
> [!lover] 나도 좋아해. 처음 꽃잎 떼어 줬을 때부터. -> .yes | seoyeon+5 flag:loveSeoyeon
> [!lover] 나도 좋아해. …그런데 우리 사이, 연구실엔 당분간 비밀로 할까? -> .secret | seoyeon+4 flag:secretLove flag:loveSeoyeon
> [!lover] 미안. 소중한 동기로 남고 싶어. -> .no | seoyeon-8 flag:noSeoyeon
> [lover] 미안해. 나, 이미 마음을 준 사람이 있어. -> .no | seoyeon-6 flag:noSeoyeon
# seoyeon_t4.yes
seoyeon[cry,tear]: …정말? 꿈 아니지? 꼬집어 봐도 돼?
seoyeon[love,hop]: 에헤헤… 에헤헤헤. 어떡해, 입꼬리가 안 내려가.
@fx hearts
seoyeon[shy]: 송년의 밤에… 자정엔 꼭 내 옆에 있어 줘.
@goto .end
# seoyeon_t4.secret
seoyeon[sur]: 비밀… 연애?
seoyeon[laugh]: 푸흡, 뭔가 첩보 영화 같다. 좋아. 도윤이한테 들키면 끝이야.
seoyeon[shy]: 그럼 실험 노트의 별, 뜻을 하나 더 정하자. 별 하나에 「보고 싶어」 한 번.
@fx hearts
@goto .end
# seoyeon_t4.no
seoyeon[sad]: ……그렇구나.
seoyeon[smile,tear]: 응. 괜찮아. 말할 수 있어서 다행이야. 이제 마음 편하게 보스턴 갈 수 있겠다.
@goto .end
# seoyeon_t4.end
@cg off
@fx snow
@hide all

// ======================================================= 강도윤
# doyun_t1
@bg lab_night
@bgm night
@show doyun n center
밤 10시. 다들 퇴근한 연구실에, 배양실 불만 켜져 있었다.
doyun[cold]: …뭐야. 아직 안 갔어?
나: <<flag.dy?너야말로. 매일 이 시간까지 있어?||도윤 씨야말로. 매일 이 시간까지 있어요?>>
doyun: 대장균 생장 곡선. 30분마다 흡광도를 재야 해. 밤새.
doyun[think]: 원래 이 실험은 두 사람이 교대로 하는 거야. 근데 같이 할 사람이 없어서.
> 그럼 오늘은 내가 교대해 줄게. -> .help | doyun+3 research+2 stress+3
> (편의점에서 사 온 삼각김밥을 건넨다) 저녁은 먹었어? -> .food | doyun+3
> 무리하지 마. 나는 먼저 갈게. -> .leave | doyun+1
# doyun_t1.help
doyun[sur]: …진짜? 밤새야 하는데.
나: 동기니까.
doyun[shy,dots]: ……고마워. 그럼 2시까지만 부탁할게. 그 다음은 내가.
새벽 2시. 교대하고 돌아서는데, 도윤이 작게 말했다.
doyun: …다음에도, 부탁해도 돼?
@goto .end
# doyun_t1.food
doyun[sur]: …참치마요.
doyun[shy]: 어떻게 알았어. 제일 좋아하는 거.
나: 그냥 찍었어.
doyun: …운이 좋네. (작게) 잘 먹을게.
@goto .end
# doyun_t1.leave
doyun[cold]: 응. 조심해서 가.
문을 닫으며 돌아보니, 그는 혼자 흡광도계 앞에서 꾸벅꾸벅 졸고 있었다.
@goto .end
# doyun_t1.end
@if flag.dy -> .fin
doyun: …그리고 말 놔. 동기잖아. 존댓말은 비효율적이야.
@flag dy
# doyun_t1.fin
@hide all

# doyun_s1
@bg cleanroom_cell_culture
@bgm daily
@show doyun ser center
doyun[ser]: 거기 서. 무균 작업대에 팔 그렇게 넣으면 기류 깨져.
doyun: 팔꿈치는 안쪽, 움직임은 천천히. 불꽃 근처에서 뚜껑 열고.
> (메모하며) 알려 줘서 고마워. -> .thanks | doyun+2 research+2
> 좀 부드럽게 말해 줘도 되잖아. -> .soft | doyun+2
# doyun_s1.thanks
doyun[sur]: …메모까지 해? 그런 사람 처음 봐.
doyun[shy]: 다음에 실수하면 또 말해 줄게. 화내는 거 아니야.
@goto .end
# doyun_s1.soft
doyun[think]: ……
doyun[shy]: 팔꿈치. 안쪽으로. …부탁해.
나: (방금 엄청 노력한 거다.)
@goto .end
# doyun_s1.end
@hide all

# doyun_s2
@bg lab_day
@bgm daily
@show doyun tired center
도윤의 얼굴이 이상하게 붉었다. 기침을 참는 소리가 났다.
doyun[tired,sweat]: …괜찮아. 감기야. 배양 끝나면 갈게.
> 지금 당장 집에 가. 배양은 내가 볼게. -> .home | doyun+3 stress+3
> (이마에 손을 대 본다) 열이 펄펄 끓잖아! -> .forehead | doyun+4
# doyun_s2.home
doyun[sur]: …네가?
나: 생장 곡선, 30분마다 흡광도. 네가 알려 줬잖아.
doyun[shy]: ……응. 고마워. 진짜로.
@goto .end
# doyun_s2.forehead
doyun[flust,shake]: 야, 갑자기 뭐…!
doyun[shy,dots]: ……차가워서, 기분 좋네. 네 손.
나: 그러니까 집에 가.
doyun: …알았어. 대신 내일 결과 꼭 보내 줘.
@goto .end
# doyun_s2.end
@hide all

# doyun_s3
@bg campus
@bgm spring
@show doyun n center c
연구동 뒤편. 도윤이 쪼그려 앉아 무언가를 내려다보고 있었다.
doyun: …쉿. 고양이야. 매일 이 시간에 와.
도윤의 손바닥에 놓인 사료를, 얼룩 고양이가 조심스럽게 먹고 있었다.
나: 이름 있어?
doyun[shy]: …「플라스미드」.
> 푸핫, 이름까지 연구실 감성이네. -> . | doyun+2 flag:cat
> (주머니에서 간식을 꺼내 같이 준다) 잘 어울리는 이름이다. -> . | doyun+3 flag:cat
@if season==2 -> .fall
@goto .talk
# doyun_s3.fall
@hide all
@cg x06
낙엽이 쌓인 길 위에서, 고양이가 도윤의 발치에 자리를 잡고 앉았다.
# doyun_s3.talk
doyun[smile]: …다른 사람한텐 비밀이야. 이미지 관리 중이거든.
@cg off
@hide all

# doyun_s4
@bg lab_day
@bgm tension
@show doyun cold right
@show seoyeon pout left
도윤과 서연이 데이터를 두고 언성을 높이고 있었다.
doyun[cold]: 이 이상치는 빼야 해. 통계적으로 의미 없어.
seoyeon[angry]: 빼면 결론이 달라지잖아! 그건 데이터 조작이야.
두 사람이 동시에 나를 봤다.
> 이상치 기준을 실험 전에 정했는지부터 확인하자. -> .mid | doyun+2 seoyeon+2 research+2
> 도윤 말이 맞아. 측정 오류 같아. -> .d | doyun+3 seoyeon-1
> 서연 말이 맞아. 함부로 빼면 안 돼. -> .s | seoyeon+3 doyun-1
# doyun_s4.mid
doyun[think]: …정해 둔 기준이 있어. 3 표준편차.
seoyeon[think]: 그 기준이면… 이건 남겨야 하네.
doyun[nod]: 인정. 내가 성급했어.
@goto .end
# doyun_s4.d
doyun[nod]: …봐. 객관적으로.
seoyeon[pout]: 흥. 둘이 한편이야?
@goto .end
# doyun_s4.s
seoyeon[happy]: 그치!
doyun[sad,dots]: ……다시 계산해 볼게.
@goto .end
# doyun_s4.end
@hide all

# doyun_t2
@bg lab_night
@bgm night
@fx rain
여름 장마의 밤. 빗소리가 연구실 창문을 두드렸다.
@cg e02
도윤이 종이컵 두 개를 들고 다가와, 하나를 내밀었다.
doyun: …커피. 설탕 두 개. 너 그렇게 마시잖아.
나: 기억하고 있었어?
doyun[shy]: 매일 보니까. 싫어도 외워져.
둘이 나란히 창가에 앉았다. 한참 빗소리만 들었다.
doyun[think]: …우리 할머니, 내가 고등학생 때 돌아가셨어. 수술은 잘 됐는데, 병원에서 걸린 세균 감염으로.
doyun: 항생제가 하나도 안 들었대. 내성균이었어. …그래서 미생물을 해. 그런 세균을 이기는 방법을 찾고 싶어서.
doyun[sad]: 다른 사람한텐 말한 적 없어. 왜 너한테 하는지 모르겠다.
> 말해 줘서 고마워. 네 연구, 꼭 누군가를 살릴 거야. -> .warm | doyun+4
> (말없이 컵을 부딪친다) -> .toast | doyun+3
# doyun_t2.warm
doyun[sur]: ……
doyun[shy]: …응. 그 말, 오래 기억할게.
@goto .end
# doyun_t2.toast
doyun[smile]: …건배는 커피로 하는 거 아니야.
그러면서도 그는, 처음으로 소리 내어 웃었다.
@goto .end
# doyun_t2.end
@cg off
@fx none
@show doyun shy center
doyun[shy]: …다음에도 비 오면, 여기로 와. 커피는 내가 탈게.
@hide all

# doyun_t3
@bg campus_autumn
@fx rain
@bgm romance
가을비가 갑자기 쏟아졌다. 우산이 없어 건물 입구에서 발이 묶였다.
@show doyun n center c
doyun: …우산 없어?
나: 응. 일기예보엔 맑음이었는데.
doyun[think]: ……같이 쓰자. 역까지.
@hide all
@cg e04
우산 하나 아래, 두 사람. 우산은 이상하게 내 쪽으로 기울어 있었다.
나: 도윤아, 너 어깨 다 젖었어.
doyun[shy]: 상관없어.
doyun: …요즘 다들 너를 찾더라. 다들 너 좋아해.
doyun[shy,dots]: …나도 그중 하나라는 거, 알고 있어?
> [!lover] 알아. 그리고… 나도 네가 좋아. -> .yes | doyun+5
> (우산을 그의 쪽으로 밀어 준다) 그럼 너도 안 젖어야지. -> .umb | doyun+3
> 동기로서 좋다는 거지? -> .friend | doyun-2
# doyun_t3.yes
doyun[sur]: ……
doyun[shy,heart]: …말하는 거, 생각보다 훨씬 무섭다. 너 대단하네.
그는 우산을 조금 더 내 쪽으로 기울였다. 이번엔 그도 같이 들어올 만큼, 가까이.
@goto .end
# doyun_t3.umb
doyun[smile]: …그럼 둘이 붙어야겠네.
어깨와 어깨가 닿았다. 둘 다, 역에 도착할 때까지 아무 말도 하지 않았다.
@goto .end
# doyun_t3.friend
doyun[sad]: ……응. 그런 거야.
그는 그 뒤로 말이 없었다. 역에 도착하자 우산을 내게 쥐여 주고 빗속으로 뛰어갔다.
@goto .end
# doyun_t3.end
@cg off
@fx none
@hide all

# doyun_t4
@bg lab_night
@fx snow
@bgm sad
@show doyun ser center
창밖으로 눈이 내리는 밤. 배양실 불빛 아래 도윤이 서 있었다.
doyun[ser]: {n}. …할 말이 있어.
doyun: 독일 막스 연구소에서 박사후 자리 제안이 왔어. 내성균 연구로 세계 최고인 곳이야. 내년 가을부터.
doyun[sad]: 가면 몇 년은 못 돌아와. 근데… 가기 전에 하나 확인하고 싶어.
@hide all
@cg x02
doyun[shy]: 내가 돌아올 곳이, 너였으면 좋겠어. …그래도 돼?
> [!lover] 응. 어디에 있든 기다릴게. 그리고 자주 보러 갈게. -> .yes | doyun+5 flag:loveDoyun
> [!lover] 가지 마. 여기서 같이 연구하자. -> .stay | doyun+3 flag:loveDoyun flag:doyunStay
> [!lover] …미안. 나는 기다린다고 약속 못 하겠어. -> .no | doyun-8 flag:noDoyun
> [lover] …미안. 나한테는 이미 소중한 사람이 있어. -> .no | doyun-6 flag:noDoyun
# doyun_t4.yes
doyun[cry,tear]: ……바보. 그런 대답 들으면, 못 가잖아.
doyun[smile]: 아니, 갈 거야. 빨리 끝내고 올게. 반드시.
@fx hearts
@goto .end
# doyun_t4.stay
doyun[think]: …같이, 여기서.
doyun[shy]: 그 말… 사실 제일 듣고 싶었어. 제안은 1년 미뤄 달라고 해 볼게.
@fx hearts
@goto .end
# doyun_t4.no
doyun[sad]: ……그래. 솔직하게 말해 줘서 고마워.
doyun[smile]: 그래도 너랑 같은 기수여서 좋았어. 정말로.
@goto .end
# doyun_t4.end
@cg off
@fx snow
@hide all
`;
