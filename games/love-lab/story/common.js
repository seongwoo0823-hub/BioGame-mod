// 공통 줄기: 프롤로그 · 계절 이벤트 · 자유 행동 · 마지막 밤
export default String.raw`
# prologue
@bgm title
@bg campus_cherry_blossom
@fx petals
@title 러브 랩 | 루멘 생명과학 연구실
3월. 캠퍼스는 벚꽃으로 하얗게 덮여 있었다.
대학원 합격 통지서를 받은 지 한 달. 오늘부터 나는 이 학교 최고의 연구실, 「루멘 생명과학 연구실」의 신입 연구원이다.
@name
나: …좋아. {n}, 첫날부터 지각하지 말자.
연구동으로 향하는 길, 바람에 흩날린 꽃잎 하나가 머리 위로 내려앉았다.
???: 아, 잠깐만요! 머리에 꽃잎… 붙었어요.
@show seoyeon n center
@flag n_seoyeon false
seoyeon[smile]: 짠. 떼어 드렸어요. 혹시… 루멘 연구실 신입이세요? 손에 든 서류 봉투에 연구실 로고가 보여서요.
> 네, 오늘부터 출근이에요. -> .yes | seoyeon+2
> (봉투를 등 뒤로 숨긴다) …아닌데요? -> .joke | seoyeon+1
# prologue.yes
seoyeon[happy]: 역시! 저도 이번 학기에 들어온 신입이에요. 분자생물 쪽이요.
@goto .meet
# prologue.joke
seoyeon[sur,q]: 어? 하지만 봉투에 「루멘」이라고 크게…
나: …농담이에요. 맞아요, 신입.
seoyeon[laugh]: 아하하! 깜짝 놀랐잖아요. 저도 신입이에요. 분자생물 쪽이요.
@goto .meet
# prologue.meet
@flag n_seoyeon true
seoyeon[smile]: 저는 한서연이라고 해요. 동기네요, 우리. 잘 부탁해요, {n} 씨.
나: (밝고 다정한 사람이다. 첫인상부터 마음이 놓였다.)
seoyeon[worry,sweat]: 근데… 첫 미팅이 9시 아니었어요? 지금 8시 57분인데.
나: 어?
seoyeon[shock]: 뛰어요!
나: (정문으로 돌아가면 4분. 저 앞 공사장을 가로지르면 1분이다.)
> 통제선을 넘어 공사장을 가로지른다 -> die_k01
> 늦더라도 정문으로 전력 질주한다 -> .run
# prologue.run
나: 늦더라도 정문으로 가요! 공사장은 위험해요!
@hide all
@fx none
@se step
@bg lab_day
@bgm daily
연구동 4층, 루멘 생명과학 연구실. 문을 열자 소독약과 커피 냄새가 동시에 밀려왔다.
@show doyun n right
@flag n_doyun false
doyun[cold]: …2분 늦었어.
@show seoyeon worry left
seoyeon[flust]: 죄, 죄송해요! 길에서 잠깐…
doyun: 교수님은 아직 안 오셨으니까 괜찮아. 다음부턴 5분 일찍 와. 배양 스케줄이 9시에 맞춰져 있어서.
나: (차갑다. 하지만 틀린 말은 아니다.)
> 죄송합니다. 내일부턴 일찍 올게요. -> . | doyun+2
> 첫날인데 너무 깐깐한 거 아니에요? -> . | doyun+1 stress+2
doyun[think]: …강도윤. 미생물 유전학. 너희랑 같은 기수야. 나는 지난주부터 나왔을 뿐이고.
@flag n_doyun true
doyun: 모르는 거 있으면 물어봐. 대답은 해 줄 테니까.
seoyeon[smile]: (속삭이며) 무뚝뚝해 보여도, 어제 짐 옮기러 왔을 때 제 실험대를 몰래 정리해 줬어요.
doyun[shy,dots]: …다 들려.
@hide all
@show siwoo n center
siwoo[happy]: 오, 신입 둘 다 왔네! 환영합니다~ 루멘 연구실 간식 담당 겸 임상연구팀 박시우 선배야.
siwoo[laugh]: 라운지에 쿠키 있으니까 아무 때나 와. 단, 내 이름 적힌 푸딩은 건드리면 안 돼. 그건 실험 시료보다 귀하거든.
나: (분위기를 풀어 주려는 사람이구나.)
@hide siwoo
@show chaerin n right
chaerin[cold]: 시우 선배, 신입한테 첫날부터 간식 얘기예요? …윤채린. 유전공학 박사과정.
chaerin: 클린룸 출입은 교육 이수 전까지 금지. 내 실험대 물건엔 손대지 마. 이 두 가지만 지키면 서로 피곤할 일 없을 거야.
> 네, 선배. 꼭 지킬게요. -> . | chaerin+2
> 선배 실험, 언젠가 꼭 배우고 싶어요. -> . | chaerin+1 research+2
chaerin[think]: …흥. 말은 잘하네. 결과로 보여 줘.
@hide all
@show sua sur center
sua[shock]: 앗, 늦었다! 늦었…! 어? 새 얼굴이다!
sua[happy]: 안녕하세요, 선배! 학부연구생 이수아예요! 온실 담당이고요, 식물이랑 대화하는 게 특기예요!
나: 식물이랑… 대화?
sua[love]: 네! 걔들도 다 들어요. 칭찬해 주면 잎이 더 반짝반짝해진다니까요?
@hide all
@se door
문이 열리고, 방 안의 공기가 단숨에 정돈되었다.
@show jaehyun n center
@bgm romance
jaehyun[calm]: 모두 모였군요. 좋은 아침입니다.
jaehyun: 루멘 연구실 책임을 맡고 있는 최재현입니다. {n} 씨, 서연 씨. 합류를 환영합니다.
나: (서른 초반이라고 들었는데… 정말 젊다. 그런데 눈빛은 이상하게 깊었다.)
jaehyun: 이 연구실의 규칙은 하나입니다. 「정직한 데이터」. 실패는 괜찮지만, 거짓은 안 됩니다.
jaehyun[ser]: 그리고 지하 3층 B3 구역은 출입 금지입니다. 이유는 묻지 말아 주세요.
나: (출입 금지 구역…?)
jaehyun[smile]: 1년은 생각보다 빠릅니다. 연구도, 사람도, 많이 만나 보세요. 앞으로 잘 부탁합니다.
@hide all
@bgm spring
그렇게, 루멘 연구실에서의 1년이 시작되었다.
매주 한 번, 나는 누구와 시간을 보낼지 고를 수 있다. 연구에 몰두할 수도, 푹 쉴 수도 있다.
누구에게 마음을 쓸지에 따라, 이 1년의 끝은 전혀 다른 모습이 될 것이다.
그리고 이곳은 실험실이다. 부주의한 선택 하나가, 그 자리에서 모든 것을 끝낼 수도 있다.
@title 봄 | 1주차

// ======================================================= 봄 이벤트
# ev_spring
@bgm fun
@bg lab_day
@title 봄 | 연구실 대청소의 날
4월 둘째 금요일. 벚꽃이 마지막으로 흐드러진 날. 루멘 연구실 전통, 「봄맞이 대청소」의 날이다.
@show siwoo happy left
siwoo[laugh]: 자, 오늘은 실험 금지! 청소 끝나면 내가 벚꽃길 피크닉 쏜다!
@show seoyeon smile right
seoyeon[happy]: <<flag.sy?{n아}, 우리 같이 시약장 정리 맡을래?||{n} 씨, 우리 같이 시약장 정리 맡을래요?>>
> 좋아, 시약장은 둘이서. -> .with | seoyeon+2
> 나는 유리 기구를 씻을게. -> .alone
# ev_spring.alone
나: <<flag.sy?나는 유리 기구 쪽을 맡을게.||저는 유리 기구 쪽을 맡을게요.>>
seoyeon[smile]: <<flag.sy?그럼 나 혼자 시약장! 금방 끝내고 도와줄게.||그럼 저 혼자 시약장! 금방 끝내고 도와드릴게요.>>
그런데 10분 뒤, 시약장 쪽에서 비명이 들렸다. 서연이 선반 아래로 세제 통을 떨어뜨린 것이다.
@goto .foam
# ev_spring.with
seoyeon[love]: <<flag.sy?에헤헤, 든든하다. 위 칸은 네가, 아래 칸은 내가!||에헤헤, 든든하다. 위 칸은 {n} 씨가, 아래 칸은 제가!>>
선반을 정리하던 중, 서연이 낡은 갈색 병 두 개를 꺼냈다.
seoyeon[think]: <<flag.sy?라벨이 다 지워졌네… 어차피 버릴 건데, 한 통에 부어 버릴까?||라벨이 다 지워졌네요… 어차피 버릴 건데, 한 통에 부어 버릴까요?>>
> 그래, 한 번에 부어 버리자. -> die_k02
> 잠깐! 라벨 없는 건 절대 섞으면 안 돼. -> .stop | seoyeon+1
# ev_spring.stop
seoyeon[shock]: <<flag.sy?앗… 맞다. 기본 중의 기본인데.||앗… 맞다. 기본 중의 기본인데요.>>
seoyeon[worry]: <<flag.sy?고마워. 내가 들떠서 정신이 없었나 봐. 폐액 담당자한테 연락할게.||고마워요. 제가 들떠서 정신이 없었나 봐요. 폐액 담당자분께 연락할게요.>>
그녀가 병을 조심스레 내려놓고 돌아서는 순간, 팔꿈치가 옆의 대용량 세제 통을 쳤다.
@goto .foam
# ev_spring.foam
@se bubble
@fx shake
@cg e03
@bgm fun
부글부글부글—! 세제가 싱크대의 더운물과 만나 순식간에 부풀어 올랐다.
seoyeon[shock]: 꺄악! 거품이, 거품이 멈추질 않아!
나: 일단 뒤로 물러나!
거품 속에서 허우적대던 서연이, 결국 털썩 주저앉았다. 머리끝까지 새하얗다.
seoyeon[cry]: 흐아앙… 첫 대청소에서 이게 뭐야…
> (손을 내민다) 괜찮아? 다친 데는 없어? -> .hand | seoyeon+3
> (웃음이 터진다) 눈사람 같아! -> .laugh | seoyeon+2 stress-3
# ev_spring.hand
seoyeon[shy]: <<flag.sy?…고마워. 네 손, 따뜻하다.||…고마워요. {n} 씨 손, 따뜻하네요.>>
@goto .after
# ev_spring.laugh
seoyeon[pout]: <<flag.sy?웃지 마…!||웃지 마요…!>> …푸흡. 근데 진짜 눈사람 같긴 하다.
seoyeon[laugh]: 아하하하! 이게 뭐야, 정말!
@goto .after
# ev_spring.after
@cg off
@show doyun ser right
doyun[calm,dots]: …단순 세제 거품이야. 독성 없어. 닦으면 돼.
doyun: (대걸레를 내밀며) 같이 닦아. …그리고 셋이 동기인데 존댓말 쓰지 마. 비효율적이야.
@show seoyeon smile left
seoyeon[laugh]: 푸흡, 도윤이다운 이유다. 그럼 우리 셋, 오늘부터 완전히 말 놓기!
@flag sy
@flag dy
@hide seoyeon
@show siwoo laugh left
siwoo[laugh]: 하하하! 루멘 연구실 역대급 대청소다. 사진 찍어 둬야지!
@hide all
@bg campus_cherry_blossom
@fx petals
@bgm spring
청소가 끝나고, 시우 선배 말대로 다 같이 벚꽃길로 나왔다.
도시락을 나눠 먹고 나니, 다들 삼삼오오 흩어져 산책을 시작했다.
누구와 함께 걸을까?
> 서연과 걷는다 -> .w_seoyeon
> 도윤과 걷는다 -> .w_doyun
> 수아와 걷는다 -> .w_sua
> 시우 선배와 걷는다 -> .w_siwoo
> 채린 선배와 걷는다 -> .w_chaerin
> 혼자 벤치에 앉아 논문을 읽는다 -> .w_alone
# ev_spring.w_seoyeon
@show seoyeon smile center c
seoyeon[smile]: 아까는 진짜 창피했어. 그래도… 덕분에 웃었어.
seoyeon[think]: 나 사실 낯을 많이 가리거든. 근데 너한테는 처음부터 말이 술술 나왔어. 신기하지?
seoyeon[shy]: 앞으로도 이렇게… 같이 걸어도 돼?
> 물론이지. 내년에도 같이 보자, 벚꽃. -> .end | seoyeon+3
> 실험이 일찍 끝나는 날이라면. -> .end | seoyeon+1
# ev_spring.w_doyun
@show doyun n center c
doyun[cold]: …왜 따라와.
나: 같이 걷자고. 동기끼리.
doyun[think]: …꽃은 금방 져. 일주일이면 끝이야.
doyun[shy]: 그래서… 보러 나오는 거겠지만.
나: (의외로 감성적인 말을 한다.)
doyun: …아까 거품. 네가 서연이 먼저 챙기는 거 봤어. 그런 건 괜찮더라.
@+ doyun+3
@goto .end
# ev_spring.w_sua
@hide all
@cg e14
sua[love]: 선배! 이쪽이요, 이쪽! 여기 벚나무가 캠퍼스에서 제일 오래된 나무예요!
sua[happy]: 이 나무 이름은 「할머니」예요. 제가 지었어요. 매년 제일 먼저 꽃을 피워 줘요.
sua[shy]: 헤헤… 이런 얘기 하면 다들 이상하게 보는데, 선배는 웃으면서 들어 주네요.
> 할머니 나무, 올해도 예쁘게 피었네. -> . | sua+3
> 나무한테 이름 붙이는 거, 귀엽다. -> . | sua+2
sua[love,heart]: 선배, 다음 봄에도 같이 보러 와요! 약속!
@cg off
@goto .end
# ev_spring.w_siwoo
@show siwoo n center c
siwoo[happy]: 오~ 날 골랐어? 탁월한 선택. 비밀 간식 공개해 줄게.
siwoo[laugh]: 짜잔, 벚꽃 마카롱. 한정판이야. 반 줄게.
siwoo[think]: …사실 나, 임상 들어가기 전엔 의대 다니다 그만뒀어. 환자를 직접 보는 게 무서웠거든.
siwoo[smile]: 근데 연구로 돌아서 도울 수 있다는 걸 알고 나서 좀 편해졌어. 아, 왜 이런 얘길 하지. 마카롱 탓이다.
@+ siwoo+3
@goto .end
# ev_spring.w_chaerin
@show chaerin cold center c
chaerin[cold]: 나랑? …특이하네. 다들 날 어려워하던데.
chaerin[think]: 벚꽃은 유전적으로 거의 다 같은 클론이야. 접붙여서 퍼뜨렸으니까. 그래서 한꺼번에 피고, 한꺼번에 지지.
나: 그래서 더 예쁜 것 같아요. 다 같이 피니까.
chaerin[shy]: …그런 식으로 생각해 본 적은 없네. 흥, 나쁘지 않은 관점이야.
@+ chaerin+3
@goto .end
# ev_spring.w_alone
@hide all
꽃잎이 떨어지는 벤치에서 논문을 펼쳤다. 시끄러운 웃음소리가 멀리서 들려왔다.
…혼자만의 시간도 나쁘지 않다.
@+ research+5 stress-5
@goto .end
# ev_spring.end
@hide all
@fx none
@title 여름 | 1주차

// ======================================================= 여름 이벤트
# ev_summer
@bg cafeteria_lounge
@bgm fun
@title 여름 | 루멘 연구실 회식
7월 초, 장마가 잠깐 그친 저녁. 교수님이 연구실 회식을 열었다.
「사진은 제가 찍겠습니다.」 교수님이 휴대폰을 들자, 다섯 사람이 동시에 잔을 들었다.
@cg e12
siwoo[laugh]: 자자, 오늘은 교수님 카드다! 다들 사양 말고 시켜!
jaehyun[smile]: …시우 씨, 적당히 부탁합니다.
sua[happy]: 와아! 저 삼겹살 세 판 시켜도 돼요?
chaerin[cold]: 수아야, 식물 담당이 고기를 그렇게…
sua[pout]: 식물은 친구고 고기는 고기예요!
테이블 위로 웃음이 번졌다. 이렇게 다 같이 모인 건 처음이다.
seoyeon[smile]: {n아}, 이쪽 자리 비어 있어!
doyun: …여기도 비었어.
나: (두 사람이 동시에 불렀다. 어디에 앉을까?)
> 서연 옆에 앉는다 -> .s_seoyeon | seoyeon+2
> 도윤 옆에 앉는다 -> .s_doyun | doyun+2
> 교수님 맞은편에 앉는다 -> .s_jaehyun | jaehyun+2
> 시우 선배와 수아 사이에 앉는다 -> .s_mid | siwoo+1 sua+1
# ev_summer.s_seoyeon
seoyeon[happy]: 에헤헤, 이리 와. 상추 싸 줄게. 자, 아~
나: 혼자 먹을 수 있어…!
seoyeon[shy]: …그치. 나 지금 좀 신났나 봐.
@goto .toast
# ev_summer.s_doyun
doyun: …고기, 탄다. 뒤집어.
나: 네가 굽고 있는 줄 알았는데.
doyun[shy,dots]: …같이 굽자는 뜻이었어.
@goto .toast
# ev_summer.s_jaehyun
jaehyun[calm]: {n} 씨. 연구실 생활은 좀 어떻습니까.
나: 정신없지만, 재밌어요. 다들 좋은 사람들이라.
jaehyun[smile]: 다행입니다. …사람이 좋은 연구실이 결국 좋은 연구를 하더군요.
@goto .toast
# ev_summer.s_mid
siwoo[laugh]: 오, 중립국 선언? 현명해.
sua[happy]: 선배! 이것도 드세요, 이것도!
@goto .toast
# ev_summer.toast
jaehyun[smile]: 그럼… 건배하겠습니다. 정직한 데이터를 위해.
「모두」: 정직한 데이터를 위해!
@cg off
@bg lab_night
@bgm mystery
@hide all
회식이 끝나고, 휴대폰을 연구실에 두고 온 게 생각났다.
불 꺼진 연구동. 엘리베이터 앞에 서연과 도윤이 먼저 와 있었다.
@show doyun ser right
@show seoyeon worry left
doyun[ser]: B3 백업 배양기에서 경보가 왔어. 확인하러 가야 하는데… 교수님이 전화를 안 받아.
seoyeon[worry]: 근데 저거 봐. 출입 금지인 B3 버튼에 불이 들어와 있어. 누가 벌써 내려가 있는 거 아니야?
> 셋이 함께 내려가 본다 -> .b3 | secret+1 doyun+1 seoyeon+1
> 교수님께 메시지를 남기고 연락을 기다린다 -> .skip | jaehyun+1
# ev_summer.skip
나: (교수님이 출입 금지라고 했어. 경보 내용은 메시지로 남겨 두자.)
@hide all
곧 답장이 왔다. 「고맙습니다. 제가 확인하겠습니다.」
휴대폰을 챙겨 나오는 길, 등 뒤에서 엘리베이터가 「띵」 하고 지하에서 올라오는 소리가 들렸다. 돌아보니 아무도 타고 있지 않았다.
@goto .end
# ev_summer.b3
@se door
@bg cryo_biobank
@fx dark
문이 반쯤 열려 있었다. 차갑고 하얀 공기가 발목을 휘감았다.
@se alarm
문 옆 벽에 붙은 산소 농도 경보기가 울리고 있었다. 「17%」. 질소 탱크가 가득한 방이다.
> 시끄러우니 경보기를 끄고 안으로 들어간다 -> die_k06
> 문을 활짝 열고 환기 스위치부터 올린다 -> .b3in
# ev_summer.b3in
doyun[nod]: 맞아. 질소가 새면 냄새도 안 나고 그냥 쓰러져. …20.8%. 이제 들어가도 돼.
@hide all
@cg e05
안쪽 깊숙이, 홀로 푸른빛을 내는 원통형 보관함이 있었다.
안에는 정체를 알 수 없는 생체 시료가 천천히 맥동하고 있었다. 라벨에는 「PROJECT LETHE — 최재현」.
seoyeon[worry]: 레테… 신화에 나오는 망각의 강이잖아. 교수님 이름이 왜 여기 있지?
@se step
복도에서 발소리가 났다. 누군가 다가온다.
> 셋이서 탱크 뒤에 숨는다 -> .hide | secret+1
> 숨지 않고 "교수님이세요?" 하고 부른다 -> .call | jaehyun+1
# ev_summer.hide
숨을 죽이고 탱크 뒤에 몸을 붙였다. 발소리는 보관함 앞에서 멈췄다가, 한참 뒤에야 멀어졌다.
희미하게, 익숙한 목소리가 들렸다. 「…미안하다, 재윤아. 조금만 더 기다려 줘.」
@flag sawLethe
@cg off
doyun[think]: …교수님 목소리였어. 일단 못 본 걸로 하자.
@goto .end_saw
# ev_summer.call
@cg off
@fx none
@show jaehyun ser center
jaehyun[ser]: …출입 금지라고 말씀드렸을 텐데요.
나: 죄송합니다. 경보가 울렸는데 전화를 안 받으셔서요.
jaehyun[think]: ……그랬군요. 환기까지 해 두었습니까. 오히려 제가 고마워해야겠습니다.
jaehyun[calm]: 여기서 본 것은 잊어 주십시오. 때가 되면, 제 입으로 말하겠습니다.
@flag sawLethe
@goto .end_saw
# ev_summer.end
@hide all
@fx none
그날 밤, 텅 빈 엘리베이터가 자꾸 떠올랐다.
@title 가을 | 1주차
@goto .fin
# ev_summer.end_saw
@hide all
@cg off
@fx none
그날 밤, 푸른빛이 자꾸 눈앞에 아른거렸다.
@title 가을 | 1주차
# ev_summer.fin
// ======================================================= 가을 이벤트
# ev_autumn
@bg conference_hall
@bgm tension
@title 가을 | 국제 생명과학 학회
10월. 국제 생명과학 학회. 루멘 연구실 대표로 내가 포스터 발표를 맡게 되었다.
@show jaehyun n left
jaehyun[calm]: 긴장할 필요 없습니다. {n} 씨가 직접 한 실험이니까, 누구보다 잘 알고 있을 겁니다.
@hide all
@if research>=50 -> .good
@goto .ok
# ev_autumn.good
@fx sparkle
발표가 시작되자 포스터 앞에 사람이 몰려들었다. 질문이 끊이지 않았다.
「심사위원」: 데이터가 아주 깔끔하네요. 이건 내년에 꼭 논문으로 보고 싶습니다.
@+ research+6 stress-5
@flag posterAward
@goto .stranger
# ev_autumn.ok
발표는 무난하게 끝났다. 몇 개의 질문에 버벅이긴 했지만, 그래도 끝까지 해냈다.
@+ research+3 stress+5
@goto .stranger
# ev_autumn.stranger
@fx none
발표가 끝나고 정리하는데, 말끔한 정장 차림의 남자가 다가왔다.
「정장의 남자」: 인상적인 발표였습니다. 저는 바이오 투자사 쪽 사람인데요.
「정장의 남자」: 원본 데이터를 USB로 조금만 주실 수 있을까요? 검토해 보고 연구비를 지원하고 싶어서요. 교수님껜 제가 따로 말씀드리죠.
나: (연구비… 하지만 원본 데이터를 외부에?)
> "죄송하지만, 교수님 허락 없이는 안 됩니다." -> .refuse | ethics+1 jaehyun+2
> (연구비가 생기면 다들 좋아하겠지) USB를 건넨다 -> .give | flag:leak dark+1
# ev_autumn.refuse
「정장의 남자」: …그렇군요. 그럼 조건만이라도 들어 보시죠. 비도 오는데, 제 차에서 5분만 어떻습니까.
> 연구비 이야기라면야. 차에 탄다 -> die_k08
> "여기 로비에서 말씀하세요. 교수님도 모셔 올게요." -> .lobby
# ev_autumn.lobby
교수님을 부르겠다는 말에, 남자의 표정이 순간 굳었다.
「정장의 남자」: …아닙니다. 다음에 뵙죠.
남자는 웃었지만, 눈은 웃고 있지 않았다. 건네받은 명함에는 회사 이름이 없었다.
@goto .cryo
# ev_autumn.give
「정장의 남자」: 현명한 판단입니다. 곧 좋은 소식 드리죠.
남자가 사라지고 나서야, 명함에 회사 이름이 없다는 걸 알았다.
@+ stress+8
@goto .cryo
# ev_autumn.cryo
@bg cryo_biobank
@bgm tension
@fx alarm
@se alarm
학회에서 돌아온 다음 날 새벽. 연구실 단체방에 메시지가 쏟아졌다.
「단체방」: [긴급] 바이오뱅크 -80도 냉동고 3번 정지. 내부 온도 상승 중.
@cg e13
바이오뱅크로 달려가니, 도윤과 채린 선배가 비상 제어반에 매달려 있었다. 냉동고 문틈으로 하얀 김이 새어 나왔다.
chaerin[ser]: 압축기가 완전히 죽었어. 재가동 안 돼!
doyun[shock]: 지금 -52도. 이대로면 30분 안에 시료 전부 못 써.
뒤따라 서연이 숨을 헐떡이며 뛰어 들어왔다.
@cg off
@show doyun ser left
@show seoyeon worry right
seoyeon[cry]: 여기 환자분들이 기증해 주신 조직이 다 들어 있어… 다시는 못 구하는 것들인데…
doyun[ser]: 예비 냉동고는 한 대뿐이야. 다 못 옮겨. 뭘 먼저 옮길지 정해야 해.
> 환자 기증 시료부터! 다시 구할 수 없어. -> .patient | ethics+2 seoyeon+2
> 우리 연구실 핵심 세포주부터! 연구가 멈추면 안 돼. -> .ours | research+4 doyun+1
> 드라이아이스 주문하고, 시료를 나눠서 다 살리자. -> .both | doyun+2 seoyeon+2 stress+6
# ev_autumn.patient
seoyeon[nod]: …응. 그게 맞아. 이분들은 다시 못 만나.
doyun[nod]: 알았어. 박스 번호 불러 줘. 내가 옮길게.
세포주 몇 개를 잃었지만, 기증 시료는 하나도 잃지 않았다.
@goto .cryo_end
# ev_autumn.ours
doyun[nod]: 합리적이야. 세포주 없으면 1년치 연구가 날아가.
seoyeon[sad]: …그렇지. 응, 알겠어.
연구는 지켰다. 하지만 서연의 눈가가 오래도록 빨갰다.
@+ seoyeon-1
@goto .cryo_end
# ev_autumn.both
doyun[sur]: …무모해. 근데 해 볼 만해.
seoyeon[happy]: 내가 드라이아이스 주문할게! 학교 앞 업체가 24시간이야!
30분 뒤, 드라이아이스 200킬로그램이 도착했다. 밀폐된 바이오뱅크 바닥으로 하얀 연기가 가라앉기 시작했다.
seoyeon[worry]: 문을 열어 두면 냉기가 다 빠져나가는데… 어떡하지?
> 환기 팬을 켜고 문을 열어 둔 채, 10분씩 교대로 옮긴다 -> .both_ok
> 냉기를 지켜야 해. 문을 닫고 한 번에 끝낸다 -> die_k07
# ev_autumn.both_ok
나: 드라이아이스는 이산화탄소야. 문 닫으면 우리가 먼저 쓰러져. 10분마다 교대하자.
doyun[nod]: 동의. 타이머 맞출게.
세 사람은 새벽 내내 뛰어다녔다. 해가 뜰 무렵, 거의 모든 시료가 무사했다.
@goto .cryo_end
# ev_autumn.cryo_end
@hide all
@fx none
@bgm mystery
@bg lab_night
그날 밤. 녹초가 된 몸으로 연구실에 짐을 가지러 왔다.
교수님 방에 불이 켜져 있었다. 문틈으로, 모니터 화면이 보였다.
@cg d02
「데이터 영구 삭제 중… 87%」. 폴더 이름은 「LETHE_trial_01」.
교수님은 미동도 없이 화면을 바라보고 있었다. 화가 난 게 아니라, 무언가를 견디는 얼굴이었다.
> 문을 두드리고 묻는다. "교수님, 그 데이터…" -> .ask | jaehyun+2 ethics+1
> 휴대폰으로 화면을 몰래 찍는다 -> .photo | secret+1 dark+1
> 조용히 돌아선다 -> .leave
# ev_autumn.ask
@cg off
@show jaehyun sur center
jaehyun[ser]: …{n} 씨. 아직 안 갔습니까.
jaehyun[think]: 이건… 실패한 실험의 기록입니다. 남겨 두면, 누군가 같은 실수를 할까 봐.
나: 실패도 기록하라고 하신 건 교수님이에요. 「정직한 데이터」라고.
jaehyun[sad]: ……
jaehyun[calm]: 맞는 말입니다. 삭제는 멈추겠습니다. …고맙습니다. 오늘은 그만 들어가세요.
@flag stoppedDelete
@+ secret+1
@goto .end
# ev_autumn.photo
찰칵. 소리를 죽였는데도 심장이 쿵쾅거렸다.
사진 속 파일 목록에는 「지원자 1명 — 기억 소실. 시험 중단」이라는 줄이 있었다.
@cg off
@goto .end
# ev_autumn.leave
@cg off
나: (모르는 게 나은 일도 있겠지.)
@goto .end
# ev_autumn.end
@hide all
@title 겨울 | 1주차

// ======================================================= 겨울 이벤트
# ev_winter
@bg lab_night
@fx snow
@bgm winter
@title 겨울 | 한 해의 끝
12월의 마지막 주. 며칠째 눈이 내리고 있다. 송년의 밤까지 이제 사흘.
@if flag.leak && doyun>=12 -> .leakfix
@if flag.leak -> .leakhint
@goto .ethics
# ev_winter.leakhint
메일함에 낯선 알림이 하나 와 있었다. 「귀하의 데이터와 유사한 특허가 출원되었습니다.」
나: (스팸이겠지. …그런데 왜 이렇게 손이 차가울까.)
@goto .ethics
# ev_winter.leakfix
@show doyun ser center
doyun[ser]: {n}. 이거 봐. 해외 사이트에 올라온 특허 출원서야.
doyun[angry]: 네 포스터 데이터랑 거의 똑같아. …학회에서 누구한테 데이터 줬어?
나: …투자사라는 사람한테, USB를.
doyun[think]: 출원일이 아직 확정 전이야. 지금 교수님한테 말하고 학회에 선행 기록 제출하면 막을 수 있어. 같이 가자.
@+ doyun+3 !flag:leak ethics+1
나: (도윤이 아니었으면… 모든 걸 잃을 뻔했다.)
@hide all
@goto .ethics
# ev_winter.ethics
@bg lab_day
@fx none
@bgm tension
연구실 미팅. 교수님이 무거운 표정으로 입을 열었다.
@cg e06
jaehyun[ser]: 다음 과제 방향을 정해야 합니다. 기업에서 공동연구 제안이 들어왔습니다. 연구비는 세 배입니다.
jaehyun: 다만 조건이 있습니다. 환자 기증 시료 데이터를, 동의 범위를 넘어 상업적으로 쓰겠다는 겁니다.
doyun[cold]: 동의서 문구를 넓게 해석하면 법적으로 문제는 없어요. 그 돈이면 장비를 전부 바꿀 수 있습니다.
seoyeon[angry]: 법이 문제가 아니잖아! 그분들은 「연구에 써 달라」고 했지, 팔아 달라고 한 적 없어!
노을에 붉게 물든 연구실이 둘로 갈라졌다. 모두의 시선이 나에게 향했다.
> 서연의 편. 기증자와의 약속이 먼저다. -> .ethic | seoyeon+3 ethics+2 doyun-1
> 도윤의 편. 연구가 살아야 더 많은 사람을 돕는다. -> .money | doyun+3 research+4 seoyeon-1
> 기증자에게 다시 동의를 구하자고 제안한다. -> .consent | seoyeon+2 doyun+2 jaehyun+2 ethics+1
# ev_winter.ethic
jaehyun[nod]: …알겠습니다. 제안은 거절하겠습니다.
doyun[sad]: ……네 말이 맞아. 나는 숫자만 봤어.
@goto .blackout
# ev_winter.money
jaehyun[think]: 연구비는 분명 필요합니다. 법무팀 검토를 거쳐 진행하죠.
seoyeon[sad]: …너까지 그렇게 생각할 줄은 몰랐어.
@goto .blackout
# ev_winter.consent
jaehyun[smile]: …번거롭지만 가장 정직한 방법이군요. 그렇게 하겠습니다.
seoyeon[happy]: {n아}, 대단해!
doyun[nod]: …그 방법이 있었네.
@goto .blackout
# ev_winter.blackout
@cg off
@hide all
@bg lab_night
@bgm none
그날 밤, 혼자 남아 실험을 정리하던 중이었다.
@se power
@fx dark
툭— 모든 불이 꺼졌다. 정전이다.
@se alarm
@fx alarm
@bgm tension
「안내 방송」: 연구동 전력 이상. 생물안전 3등급 구역 자동 격리를 시작합니다.
@cg d04
비상등만 붉게 깜빡이는 복도 끝에, 손전등을 든 도윤이 서 있었다.
doyun[ser]: {n}! 다친 데 없어?
doyun[shock]: 서연이가 아직 BSL-3 실험실 안에 있어. 격리 문이 닫혔어.
@cg d01
에어록의 두꺼운 유리문 너머로, 서연이 손바닥을 대고 있었다.
seoyeon[cry]: {n아}… 문이 안 열려… 배양 중이던 바이러스 시료 때문에 자동으로 잠겼나 봐…
나: (안은 위험할 수도 있다. 하지만 서연이 저기 혼자—)
> 비상 레버를 당겨 강제로 문을 연다! -> .force
> 서연을 안심시키고, 매뉴얼대로 비상 전원 복구를 기다린다. -> .wait | seoyeon+2
> [doyun>=12] 도윤과 함께 수동 감압 절차를 진행한다. -> .doyun | doyun+3 seoyeon+2
# ev_winter.force
@se slap
doyun[shock]: 멈춰! 압력이 아직—!
레버를 당기자, 쉬익— 압력이 빠지는 소리와 함께 문이 열렸다.
그리고 귀가 찢어질 듯한 경보음. 「오염 경보. 오염 경보. 구역 전체 봉쇄.」
@cg off
@goto end_b01
# ev_winter.wait
나: 서연아, 내 목소리 들려? 지금은 그 안이 제일 안전해. 문은 바이러스가 못 나오게 잠긴 거야.
나: 숨 천천히 쉬어. 같이 숫자 세자. 하나, 둘…
seoyeon[cry]: …하나, 둘, 셋… {n아}, 나 어지러워. 공기가 모자란 것 같아…
> 소화기로 유리문을 깨서 꺼낸다! -> die_k09
> "계기판의 초록불 보여? 공조기는 비상 전원으로 돌고 있어. 겁이 나서 그래." -> .wait2 | seoyeon+1
# ev_winter.wait2
seoyeon[worry]: …초록불. 응, 보여. …정말이네. 숨 쉴 수 있어.
15분 뒤, 비상 전원이 들어오고 절차에 따라 문이 열렸다. 서연은 무사했다.
@cg off
@show seoyeon cry center
seoyeon[cry,tear]: 무서웠어… 근데 네 목소리가 계속 들려서… 버틸 수 있었어.
@goto .vault
# ev_winter.doyun
doyun[ser]: 감압 밸브는 내가 잡을게. 너는 1단계 문. 2단계는 압력계가 0이 될 때까지 절대 열면 안 돼.
1단계 문이 열렸다. 유리 너머의 서연이 비틀거리며 벽을 짚었다. 압력계 바늘은 아직 한참 남아 있었다.
> 도윤의 신호를 끝까지 기다린다 -> .doyun_ok
> 서연이가 쓰러지겠어! 2단계 문까지 지금 연다 -> die_k15
# ev_winter.doyun_ok
doyun: 아직… 아직이야. 셋, 둘, 하나— 지금.
두 사람의 손이 정확히 맞물렸다. 쉬익, 하는 소리와 함께 압력이 맞춰지고 문이 열렸다.
@cg off
@show seoyeon cry left
@show doyun n right
seoyeon[cry,tear]: 도윤아, {n아}…!
doyun[shy]: …우리 팀, 꽤 괜찮네.
@goto .vault
# ev_winter.vault
@hide all
@fx dark
@bgm mystery
정전의 혼란이 수습될 무렵. 엘리베이터 패널에 다시, B3 불빛이 깜빡였다.
@if secret>=2 -> .vault_choice
나: (…내가 알 필요 없는 일이겠지.)
@goto .party
# ev_winter.vault_choice
보안 시스템이 꺼진 지금이라면… LETHE 금고에 들어갈 수 있다.
> B3 금고로 내려간다 -> .vault_in | flag:vaultOpen secret+1
> 그만두자. 이건 교수님의 일이다. -> .party
# ev_winter.vault_in
@bg cryo_biobank
@se door
<<flag.sawLethe?푸른 보관함은 여름에 본 그 자리에 있었다.||안쪽에서 홀로 푸른빛을 내는 보관함이 보였다. 「PROJECT LETHE」.>> 옆 단말기에 비상 전원으로 화면이 켜져 있었다.
「LETHE 보안 프로토콜 — 비인가 접근 감지」
화면에는 두 개의 버튼이 떠 있었다. 「연구 일지 열람」과, 붉은색의 「전체 초기화」.
> 연구 일지를 열람한다 -> .log | secret+1
> 「전체 초기화」를 누른다. 이 위험한 연구를 지워야 해. -> .wipe
# ev_winter.wipe
@se alarm
@fx redflash
버튼을 누르는 순간, 천장에서 하얀 안개가 쏟아져 내렸다.
「초기화 프로토콜: 구역 내 인원 단기 기억 소거 에어로졸 살포.」
나: 기억… 소거…?
의식이 하얗게 번져 갔다.
@goto end_b05
# ev_winter.log
@bgm sad
일지의 첫 장에는, 교수님의 글씨로 이렇게 적혀 있었다.
「동생이 나를 알아보지 못한 지 3년. 기억을 지우는 단백질을 거꾸로 쓰면, 기억을 되살릴 수 있을지도 모른다.」
「첫 임상에서 지원자 한 명이 하루치 기억을 잃었다. 실험을 중단했다. 이건 내가 평생 짊어질 죄다.」
나: (그래서 데이터를 지우려 했던 거구나. 같은 실수를 누군가 반복하지 않도록…)
나: (그리고 이 보관함은, 아직 포기하지 못한 마음.)
@flag readLog
일지를 덮자, 보관함의 잠금이 풀려 있는 것이 눈에 들어왔다. 푸른 바이알 하나가 영하 196도의 김 속에서 빛나고 있었다.
> 아무것도 건드리지 않고 조용히 올라간다 -> .party
> 바이알을 꺼내 직접 확인해 본다 -> die_k10
> [deaths>=5] 일지 맨 뒤에 붙은 「지원자 명단」을 넘겨 본다 -> end_h02
# ev_winter.party
@hide all
@cg off
@fx snow
@bg rooftop_night
@bgm night
@title 송년의 밤
12월 31일. 연구실 송년회가 끝나고, 사람들은 하나둘 연구동 옥상으로 올라갔다.
멀리 도시의 불빛 위로 눈이 내리고 있었다. 자정까지 10분.
@if flag.leak -> .fate_leak
@if flag.mutant -> .fate_mutant
@if flag.vial -> .fate_vial
@if flag.cage -> .fate_cage
@if stress>=90 -> burnout
@call final_msgs
누구에게 다가갈까? 이 한 해의 끝을, 누구와 맞이하고 싶은지.
> [flag.loveSeoyeon || (seoyeon>=14 && !lover && !flag.noSeoyeon)] 서연에게 다가간다 -> final_go | flag:final_seoyeon
> [flag.loveDoyun || (doyun>=14 && !lover && !flag.noDoyun)] 도윤에게 다가간다 -> final_go | flag:final_doyun
> [flag.loveChaerin || (flag.savedChaerin && !lover)] 채린 선배가 기다리는 테라스로 간다 -> final_go | flag:final_chaerin
> [flag.loveSua || (flag.savedSua && !lover)] 수아가 기다리는 온실로 간다 -> final_go | flag:final_sua
> [flag.loveSiwoo] 시우 선배에게 다가간다 -> final_go | flag:final_siwoo
> [flag.loveJaehyun] 교수님께 다가간다 -> final_go | flag:final_jaehyun
> [flag.readLog && flag.jaeRight && flag.bro] 교수님께 말한다. "재윤 씨를 만나러 가요." -> end_h01
> [flag.cat && tier.chaerin>=1 && tier.sua>=1 && tier.siwoo>=1] 어디선가 들린 「야옹」 소리를 따라간다 -> end_h03
> 모두가 모인 곳으로 간다 -> final_go | flag:final_all
> 혼자 난간 앞에 서서 하늘을 본다 -> final_go | flag:final_alone
# ev_winter.fate_leak
그때 휴대폰이 울렸다. 모르는 번호의 해외 뉴스 링크. 제목을 읽는 순간, 손끝이 차갑게 식었다.
나: 이 그래프… 내 거잖아.
학회에서 건넨 USB. 회사 이름이 없던 명함. 모든 것이 한 줄로 이어졌다.
@goto end_b02
# ev_winter.fate_mutant
그때, 뒷산 쪽 하늘이 푸르게 물들었다. 불꽃놀이가 아니었다.
@show sua cry center
sua[cry,tear]: 선배… 저거, 우리가 심은 거예요. 우리가 옮겨 심은 그 덩굴이에요…
@goto end_b06
# ev_winter.fate_vial
휴대폰에 채린 선배의 메시지가 떴다. 「클린룸으로 와. 드디어 완성했어. 우리 거야.」
가지 않을 수 없었다. 그 첫 번째 바이알을 함께 받아 든 사람이, 바로 나였으니까.
@goto end_b04
# ev_winter.fate_cage
주머니 속에서 새 열쇠가 차갑게 만져졌다. 약속한 시간이었다.
사람들의 웃음소리를 뒤로하고, 나는 혼자 B3로 내려가는 엘리베이터를 탔다.
@goto end_b03

# final_msgs
// 자정 전, 약속을 건네는 사람
@if flag.loveSeoyeon || (seoyeon>=14 && !lover && !flag.noSeoyeon) -> .s
@goto .d
# final_msgs.s
@show seoyeon shy left c
seoyeon[shy]: {n아}! 자정 되기 전에, 잠깐 얘기할 수 있어?
@hide seoyeon
@goto .d
# final_msgs.d
@if flag.loveDoyun || (doyun>=14 && !lover && !flag.noDoyun) -> .d2
@return
# final_msgs.d2
@show doyun n right c
doyun[shy]: …{n}. 자정에 할 말 있어. 도망가지 마.
@hide doyun
@return

# final_go
@if flag.final_seoyeon -> .seoyeon
@if flag.final_doyun -> .doyun
@if flag.final_chaerin -> .chaerin
@if flag.final_sua -> .sua
@if flag.final_siwoo -> .siwoo
@if flag.final_jaehyun -> .jaehyun
@if flag.final_all -> .all
@flag final alone
@resolve
# final_go.seoyeon
@flag final seoyeon
@resolve
# final_go.doyun
@flag final doyun
@resolve
# final_go.chaerin
@flag final chaerin
@resolve
# final_go.sua
@flag final sua
@resolve
# final_go.siwoo
@flag final siwoo
@resolve
# final_go.jaehyun
@flag final jaehyun
@resolve
# final_go.all
@flag final all
@resolve

// ======================================================= 번아웃
# burnout
@hide all
@bgm sad
@fx none
@bg lab_night
머리가 멍했다. 몇 주째 4시간 이상 자 본 적이 없다.
화면의 글자가 번지고, 손이 떨렸다. 피펫을 쥐는 것조차 힘들었다.
나: (조금만… 조금만 더 하면…)
@goto end_n09

// ======================================================= 자유 행동: 연구 몰두
# act_study1
@bg lab_day
@bgm daily
하루 종일 PCR 기계 앞을 지켰다. 밴드가 선명하게 떴다.
나: 됐다…! 드디어 원하는 크기!
@se chime
내일 쓸 배지를 꺼내려는데, 고압멸균기가 막 「완료」를 알렸다. 압력계 바늘은 아직 내려오는 중이다.
> 압력이 0이 될 때까지 기다렸다 연다 -> .ok
> 완료라잖아. 바로 뚜껑을 연다 -> die_k14
# act_study1.ok
10분 뒤, 바늘이 0을 가리켰다. 뚜껑을 열자 더운 김이 얌전히 흘러나왔다.
@+ research+9 stress+11
# act_study2
@bg lab_night
@bgm night
밤 11시. 웨스턴 블롯 결과를 기다리며 논문 세 편을 읽었다.
목이 마르다. 시약 냉장고 안에 물처럼 투명한 병이 하나 보인다. 이름표는 없다.
> 누가 넣어 둔 생수겠지. 한 모금 마신다 -> die_k05
> 복도 끝 자판기까지 다녀온다 -> .go
# act_study2.go
실험실 냉장고에 마실 것을 두지 않는 건, 교육 첫날 배운 규칙이다. 나는 자판기로 향했다.
@if doyun>=10 -> .d
@+ research+8 stress+12
@goto .end
# act_study2.d
@show doyun n center
doyun: …아직 안 갔어? (캔커피를 내려놓으며) 이거 마셔. 블롯은 내가 봐 줄게.
@+ research+8 stress+8 doyun+1
# act_study2.end
# act_study3
@bg cleanroom_cell_culture
@bgm daily
세포를 새 접시로 옮기고 현미경으로 상태를 확인했다. 오늘따라 세포들이 반짝반짝 건강하다.
기구를 소독하던 알코올램프의 불꽃이 작아졌다. 연료가 거의 바닥이다.
> 뚜껑을 덮어 불을 끄고, 식힌 다음 채운다 -> .ok
> 불꽃이 약할 때 얼른 에탄올을 붓는다 -> die_k04
# act_study3.ok
나: (급할수록 순서대로. 불부터 끄고.)
@+ research+8 stress+10
# act_study4
@bg lab_sunset
@bgm daily
데이터를 정리하다가, 그동안 놓쳤던 패턴 하나를 발견했다.
나: 이거… 다음 실험 설계를 완전히 바꿀 수 있겠는데?
@if jaehyun>=10 -> .j
@+ research+10 stress+11
@goto .end
# act_study4.j
@show jaehyun n center
jaehyun[smile]: 흥미로운 발견이군요. 그 그래프, 내일 미팅 때 다 같이 봅시다.
@+ research+11 stress+9 jaehyun+1
# act_study4.end

// ======================================================= 자유 행동: 휴식
# act_rest1
@bg campus
@bgm spring
캠퍼스를 천천히 걸었다. {season:흩날리는 꽃잎이 어깨에 내려앉았다.|매미 소리와 짙은 나무 그늘이 시원하다.|발밑에서 낙엽이 바스락거린다.|눈 덮인 길에 첫 발자국을 남겼다.} 실험 생각을 잠시 내려놓았다.
@+ stress-20
# act_rest2
@bg cafeteria_lounge
@bgm daily
라운지 소파에서 낮잠을 잤다. 눈을 뜨니 누군가 담요를 덮어 주고 갔다.
@if siwoo>=8 -> .s
@+ stress-22
@goto .end
# act_rest2.s
담요 위에 포스트잇이 붙어 있다. 「푹 자. 푸딩은 양보 못 함 — 시우」
@+ stress-22 siwoo+1
# act_rest2.end
# act_rest3
@bg greenhouse
@bgm spring
온실 구석 의자에 앉아 멍하니 초록을 바라봤다. 흙냄새가 좋다.
@if sua>=8 -> .s
@+ stress-20
@goto .end
# act_rest3.s
@show sua happy center
sua[happy]: 선배, 여기서 쉬고 계셨어요? 이거, 제가 키운 허브로 만든 차예요!
@+ stress-24 sua+1
# act_rest3.end
# act_rest4
@bg rooftop_night
@bgm night
@fx night
옥상에서 별을 봤다. 연구동 불빛이 아래에서 반짝인다.
나: (내가 이 연구실에 있구나. 생각보다 좋은 곳이야.)
@+ stress-20
@fx none
`;
