// 윤채린 · 이수아 루트
export default String.raw`
// ======================================================= 윤채린
# chaerin_t1
@bg cleanroom_cell_culture
@bgm daily
@show chaerin cold center
클린룸 앞 준비실. 채린 선배가 혼자 가운을 갈아입고 있었다.
chaerin[cold]: …클린룸 교육, 아직 안 받았지? 여긴 왜.
나: 선배 실험 어떻게 하는지 보고 싶어서요. 밖에서 유리창으로만이라도.
chaerin[think]: 구경할 거리 없어. 피펫으로 액체 옮기는 걸 여섯 시간 하는 거야.
그때 선배 손에서 튜브 랙이 미끄러졌다.
> (재빨리 받아 낸다) -> .catch | chaerin+3
> "선배, 랙이—!" 하고 소리친다 -> .shout | chaerin+1
# chaerin_t1.catch
@se pop
간신히 랙을 받아 냈다. 튜브 스물네 개, 하나도 쏟아지지 않았다.
chaerin[sur]: ……
chaerin[shy]: …반사 신경은 쓸 만하네. 이거 석 달 만든 플라스미드야.
chaerin[cold]: 고맙다는 말은 안 할 거야. 내 실수니까. …그래도, 다음 주 클린룸 교육 내가 해 줄게.
@goto .end
# chaerin_t1.shout
랙은 아슬아슬하게 선반 끝에 걸렸다.
chaerin[ser]: …시끄러워. 알고 있어.
chaerin[think]: 그래도… 알려 줘서 다행이었어. 흥.
@goto .end
# chaerin_t1.end
@hide all

# chaerin_s1
@bg lab_day
@bgm daily
@show chaerin ser center
chaerin[ser]: {n} 씨. 이 실험 노트, 네 거지?
chaerin: 날짜 누락, 시약 로트 번호 누락, 그리고 이 그래프 축 단위가 없어.
> 죄송해요. 오늘 안에 다 고칠게요. -> .fix | chaerin+2 research+2
> 선배는 제 노트까지 보세요? -> .tease | chaerin+2
# chaerin_s1.fix
chaerin[nod]: …빨리 인정하는 건 좋은 습관이야. 내 노트 보여 줄 테니 양식 참고해.
chaerin[shy]: …남한테 보여 주는 거 처음이니까, 영광으로 알아.
@goto .end
# chaerin_s1.tease
chaerin[flust,sweat]: 바, 바닥에 떨어져 있었어! 일부러 본 거 아니야!
chaerin[pout]: …그래도 고칠 건 고쳐.
@goto .end
# chaerin_s1.end
@hide all

# chaerin_s2
@bg cafeteria_lounge
@bgm daily
@show chaerin n center
라운지 자판기 앞. 채린 선배가 버튼을 누를까 말까 망설이고 있었다.
chaerin[think]: ……
나: 선배, 뭐 고민하세요?
chaerin[flust]: 아무것도! …딸기 크림빵이 먹고 싶은데, 박사과정이 이런 거 먹으면 이미지가…
> (대신 버튼을 눌러 건넨다) 제가 산 걸로 해요. -> . | chaerin+3
> 저도 하나 먹을래요. 같이 먹으면 괜찮죠. -> . | chaerin+3
chaerin[shy]: ……맛있네. 이건 둘만의 비밀이야.
@hide all

# chaerin_s3
@bg lab_sunset
@bgm sad
@show chaerin sad center
선배가 휴대폰을 내려놓으며 한숨을 쉬었다.
chaerin[sad]: …아버지야. 학회 일정 물어보시는 척하면서, 결국 「논문 몇 편 나왔냐」.
chaerin: 우리 집은 부모님 둘 다 교수야. 나는 태어날 때부터 「잘해야 하는 애」였어.
> 선배는 이미 충분히 잘하고 있어요. -> .warm | chaerin+3
> 그럼 선배 본인은 뭘 하고 싶어요? -> .ask | chaerin+3
# chaerin_s3.warm
chaerin[shy]: …그 말, 아무한테도 못 들어 봤어.
@goto .end
# chaerin_s3.ask
chaerin[sur]: 내가…? ……생각해 본 적 없어.
chaerin[think]: 생각해 볼게. 숙제로.
@goto .end
# chaerin_s3.end
@hide all

# chaerin_s4
@bg cleanroom_cell_culture
@bgm daily
@show chaerin n center
chaerin[n]: 왔어? 오늘은 크리스퍼 가이드 설계, 직접 해 봐.
chaerin[think]: …흐음. 오프타깃 점수까지 확인했네. 꽤 늘었어.
> 선배가 가르쳐 준 덕분이에요. -> . | chaerin+3 research+2
> 칭찬이죠? 방금 칭찬한 거 맞죠? -> . | chaerin+2 research+2
chaerin[shy,dots]: …칭찬이야. 두 번은 안 해.
@hide all

# chaerin_t2
@bg cleanroom_cell_culture
@bgm tension
@show chaerin ser left
@show doyun ser right
한여름의 클린룸. 채린 선배의 유전자 편집 실험이 마지막 단계에서 꼬였다.
chaerin[ser]: 전기천공 타이밍이 30초 밀렸어. 세포가 버틸 시간이 10분도 안 남았어.
doyun[ser]: 배양기는 내가 맞춰 둘게. 선배는 형질전환에만 집중해요.
chaerin[think]: {n} 씨. 손 소독하고 들어와. 너도 필요해. 먼저 튜브 다섯 개, 원심분리기에 걸어 줘.
나: (다섯 개. 그대로 넣으면 회전판의 무게가 한쪽으로 쏠린다.)
> 시간이 없다. 다섯 개만 넣고 최고 속도로 돌린다 -> die_k13
> 물을 채운 균형 튜브를 맞은편에 넣고 돌린다 -> .balance | chaerin+1 research+1
# chaerin_t2.balance
chaerin[nod]: …균형까지 맞췄네. 가르친 보람이 있어.
@hide all
@cg e11
세 사람이 무균 작업대 앞에 나란히 섰다. 숨소리마저 조심스러웠다.
chaerin[ser]: 1번부터 12번까지, 15초 간격. 내가 부르면 넣어.
나: (선배의 목소리에 맞춰, 손이 저절로 움직였다.)
> (속도보다 정확하게. 한 칸씩 확인하며 넣는다) -> .care | chaerin+3 research+3
> (선배 속도를 따라잡으려 서두른다) -> .rush | chaerin+2 stress+4
# chaerin_t2.care
chaerin[nod]: …좋아. 정확해.
@goto .end
# chaerin_t2.rush
chaerin[ser]: 서두르지 마! …아니, 괜찮아. 잘 따라오고 있어.
@goto .end
# chaerin_t2.end
@cg off
@show chaerin shy left
@show doyun n right
마지막 튜브가 배양기로 들어갔다. 셋이 동시에 숨을 내쉬었다.
doyun[smile]: …성공이에요.
chaerin[shy]: …둘 다, 고마워. 혼자였으면 망쳤을 거야.
chaerin[flust]: 지, 지금 고맙다고 한 건 잊어! 기록하지 마!
@hide all

# chaerin_t3
@bg lab_night
@bgm night
새벽 1시. 불 꺼진 연구실, 채린 선배의 자리에만 스탠드가 켜져 있었다.
@cg e07
선배는 논문 원고 위에 엎드려 잠들어 있었다. 모니터에는 「Revision 14」.
나: (열네 번째 수정…)
> (가디건을 살며시 덮어 준다) -> .cover | chaerin+3
> (옆에 따뜻한 차를 두고 조용히 나간다) -> .tea | chaerin+2
# chaerin_t3.cover
선배가 몸을 뒤척이다가, 잠결에 가디건 소매를 꼭 쥐었다.
chaerin: ……가지 마…
@goto .wake
# chaerin_t3.tea
나가려는데, 등 뒤에서 의자 끌리는 소리가 났다.
@goto .wake
# chaerin_t3.wake
@cg off
@show chaerin sur center
chaerin[shock]: …{n} 씨? 지금 몇 시…
chaerin[sad]: …봤어? 한심하지. 박사과정 4년 차가, 논문 하나 때문에.
chaerin[ser]: 그래서… 보여 줄 게 있어. 아무한테도 안 보여 준 거.
@bg cleanroom_cell_culture
@bgm mystery
@fx dark
@hide all
@cg d03
선배가 클린룸 깊은 곳 냉장고에서 작은 바이알 하나를 꺼냈다. 보랏빛 액체가 비상등 아래 빛났다.
chaerin[ser]: 신경세포 시냅스 형성을 촉진하는 유전자 벡터야. 혼자 만들었어. 동물실험에선 학습 속도가 두 배가 됐어.
chaerin: 사람한테 쓰면… 우리 같은 연구자들은 더 이상 밤을 새울 필요가 없어질지도 몰라.
chaerin[think]: 승인? 그런 거 기다리면 10년이야. {n} 씨… 같이 해 볼래? 우리 둘이, 먼저.
> (뚜껑을 열고 냄새를 확인해 본다) 이게 정말 그거예요? -> die_k11
> (바이알을 받는다) 선배랑 함께라면, 해 볼게요. -> .take | flag:vial dark+2 chaerin+2
> 안 돼요. 선배가 다치는 건 싫어요. 같이 정식으로 해요. -> .refuse | chaerin+4 ethics+2
> 이건 교수님께 보고해야 해요. -> .report | chaerin-3 ethics+1 jaehyun+2
# chaerin_t3.take
chaerin[smile]: …역시. 너라면 알아줄 줄 알았어.
선배는 웃었다. 처음 보는, 들뜬 웃음이었다. 그 눈빛이 어딘가 낯설었다.
@cg off
@fx none
@goto .end
# chaerin_t3.refuse
chaerin[sur]: ……
chaerin[sad]: 다치는 게… 싫다고? 결과가 아니라, 내가?
chaerin[cry,tear]: …바보 같아. 그런 말 한 마디에, 4년 동안 버틴 게 무너지네.
선배는 바이알을 냉장고 깊숙이 다시 넣었다. 잠금장치가 딸깍, 하고 잠겼다.
@cg off
@fx none
@goto .end
# chaerin_t3.report
chaerin[cold]: …그래. 너도 결국 규칙이 먼저구나.
chaerin[sad]: 아니, 네가 맞아. 알아. …그래도 오늘은 혼자 있고 싶어.
@cg off
@fx none
@goto .end
# chaerin_t3.end
@hide all

# chaerin_t4
@bg cleanroom_cell_culture
@fx snow
@if flag.vial -> .dark
@bgm romance
@show chaerin shy center c
겨울. 처음으로 가운이 아닌 사복 차림의 채린 선배를 봤다.
chaerin[shy]: …논문, 억셉됐어. 열네 번 고친 거.
chaerin[think]: 제일 먼저 말하고 싶은 사람을 떠올렸는데, 부모님이 아니라 너였어.
@hide all
@cg x03
chaerin[shy,heart]: {n} 씨. 나… 너한테만큼은 완벽하지 않아도 괜찮을 것 같아. 그게, 좋아한다는 뜻인 것 같아.
> [!lover] 저도 선배가 좋아요. 완벽하지 않은 선배가. -> .yes | chaerin+5 flag:loveChaerin
> [!lover] 축하해요. 저는 선배의 좋은 후배로 남고 싶어요. -> .soft
> [lover] 고마워요, 선배. 그런데 저… 만나는 사람이 있어요. -> .soft
# chaerin_t4.yes
chaerin[cry,tear]: ……흥. 울게 만들고. 책임져.
@fx hearts
@goto .end
# chaerin_t4.soft
chaerin[smile]: …그래. 솔직하게 말해 줘서 고마워. 흥, 논문 1호 독자 자리는 그대로 줄게.
@goto .end
# chaerin_t4.dark
@bgm tension
@fx dark
@show chaerin ser center
클린룸에 들어서자, 채린 선배가 수십 개의 보랏빛 바이알 사이에 서 있었다.
chaerin[happy,spark]: 왔어? 봐, 2세대 벡터야. 효과가 세 배야. 이제 곧 우리는—
나: (선배 팔에 주사 자국이 보였다. 눈 밑은 검게 꺼져 있었다.)
chaerin[laugh]: 왜 그런 눈으로 봐? 너도 같이 시작했잖아. 우리가 맞다는 걸 증명할 거야.
> 선배, 이제 그만해요. 같이 폐기하고, 교수님께 다 말해요. -> .stop | !flag:vial ethics+2 chaerin+3 flag:savedChaerin
> …조금만 더 해 봐요. 끝을 보고 싶어요. -> .cont | dark+2
# chaerin_t4.stop
chaerin[angry]: 폐기? 이게 얼마나—
나: 선배가 다치는 게 싫어요. 처음부터 그거 하나였어요.
chaerin[cry,tear,sink]: ……
선배의 손에서 바이알이 떨어졌다. 그녀는 그 자리에 주저앉아 한참을 울었다.
chaerin[sad]: …같이 가 줘. 교수님 방에. 혼자는 무서워.
@fx none
@goto .end
# chaerin_t4.cont
chaerin[smile]: …역시 넌 내 편이야.
클린룸의 문이, 등 뒤에서 조용히 잠겼다.
@goto .end
# chaerin_t4.end
@cg off
@fx snow
@hide all

// ======================================================= 이수아
# sua_t1
@bg greenhouse
@bgm spring
@show sua happy center
온실 문을 열자, 따뜻하고 습한 공기와 함께 노랫소리가 들렸다.
sua[happy]: ♪~ 쑥쑥 자라라, 쑥쑥— 앗, 선배! 들으셨어요?!
sua[flust,sweat]: 이, 이건 식물 생장 실험이에요! 음악이 생장에 미치는 영향! 진짜예요!
sua[love]: 헤헤. 사실 그냥 불러 주는 거예요. 얘네가 좋아하는 것 같아서.
sua[think]: 아, 맞다! 선배, 이 새싹 이름 지어 줄래요? 오늘 막 떡잎이 나왔거든요.
> 「새봄」 어때? -> .spring | sua+3
> 「피펫」! 연구실 기념으로. -> .pipette | sua+2
> 「수아 주니어」. -> .junior | sua+3
# sua_t1.spring
sua[love,heart]: 새봄…! 예쁘다. 너 오늘부터 새봄이야! 선배가 지어 준 이름이야!
@flag sproutName 새봄
@goto .end
# sua_t1.pipette
sua[laugh]: 아하하! 피펫이! 너무 귀여워요. 쭉쭉 빨아들이라고!
@flag sproutName 피펫
@goto .end
# sua_t1.junior
sua[flust,shake]: 수, 수아 주니어요?! 그럼 제가 엄마…? 그럼 이름 지어 준 선배는…
sua[shy,sweat]: 아, 아무것도 아니에요!
@flag sproutName 수아주니어
@goto .end
# sua_t1.end
sua[happy]: 선배, 매주 와서 같이 물 줘요! 약속이에요!
@hide all

# sua_s1
@bg greenhouse
@bgm spring
@show sua n center
sua[n]: 선배, 이거 보세요! 파리지옥이 오늘 처음으로 파리를 잡았어요!
sua[happy]: 이름은 「사장님」이에요. 맨날 입 벌리고 기다리고 있어서요.
> 푸핫, 이름 센스 최고다. -> . | sua+3
> 식충식물도 키워? 대단한데. -> . | sua+2 research+1
sua[love]: 헤헤. 선배랑 있으면 말이 너무 많아져요. 시끄러우면 말해 주세요!
@hide all

# sua_s2
@bg greenhouse
@fx rain
@bgm sad
@show sua sad center
비 오는 온실. 수아가 시든 화분 하나를 품에 안고 있었다.
sua[cry,tear]: …「감자칩」이가 죽었어요. 뿌리가 썩었대요. 제가 물을 너무 많이 줘서…
sua[sad]: 저, 좋아하면 너무 많이 주는 버릇이 있나 봐요. 물도, 마음도.
> 그건 나쁜 버릇이 아니야. 다음엔 조금만 조절하면 돼. -> .ok | sua+3
> (같이 화분을 묻어 주자고 한다) -> .bury | sua+3
# sua_s2.ok
sua[think]: …조절. 네. 배울게요.
sua[shy]: 근데 선배한테는… 조절 안 해도 돼요?
@goto .end
# sua_s2.bury
온실 뒤 화단에 작은 무덤을 만들었다. 수아가 아이스크림 막대에 「감자칩」이라고 썼다.
sua[smile,tear]: 고마워요, 선배. 감자칩이도 좋아할 거예요.
@goto .end
# sua_s2.end
@fx none
@hide all

# sua_s3
@bg cafeteria_lounge
@bgm fun
@show sua happy center
sua[happy]: 선배! 이번 주 학부 시험 A+ 받았어요! 칭찬해 주세요!
> (머리를 쓰다듬어 준다) 잘했어. -> .pat | sua+4
> 대단하다! 축하 기념 아이스크림 쏠게. -> .ice | sua+3
# sua_s3.pat
sua[flust,shake]: 히익?! 서, 선배…!
sua[shy,heart]: ……한 번만 더 해 주시면, 다음에도 A+ 받을게요.
@goto .end
# sua_s3.ice
sua[love,hop]: 와아! 딸기 세 스쿱이요!
@goto .end
# sua_s3.end
@hide all

# sua_s4
@bg greenhouse
@bgm spring
@show sua think center
sua[think]: 선배는… 졸업하면 뭐 할 거예요?
sua: 저는요, 사막에서도 자라는 작물 만들고 싶어요. 물 없어서 굶는 사람이 없게.
> 수아라면 할 수 있을 거야. -> . | sua+3
> 그거 완전 멋진 꿈인데? 나도 돕고 싶다. -> . | sua+3 research+1
sua[shy]: …선배가 그렇게 말해 주면, 진짜 될 것 같아요.
@hide all

# sua_t2
@bg greenhouse
@bgm romance
@show sua shock center
sua[shock]: 선배! 선배! 빨리요!
@hide all
@cg e08
수아가 손바닥만 한 화분을 두 손으로 받쳐 들고 있었다. 봄에 이름 지어 준 그 새싹이, 작은 잎 네 장을 펼치고 있었다.
sua[love]: 본잎이 나왔어요! 선배가 이름 지어 준 애가, 이렇게 컸어요!
sua[shy]: 매일 선배 얘기 해 줬거든요. 「오늘 선배가 웃었어」, 「오늘 선배가 피곤해 보였어」…
sua[flust,sweat]: 아, 아니, 그러니까 그게, 식물한테는 대화가 중요해서!
> 나도 매일 수아 얘기 해 줄까? -> .tease | sua+4
> 수아가 잘 키운 거야. 고마워. -> .thank | sua+3
# sua_t2.tease
sua[flust,shake]: 서, 선배애…!
sua[shy,heart]: ……해 주세요. 매일.
@goto .seed
# sua_t2.thank
sua[happy]: 헤헤. 우리 둘이 같이 키운 거예요!
@goto .seed
# sua_t2.seed
@cg off
@show sua think center
sua[think]: 아, 그리고요… 이상한 걸 주웠어요. 지하 폐기물 수거함 옆에 떨어져 있던 씨앗 봉투예요.
sua: 「B3 — 폐기 요망」이라고 적혀 있었는데, 너무 불쌍해서… 몇 개 심어 봤어요.
sua[shock]: 근데 사흘 만에 이만큼 자랐어요! 밤에는 잎이 푸르게 빛나고요!
나: (B3… 그 금고에서 나온 건가?)
> 그거 위험할 수 있어. 일단 밀폐해 두자. -> .safe | ethics+1 sua+1 flag:sealed
> 신기하다. 계속 관찰해 보자. -> .watch | sua+2 secret+1
# sua_t2.safe
sua[sad]: …네. 밀폐 상자에 넣어 둘게요. 그래도 물은 줘도 되죠?
@goto .end
# sua_t2.watch
sua[happy]: 그쵸! 제가 관찰 일지 쓸게요!
@goto .end
# sua_t2.end
@hide all

# sua_t3
@bg greenhouse_night
@bgm mystery
@show sua worry center
가을밤의 온실. <<flag.sealed?구석의 밀폐 상자가 안에서부터 금이 가 있었다.||관찰하려고 심어 둔 화분이 산산이 깨져 있었다.>>
푸르게 빛나는 덩굴이 비어져 나와, 선반 하나를 통째로 휘감고 있었다.
sua[worry,sweat]: 선배… 얘가 너무 빨리 커요. 여기가 좁아서 아파하는 것 같아요.
sua[sad]: 캠퍼스 뒷산 화단에 옮겨 심으면 어떨까요? 거기선 마음껏 자랄 수 있잖아요.
> 그래, 넓은 데서 키우자. (뒷산에 옮겨 심는다) -> .plant | flag:mutant sua+3 dark+1
> 일단 선반에서 떼어 내자. (맨손으로 덩굴을 잡는다) -> die_k12
> 안 돼. 이건 교수님께 보고하고 격리해야 해. -> .report | sua+1 ethics+2 jaehyun+1
> 수아야, 이건… 소각해야 할 것 같아. -> .burn | sua-2 ethics+1
# sua_t3.plant
sua[love]: 정말요? 고마워요, 선배!
그날 밤, 둘은 뒷산 화단에 덩굴을 옮겨 심었다. 흙에 닿는 순간, 뿌리가 꿈틀하고 땅속으로 파고들었다.
sua[happy]: 봐요, 좋아하잖아요!
나: (…왜 이렇게 불안하지.)
@goto .end
# sua_t3.report
sua[sad]: …네. 선배 말이 맞아요. 저도 사실 무서웠어요.
sua[cry,tear]: 미안해, 덩굴아. 좋은 곳으로 가.
다음 날, 교수님은 덩굴을 보자마자 얼굴이 하얗게 질렸다. 그리고 수아에게 고개를 숙였다. 「알려 줘서 고맙습니다.」
@flag mutantReported
@goto .end
# sua_t3.burn
sua[cry]: 소각이요…? 살아 있는데…
sua[sad]: ……알겠어요. 근데 오늘은 선배 얼굴 못 보겠어요.
@goto .end
# sua_t3.end
@fx none
@hide all

# sua_t4
@bg greenhouse_winter
@fx snow
@if flag.mutant -> .vine
@bgm romance
@show sua shy center c
첫눈 오는 날. 수아가 온실 앞에서 목도리를 칭칭 감고 기다리고 있었다.
sua[shy]: 선배. 저 오늘은 식물 얘기 안 할 거예요.
sua[think]: 저 좋아하면 너무 많이 주는 버릇 있다고 했잖아요. …선배한테는 조절이 안 돼요. 그래서 그냥 다 말할래요.
@hide all
@cg x04
sua[shy,heart]: 좋아해요, 선배. 처음 온실에 왔을 때부터 쭉.
> [!lover] 나도 좋아해, 수아야. -> .yes | sua+5 flag:loveSua
> [!lover] 고마워. 수아는 소중한 후배야. -> .soft | sua-4
> [lover] 고마워, 수아야. 그런데 나, 좋아하는 사람이 있어. -> .soft | sua-4
# sua_t4.yes
sua[cry,tear]: 진짜요? 진짜로요?
sua[love,hop]: 와아아! {sprout아}, 들었어? 선배가 좋대!
@fx hearts
@goto .end
# sua_t4.soft
sua[smile,tear]: …헤헤. 네. 그래도 말해서 후련해요.
@goto .end
# sua_t4.vine
@bgm tension
@show sua cry center
sua[cry,tear]: 선배… 뒷산이 이상해요. 덩굴이 화단을 넘어서, 나무들을 다 감고 있어요.
sua[sad]: 제가 그러자고 해서… 제가 너무 좋아해서…
> 같이 교수님께 가자. 지금이라도 막을 수 있어. -> .fix | !flag:mutant ethics+2 sua+3 flag:savedSua
> …아무한테도 말하지 말자. 겨울이니까 곧 시들 거야. -> .hide | dark+1
# sua_t4.fix
sua[nod]: …네. 선배가 같이 가 주면, 무섭지 않아요.
그날 밤, 교수님과 방역팀이 뒷산을 봉쇄했다. 덩굴은 뿌리째 제거되었다.
sua[smile,tear]: 선배, 고마워요. 저 혼자였으면… 숨기기만 했을 거예요.
@goto .end
# sua_t4.hide
sua[worry]: …시들겠죠? 그쵸?
창밖, 눈 덮인 뒷산 너머로 희미한 푸른빛이 번지고 있었다.
@goto .end
# sua_t4.end
@cg off
@fx snow
@hide all
`;
