// 엔딩 23종
export default String.raw`
# end_n01
@bgm romance
@fx snow
@show seoyeon shy center c
seoyeon[shy]: {n아}! 여기!
자정까지 10초. 서연이 내 손을 꼭 잡았다.
seoyeon[love]: 셋, 둘, 하나… 새해 복 많이 받아. 올해도, 내년에도, 그 다음 해에도 잘 부탁해.
@if flag.seoyeonWait -> .wait
@if flag.seoyeonStay -> .stay
@goto .after

# end_n01.wait
seoyeon[smile]: 보스턴 가더라도, 매일 영상통화 할 거야. 시차 따위 무시할 거야.
봄이 되자 서연은 보스턴으로 떠났고, 약속대로 하루도 빠짐없이 전화가 왔다.
@goto .after

# end_n01.stay
seoyeon[smile]: 보스턴 제안은 1년 미뤘어. 너랑 이 연구실에서 1년 더 있고 싶어서.
@goto .after
# end_n01.after
@fx none
@hide all
@cg n01
@fx sparkle
다시 돌아온 봄. 꽃이 가득한 온실에서, 서연이 두 손을 활짝 벌렸다.
seoyeon[love]: 형광 단백질 논문, 표지 논문이 됐어! 감사의 글 마지막 줄 봤어? 네 이름 옆에 별 그려 뒀어.
같은 렌즈를 들여다보던 우리는, 이제 같은 내일을 본다.
@ending n01

# end_n05
@bgm romance
@fx snow
@show seoyeon shy center c
옥상 한쪽 구석, 다른 사람들 눈을 피해 서연이 다가왔다.
seoyeon[shy]: (속삭이며) 쉿. 도윤이가 이쪽 봐.
@fx none
@hide all
@cg n05
<<flag.seoyeonWait?보스턴에서 돌아온 뒤에도, 우리의 비밀은 계속되었다.||그 뒤로 1년. 우리는 아무에게도 들키지 않았다.>>
모두가 퇴근한 노을 진 실험실. 턱을 괸 서연이 웃으며 노트를 내밀었다.
seoyeon[love]: 오늘 별 몇 개 그렸게?
나: 다섯 개.
seoyeon[shy]: 틀렸어. 여섯 개야.
연구실 모두가 사실은 다 알고 있었다는 건, 졸업식 날에야 알게 되었다.
시우 선배가 웃으며 말했다. 「너희 둘 실험 노트, 별이 은하수던데.」
@ending n05

# end_n07
@fx snow
@bgm sad
@if flag.noSeoyeon -> .air
@show seoyeon shy center c
seoyeon[shy]: 와 줬네. 있잖아, 나… 봄에 보스턴으로 가. 2년짜리 교환 연구원이야.
<<flag.seoyeonWait?기다리겠다고 했던 말이 목 끝까지 올라왔지만, 그 말이 무슨 뜻이었는지는 끝내 꺼내지 못했다.||하고 싶은 말이 목 끝까지 차올랐지만, 자정의 함성에 묻혀 버렸다.>>
# end_n07.air
@hide all
@fx none
@cg n07
이듬해 3월, 비 내리는 공항. 서연은 캐리어를 끌고 출국장 앞에 섰다.
seoyeon[smile]: 고마웠어, {n아}. 네가 있어서 이 연구실이 좋았어.
<<flag.noSeoyeon?서연은 잠시 망설이다 환하게 웃었다. 「좋은 동기로 남아 줘서, 그것도 고마워.」||「…있잖아. 우리 둘 중 하나라도 조금만 더 용기를 냈더라면, 뭔가 달랐을까?」>>
대답 대신 손을 흔들었다. 서연도 웃으며 손을 흔들었다.
몇 달 뒤 도착한 편지에는 보스턴의 벚꽃 사진이 들어 있었다. 「우리 연구동 앞 벚꽃이 더 예뻤어. 돌아가면 같이 보자.」
@ending n07

# end_n02
@bgm romance
@fx snow
@show doyun shy center c
doyun[shy]: …왔네. 도망 안 갔구나.
doyun: 자정까지 5초. …4, 3.
doyun[shy,heart]: 좋아해. 처음 늦게 온 날부터. 2분 지각한 거, 사실 기억하고 싶어서 일부러 말한 거야.
그날 밤, 우리는 배양실에서 30분마다 울리는 알람을 번갈아 껐다. 새벽의 커피는 설탕 두 개.
@fx none
@hide all
@cg n02
@fx sparkle
<<flag.doyunStay?그는 독일행을 1년 미뤘고, 이듬해 우리는 함께 떠났다.||그는 약속대로 빨리 끝내고 돌아왔다. 그리고 다음 연구는, 둘이 함께 떠났다.>> 산 위의 천문대가 보이는 연구소 테라스.
doyun[smile]: 별 보러 나오자는 말, 이제 핑계 없이 해도 되지?
내성균을 이기는 새 치료법 논문에는 두 사람의 이름이 나란히 실렸다.
그가 손을 내밀었다. 차가운 줄만 알았던 그 손의 온도는, 사실 37도였다.
@ending n02

# end_n08
@fx snow
@bgm sad
@if flag.noDoyun -> .fall
@show doyun shy center c
doyun[shy]: …나, 내년 가을에 독일로 가. 그 말 하려고.
doyun[think]: 그리고 하나 더 있었는데… 아니야. 새해 복 많이 받아.
# end_n08.fall
@hide all
@fx leaves
@cg n08
다음 해 가을. 낙엽이 깔린 캠퍼스 길에서, 도윤은 가방을 쥔 채 한참을 서 있었다.
doyun[smile]: …잘 지내. 플라스미드 밥, 부탁할게. 연구동 뒤 얼룩 고양이 이름이야.
<<flag.noDoyun?「솔직하게 말해 줘서, 나도 솔직하게 떠날 수 있어.」 그가 처음으로 편하게 웃었다.||「너한테 좀 더 일찍 솔직해졌으면 좋았을 텐데.」 그 말은 바람 소리에 섞여 작게 들렸다.>>
낙엽 위에 남은 발자국 두 줄은, 서로 다른 방향으로 이어졌다.
@ending n08

# end_n06
@bgm ending
@fx snow
@show seoyeon happy left c
@show doyun n right c
seoyeon[happy]: {n아}! 도윤아! 셋이 같이 카운트다운 하자!
doyun[smile]: …유치해. 근데 할게.
@fx none
@hide all
@cg n06
그 뒤로 우리 셋은, 루멘 연구실 역사상 최고의 팀이 되었다. 논문이 나올 때마다 케이크를 자르는 것도 전통이 되었다.
seoyeon[laugh]: 우리 셋이 사귀냐는 소문 돌던데?
doyun[cold]: …근거 없는 가설이야. 기각.
사랑이 아니어도 괜찮았다. 우리는 서로에게 최고의 파트너였으니까.
@ending n06

# end_n11
@bgm romance
@bg rooftop_night
@fx snow
@show chaerin shy center c
사람들과 떨어진 테라스 끝. 채린 선배가 기다리고 있었다.
chaerin[shy]: …시끄러운 데 싫어서. 자정에 말하는 거 너무 뻔하잖아. 그래서 1분 일찍 할래.
<<flag.savedChaerin?「그날 바이알을 버리게 해 줘서 고마워. 교수님한테 같이 가 줘서. …좋아해. 이번엔 실험 아니고, 진심이야.」||「좋아해. 이번엔 수정 없이, 초안 그대로.」>>
@fx none
@hide all
@cg n11
@fx sparkle
이듬해 겨울, 박사 학위 축하 파티. 붉은 드레스를 입은 채린 선배가 손을 내밀었다.
chaerin[smile]: 하고 싶은 거, 드디어 찾았어. 너랑 같이 연구하는 거. 그게 답이야.
그녀의 실험 노트 마지막 줄에는 「{n} — 필수 시약」이라고 적혀 있었다.
@ending n11

# end_n12
@bgm romance
@bg greenhouse_winter
@fx snow
@show sua shy center c
옥상 대신, 수아는 나를 온실로 데려갔다.
sua[shy]: 여기서 새해 맞고 싶었어요. 선배랑, {sprout}랑.
<<flag.savedSua?「그때 선배가 같이 가 주지 않았으면, 저 아직도 숨기고 있었을 거예요. 그래서 말할래요. 좋아해요, 선배.」||「꽃이 피면 고백하려고 했는데, 벌써 해 버렸네요. 헤헤.」>>
@fx none
@hide all
@cg n12
@fx petals
봄. 바다가 보이는 언덕에 꽃이 가득 피었다. 수아가 {sprout}에게서 처음 핀 하얀 꽃을 두 손에 담아 내밀었다.
sua[happy]: 이번엔 다른 약속 할래요. 소금 바람에도, 사막에서도 꽃 피우는 작물, 같이 만들어요!
매일 물을 주던 마음이, 드디어 꽃을 피웠다.
@ending n12

# end_n13
@bgm romance
@fx snow
@show siwoo shy center c
siwoo[shy]: 오, 왔어? …자정에 맞춰서 푸딩 뚜껑 같이 열자. 그게 내 계획이야.
siwoo[laugh]: 유치하지? 근데 진심이야.
@fx none
@hide all
@cg n13
@fx hearts
2년 뒤, 시골 보건소의 노을 지는 테라스. 「15분이면 결과가 나오는 진단 키트」 시범 사업 첫날이 끝났다.
siwoo[happy]: 오늘 온 할머니가 뭐랬는지 알아? 「총각, 웃는 게 약이네」 래.
siwoo[smile]: …있잖아. 이 키트 이름, 「달콤한 처방전」 어때? 자, 손. 앞으로도 같이 가자.
농담 뒤에 숨겨 두었던 그의 진심은, 생각보다 훨씬 달았다.
@ending n13

# end_n14
@bgm romance
@fx snow
@show jaehyun gentle center c
옥상 끝, 교수님이 조용히 눈을 맞고 있었다.
jaehyun[gentle]: …약속을 기억하고 있습니다. 그러니 오늘은, 새해 인사만 하죠.
jaehyun[smile]: 새해 복 많이 받으세요. 좋은 연구자가 되십시오.
2년 뒤, 나는 졸업했고 다른 대학의 연구원이 되었다. 이제 그는 나의 지도교수가 아니라, 같은 학회의 동료였다.
@fx none
@hide all
@cg n14
비 내리는 저녁. 공동 논문을 다듬던 그가 펜을 내려놓고 손을 내밀었다.
jaehyun[gentle]: {n}.
처음으로, 「씨」를 붙이지 않은 이름이었다.
jaehyun[smile]: 오래 기다렸습니다. 이제 이 마음에 이름을 붙여도 되겠습니까.
LETHE 연구는 윤리위원회의 승인을 받아 공개 연구로 다시 시작되었다. 첫 논문의 저자 칸에는 두 사람의 이름이 나란히 있었다.
@ending n14

# end_n15
@bgm ending
@fx snow
@show seoyeon happy far_left c
@show doyun n l2 c
@show siwoo laugh center c
@show sua happy r2 c
@show chaerin shy far_right c
siwoo[laugh]: 자, 다들 모여! 카운트다운 간다!
sua[love]: 열! 아홉! 여덟!
chaerin[shy]: …시끄러워. 일곱.
doyun[smile]: 여섯.
seoyeon[happy]: 다섯! {n아}, 이리 와!
셋, 둘, 하나—! 불꽃이 터지는 하늘 아래, 교수님까지 모두가 함께 웃었다.
@fx none
@hide all
@cg n15
@fx petals
다시 봄. 연구동 앞에서 열린 루멘 연구실 축제 날. 여섯 사람이 나란히 서고, 내가 카메라를 맞췄다.
jaehyun[smile]: …올해 루멘 연구실의 가장 큰 성과는, 논문이 아니라 여러분입니다.
sua[happy]: 선배도 빨리 와요! 타이머 10초예요!
이 연구실에서 보낸 한 해는, 어떤 논문보다 소중한 결과였다.
@ending n15

# end_n03
@bgm ending
@hide all
@fx none
@bg lab_night
자정의 옥상을 내려와, 나는 실험실로 돌아갔다. 끝내야 할 실험이 있었다.
그 뒤로 몇 년, 나는 누구보다 오래 실험실에 남았다.
그리고 12년 뒤의 10월. 새벽 4시에 걸려 온 한 통의 전화. 「스톡홀름입니다. 축하드립니다.」
@cg n03
@fx sparkle
시상식 날 밤의 축하 무대. 드레스와 턱시도를 차려입은 서연과 도윤이, 내 대신 트로피를 번쩍 들어 보였다.
seoyeon[happy]: 수상 소감에서 우리 이름 부른 거, 평생 자랑할 거야!
doyun[smile]: …데이터가 정직했으니까. 당연한 결과야.
사랑 대신 진리를 택한 {n}에게, 세상은 박수로 답했다.
@ending n03

# end_n04
@bgm ending
@hide all
@fx none
@bg lab_day
그 해 내린 결정들, 기증자와의 약속을 지킨 선택들이 하나하나 쌓여 갔다.
@cg n04
@fx sparkle
5년 뒤. 서연과 도윤이 지켜보는 배양 돔 안에서, 희귀 유전병을 고치는 단백질을 만드는 식물이 빛나기 시작했다.
첫 번째 치료제가 승인되던 날, 병원에서 한 통의 편지가 왔다. 「선생님, 저 이제 뛰어도 된대요!」
기증 시료에 담긴 이름 없는 사람들의 선의와 {n}의 연구가, 한 아이의 내일을 되찾아 주었다.
@ending n04

# end_n16
@bgm fun
@hide all
@show siwoo happy right c
@show seoyeon smile left c
siwoo[happy]: {n}! 여름에 말했던 회사, 진짜로 해 보자. 서연이도 도와주기로 했어!
seoyeon[happy]: 형광 단백질로 진단 키트 감도를 열 배 올릴 수 있대! 대표님, 출근 시간은 자율이죠?
siwoo[laugh]: 물론! 단, 푸딩은 공용 아님.
@fx none
@hide all
@cg n16
@fx sparkle
1년 뒤, 세 사람의 회사가 문을 여는 날. 서연과 시우 선배가 잔을 들었다.
「목표: 전국 보건소 1000곳. 가격: 커피 한 잔 값.」
실험실 밖에서도, 생명과학은 계속되고 있었다.
@ending n16

# end_n10
@bgm sad
@fx none
@hide all
@bg cryo_biobank
자정, 나는 다시 B3로 내려갔다. 교수님이 그곳에 있을 것 같았다.
@show jaehyun sad center
jaehyun[sad]: …역시 왔군요. 일지를 읽었겠죠.
나: 교수님 혼자 짊어지실 일이 아니에요. 실패한 기록까지, 세상에 공개해요. 그래야 아무도 같은 실수를 안 해요.
jaehyun[cry,tear]: ……3년 동안, 누군가 그 말을 해 주기를 기다렸던 것 같습니다.
@hide all
@cg n10
봉인된 금고의 문이 열렸다. 서연과 도윤이 조사팀으로 함께 들어왔다. 탱크의 불빛이 처음으로 다른 사람들의 얼굴을 비췄다.
LETHE의 모든 기록, 실패한 임상까지 전부 학계에 공개되었다. 비난도 있었다. 하지만 그보다 많은 연구자들이 손을 내밀었다.
봉인된 문 너머에는, 아무도 몰랐던 한 사람의 속죄가 있었다. 그리고 그것을 함께 들여다본 사람들이 있었다.
@ending n10

# end_n09
@bgm sad
@hide all
@bg lab_night
@fx dark
@cg n09
…눈을 떴을 때, 나는 병원 침대 위였다.
과로로 쓰러졌다고 했다. 연구실 사람들이 번갈아 문병을 왔지만, 나는 그들의 얼굴을 제대로 볼 수 없었다.
휴학계를 냈다. 실험대 위에는 끝내지 못한 실험이 그대로 남았다.
아무도 없는 실험실에, 꺼지지 않은 모니터만 깜빡였다.
…쉬는 것도 연구의 일부라는 걸, 조금만 더 일찍 알았더라면.
@ending n09

# end_b01
@bgm sad
@hide all
@fx alarm
@cg b01
생물안전 구역 전체가 봉쇄되었다. 나와 서연, 도윤은 그대로 격리 병동으로 옮겨졌다.
목숨은 건졌다. 하지만 열이 내린 뒤에도, 내 이름은 연구원 명단에서 지워져 있었다.
두꺼운 유리창 너머로 연구실 사람들이 손을 흔들었다. 그 목소리가, 점점 멀어졌다.
…그 문은, 기다렸다면 15분 뒤에 열렸을 것이다.
@ending b01

# end_b02
@bgm sad
@hide all
@bg conference_hall
@cg b02
비 내리는 이듬해 봄. 해외 학술지에 한 편의 논문이 실렸다. 내 데이터, 내 그래프, 내 아이디어.
저자 명단 어디에도 내 이름은 없었다. 그 「투자사」는 존재하지 않는 회사였다.
연구 부정 조사가 시작되었고, 오히려 데이터를 유출한 내가 조사 대상이 되었다.
{n}의 이름은, 남의 논문 감사의 글에조차 없었다.
@ending b02

# end_b03
@bgm mystery
@hide all
@fx none
@bg cryo_biobank
@cg b03
B3 안쪽에는 서재처럼 꾸민 방이 있었다. 따뜻하고, 조용하고, 필요한 모든 것이 갖춰져 있었다.
jaehyun[smile]: 출입 카드는 제가 보관하겠습니다. 잃어버리면 곤란하니까요.
교수님은 매일 따뜻한 차를 가져다주었다. 「밖은 위험합니다. 여기서는 연구만 생각하면 됩니다.」
휴대폰에는 서연과 도윤의 부재중 전화가 쌓여 갔다. 어느 날부터인가, 그것도 오지 않았다.
편안하고, 따뜻하고, 문이 잠겨 있었다.
@ending b03

# end_b04
@bgm tension
@hide all
@bg cleanroom_cell_culture
@fx redflash
@cg b04
클린룸의 불빛이 붉게 물들었다. 수십 개의 바이알, 수백 장의 기록.
chaerin[laugh]: 봐, {n}! 우리가 옳았어! 이제 아무도 우리를 무시 못 해!
그녀의 눈은 더 이상 나를 보고 있지 않았다. 숫자와, 그래프와, 증명만을 보고 있었다.
보고를 받은 대학은 연구동을 폐쇄했다. 그 날 이후 채린 선배의 소식은 들을 수 없었다.
「완벽해.」 그녀의 웃음소리만이, 텅 빈 클린룸에 메아리쳤다.
@ending b04

# end_b05
@bgm sad
@hide all
@bg lab_day
@cg b05
3월. 캠퍼스는 벚꽃으로 하얗게 덮여 있었다.
연구실 문을 열자, 다들 이상한 얼굴로 나를 바라보았다. 반가운 듯, 슬픈 듯.
@show seoyeon sad center
seoyeon[cry,tear]: {n아}…? 나야. 서연이. …기억 안 나?
나: …처음 뵙겠습니다. 오늘부터 이 연구실에 오게 된 {n}이라고 합니다.
@hide all
1년 치 기억이, 하얀 안개와 함께 사라졌다.
처음 뵙겠습니다, 라고 나는 다시 인사했다.
@ending b05

# end_b06
@bgm tension
@hide all
@bg campus_cherry_blossom
@fx petals
@cg b06
봄은 왔다. 다만, 너무 많이.
뒷산에서 시작된 푸른 덩굴은 겨울을 견디고, 3월이 되자 폭발하듯 퍼져 나갔다.
연구동이, 도서관이, 할머니 벚나무가 푸르게 빛나는 잎에 뒤덮였다.
sua[cry]: 미안해요… 미안해요… 저는 그냥, 걔가 살았으면 해서…
캠퍼스는 무기한 폐쇄되었다. 밤마다 푸른빛이, 도시 쪽으로 조금씩 번져 갔다.
@ending b06

# end_n00
@bgm ending
@hide all
@bg campus_cherry_blossom
@fx petals
2년 뒤의 3월. 학위복을 입고 벚꽃길에 섰다.
루멘 연구실에서의 날들은 바쁘고, 평범하고, 그런대로 즐거웠다.
누군가와 특별한 사이가 되지는 않았다. 엄청난 발견을 하지도 않았다.
@show siwoo smile center
siwoo[smile]: 졸업 축하해, {n}! 사진 찍자!
그래도 다 같이 찍은 졸업 사진 속, 나는 꽤 환하게 웃고 있었다.
특별한 일은 없었다. 그래도 벚꽃은 예뻤다.
@ending n00

// ======================================================= 히든 엔딩
# end_h01
@bgm romance
@hide all
@show jaehyun sur center c
나: 교수님. 재윤 씨를 만나러 가요. 오늘, 지금요.
jaehyun[sur]: …이 시간에 말입니까.
나: 일지에 적혀 있었어요. 「동생이 나를 알아보지 못한 지 3년」. 새해 첫 얼굴은, 형이어야죠.
@hide all
@fx none
@bg ward
자정이 막 지난 병실. 침대에 앉은 청년이 우리를 보고 고개를 갸웃했다.
「재윤」: 친절한 의사 선생님… 오셨네요. 그런데 왜 우세요?
@show jaehyun sad center c
jaehyun[cry,tear]: …의사가 아니라, 형입니다. 형이야, 재윤아.
나: (그날 교수님은 처음으로, 치료 대신 이야기를 했다. 밤이 샐 때까지.)
LETHE는 비밀을 버렸다. 윤리위원회, 환자 가족, 다른 나라의 연구자들까지 함께하는 공개 연구가 되었고, 여섯 해가 걸렸다.
@hide all
@cg h01
@bgm ending
@fx sparkle
여섯 해 뒤, 온실의 오후. 커피를 든 청년이 햇살 속에서 웃고 있었다.
「재윤」: 형, 또 그 얘기야? 내가 형을 의사 선생님이라고 불렀다는 거. …그건 기억 안 나. 근데 매일 와 줬다는 건, 기억나.
jaehyun[smile]: …{n} 씨. 그날 밤 문을 열어 준 사람이 누구인지, 저는 평생 잊지 않을 겁니다.
망각의 강을 거슬러 올라온 사람들이, 거기 있었다.
@ending h01

# end_h02
@bgm mystery
@fx dark
일지 맨 뒤, 접착제로 봉해 둔 한 장이 뜯겨 있었다.
「LETHE 1차 임상 — 지원자 명단」
지원자는 단 한 명이었다. 서명란의 글씨를, 나는 알고 있었다.
나: …이거, 내 글씨잖아.
@se alarm
@fx redflash
머릿속에서 무언가가 갈라졌다. 떨어지는 철근. 노란 연기. 푸른 전기 불꽃. 하얗게 얼어붙던 손끝.
나: (꿈이 아니었어. 나는 저 순간들을 전부 알고 있어.)
「일지 부록: 지원자는 하루치 기억을 잃었다. 대신, 앞으로 일어날 일을 뇌가 스스로 계산해 보는 부작용이 나타났다.」
「지원자는 위험한 선택 앞에서, 그 선택이 가져올 죽음을 실제처럼 겪고 돌아온다. 본인은 꿈으로 여긴다.」
@hide all
@cg h02
@bgm ending
그동안의 죽음들이 조각난 거울처럼 나를 둘러쌌다. 모두 내가 갈 뻔했던 길이었다.
죽었던 게 아니다. 죽지 않으려고, 수없이 미리 살아 본 것이다.
@show jaehyun sad center
jaehyun[sad]: …{n} 씨가 연구실에 합격했을 때, 심장이 멎는 줄 알았습니다. 저를 잊은 채로, 다시 와 준 겁니다.
나: 괜찮아요. 덕분에 여기까지 살아서 왔으니까요. 이제 이 기록을, 다른 사람을 살리는 데 써요.
내가 겪은 모든 「사망 기록」은 훗날, 세계에서 가장 많이 쓰이는 연구실 안전 교본의 첫 장이 되었다.
그 책의 머리말은 이렇게 시작한다. 「이 책의 저자는 이 사고들로 전부 죽어 보았다.」
@ending h02

# end_h03
@bgm fun
@hide all
@fx snow
「야옹.」
눈 쌓인 옥상 문 앞에, 얼룩 고양이 한 마리가 앉아 있었다. 입에는 웬 출입증을 물고.
나: 플라스미드…? 너 그거 어디서 났어?
고양이는 따라오라는 듯 꼬리를 세우고 계단을 내려갔다. 4층, 우리 연구실 앞에서 멈춰 섰다.
@bg lab_night
@fx none
@show siwoo sur left
siwoo[shock]: 잠깐, 그 고양이! 내 푸딩 도둑! 수아가 아니었어?!
@show sua pout right
sua[pout]: 그러니까 저는 진짜 한 입만 먹었다니까요!
@show chaerin shy center
chaerin[flust]: …내 크림빵이 자꾸 없어진 것도. 아니, 난 크림빵 같은 거 안 먹지만.
@hide all
@show doyun sad center
doyun[shy,dots]: …미안. 추워 보여서, 매일 밤 배양실 옆방에 들였어. 간식은… 내가 안 줬는데 어디서 나나 했지.
@hide all
@cg h03
@bgm ending
@fx petals
봄. 루멘 연구실에 정식 연구원이 한 명 늘었다. 출입증 이름은 「플라스미드」, 직책은 「수석 낮잠 연구원」.
seoyeon[happy]: 회의 안건 1번, 푸딩 보관함 자물쇠! 2번, 연구원님 간식 예산!
교수님은 서류를 한참 보더니 말없이 도장을 찍었다. 의견란에는 단 한 줄. 「데이터가 정직해 보임.」
누구와 특별한 사이가 되었는지는 잘 모르겠다. 하지만 아침마다 내 의자에는, 언제나 먼저 온 누군가가 앉아 있다.
@ending h03
`;
