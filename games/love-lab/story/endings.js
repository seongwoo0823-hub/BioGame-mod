// 엔딩 23종
export default String.raw`
# end_n01
@bgm romance
@fx snow
@show seoyeon shy center c
seoyeon[shy]: {n아}! 여기!
자정까지 10초. 서연이 내 손을 꼭 잡았다.
seoyeon[love]: 셋, 둘, 하나…
@fx sparkle
@hide all
@cg n01
seoyeon[love]: 새해 복 많이 받아. 그리고… 올해도, 내년에도, 그 다음 해에도 잘 부탁해.
@if flag.seoyeonWait -> .wait
@if flag.seoyeonStay -> .stay
@goto .after
# end_n01.wait
seoyeon[smile]: 보스턴 가더라도, 매일 영상통화 할 거야. 시차 따위 무시할 거야.
@goto .after
# end_n01.stay
seoyeon[smile]: 보스턴 제안은 1년 미뤘어. 너랑 이 연구실에서 1년 더 있고 싶어서.
@goto .after
# end_n01.after
그 해 봄, 서연의 형광 단백질 논문이 학술지 표지를 장식했다.
감사의 글 마지막 줄에는, 작은 별 하나와 함께 내 이름이 적혀 있었다.
같은 렌즈를 들여다보던 우리는, 이제 같은 내일을 본다.
@ending n01

# end_n05
@bgm romance
@show seoyeon shy center c
옥상 한쪽 구석, 다른 사람들 눈을 피해 서연이 다가왔다.
seoyeon[shy]: (속삭이며) 쉿. 도윤이가 이쪽 봐.
@hide all
@cg n05
그 뒤로 1년. 우리는 아무에게도 들키지 않았다.
실험대 옆자리, 아무렇지 않게 건네는 피펫 팁. 노트 마지막 줄에 그려진 작은 별.
seoyeon[love]: 오늘 별 몇 개 그렸게?
나: 다섯 개.
seoyeon[shy]: 틀렸어. 여섯 개야.
연구실 모두가 사실은 다 알고 있었다는 건, 졸업식 날에야 알게 되었다.
시우 선배가 웃으며 말했다. 「너희 둘 실험 노트에 별이 은하수였어.」
@ending n05

# end_n07
@bgm sad
@bg campus_cherry_blossom
@fx petals
@hide all
@cg n07
이듬해 3월. 공항.
서연은 결국 보스턴으로 떠나기로 했다.
seoyeon[smile]: 고마웠어, {n아}. 네가 있어서 이 연구실이 좋았어.
seoyeon[cry]: …있잖아. 만약 내가 조금만 더 용기를 냈더라면, 우리 뭔가 달랐을까?
대답 대신, 손을 흔들었다. 그녀도 웃으며 손을 흔들었다.
몇 달 뒤 도착한 편지에는, 보스턴의 벚꽃 사진과 함께 이렇게 적혀 있었다.
「여기 벚꽃도 예뻐. 그래도 우리 연구동 앞 벚꽃이 더 예뻤어. 다음 봄에 같이 보자.」
@ending n07

# end_n02
@bgm romance
@fx snow
@show doyun shy center c
doyun[shy]: …왔네. 도망 안 갔구나.
doyun: 자정까지 5초. …4, 3.
doyun[shy,heart]: 좋아해. 처음 늦게 온 날부터. 2분 지각한 거, 사실 기억하고 싶어서 일부러 말한 거야.
@hide all
@cg n02
@fx sparkle
새벽의 배양실. 30분마다 울리는 알람을, 이제 둘이 번갈아 끈다.
doyun[smile]: 흡광도 0.6. …네 차례야.
나: 알아. 커피는 설탕 두 개.
doyun[shy]: …외웠네.
그는 독일행을 1년 미뤘다가, 결국 나와 함께 떠났다. 내성균을 이기는 새로운 파지 치료법 논문에는, 두 사람의 이름이 나란히 실렸다.
차가운 줄만 알았던 그의 온도는, 사실 37도였다.
@ending n02

# end_n08
@bgm sad
@bg campus_cherry_blossom
@fx leaves
@hide all
@cg n08
다음 해 가을. 도윤은 독일로 떠났다.
낙엽이 깔린 캠퍼스 길에서, 그는 캐리어 손잡이를 쥔 채 한참을 서 있었다.
doyun[smile]: …잘 지내. 플라스미드 밥, 부탁할게.
doyun[sad]: 너한테 좀 더 일찍, 솔직해졌으면 좋았을 텐데.
낙엽 위에 남은 발자국 두 줄은, 서로 다른 방향으로 이어졌다.
가끔 연구동 뒤에서 얼룩 고양이를 볼 때마다, 그 무뚝뚝한 목소리가 생각난다.
@ending n08

# end_n06
@bgm ending
@fx snow
@show seoyeon happy left c
@show doyun n right c
seoyeon[happy]: {n아}! 도윤아! 셋이 같이 카운트다운 하자!
doyun[smile]: …유치해. 근데 할게.
@hide all
@cg n06
그 뒤로 우리 셋은, 루멘 연구실 역사상 최고의 팀이 되었다.
서연의 형광 단백질, 도윤의 미생물, 그리고 나의 아이디어. 세 사람의 이름이 같은 논문에 연달아 실렸다.
seoyeon[laugh]: 우리 사귀냐는 소문 돌던데? 셋이?
doyun[cold]: …통계적으로 불가능해.
사랑이 아니어도 괜찮았다. 우리는 서로에게 최고의 파트너였으니까.
@ending n06

# end_n11
@bgm romance
@bg cleanroom_cell_culture
@fx snow
@show chaerin shy center c
옥상이 아닌, 불 켜진 클린룸 앞. 채린 선배가 기다리고 있었다.
chaerin[shy]: …시끄러운 데 싫어서. 여기가 내 자리니까.
chaerin[think]: 자정에 고백하는 거, 너무 뻔하잖아. 그래서 1분 일찍 할래.
chaerin[shy,heart]: 좋아해. 이번엔 수정 없이, 초안 그대로.
@hide all
@cg n11
이듬해, 채린 선배는 박사 학위를 받았다. 부모님이 아닌, 내가 꽃다발을 건넸다.
chaerin[smile]: 하고 싶은 거, 찾았어. 숙제 기억하지?
chaerin[shy]: 너랑 같이 연구하는 거. 그게 답이야.
그녀의 실험 노트 마지막 줄에는 「{n} — 필수 시약」이라고 적혀 있었다.
@ending n11

# end_n12
@bgm romance
@bg greenhouse
@fx snow
@show sua shy center c
옥상 대신, 수아는 나를 온실로 데려갔다.
sua[shy]: 여기서 새해 맞고 싶었어요. 선배랑, 얘들이랑.
@hide all
@cg n12
봄. 할머니 벚나무 아래.
수아가 작은 화분을 내밀었다. 그 새싹에서, 처음으로 하얀 꽃이 피어 있었다.
sua[love,heart]: 선배가 이름 지어 준 애예요. 꽃 피면 고백하려고 했는데… 벌써 해 버렸네요. 헤헤.
sua[happy]: 그럼 이번엔 다른 약속 할래요. 사막에서도 꽃 피우는 작물, 같이 만들어요!
매일 물을 주던 마음이, 드디어 꽃을 피웠다.
@ending n12

# end_n13
@bgm romance
@fx snow
@show siwoo shy center c
siwoo[shy]: 오, 왔어? …자정에 맞춰서 푸딩 뚜껑 같이 열자. 그게 내 계획이야.
siwoo[laugh]: 유치하지? 근데 진심이야.
@hide all
@cg n13
@fx hearts
2년 뒤. 시골 보건소 한쪽에 「빠르고 싼 진단 키트」 시범 부스가 차려졌다.
siwoo[happy]: 할머니, 이거 손가락 한 번만 콕! 15분이면 결과 나와요.
그 옆에서 나는 동의서를 그림으로 설명하고 있었다. 동전 던지기 그림이 그려진 동의서.
siwoo[smile]: …있잖아. 이 키트 이름, 「달콤한 처방전」 어때?
농담 뒤에 숨겨 두었던 그의 진심은, 생각보다 훨씬 달았다.
@ending n13

# end_n14
@bgm romance
@fx snow
@show jaehyun gentle center c
옥상 끝, 교수님이 조용히 눈을 맞고 있었다.
jaehyun[gentle]: …{n} 씨. 약속을 기억하고 있습니다. 그러니 오늘은, 새해 인사만 하죠.
jaehyun[smile]: 새해 복 많이 받으세요. 좋은 연구자가 되십시오.
@hide all
@bg campus_cherry_blossom
@fx petals
2년 뒤, 졸업식.
학위복을 입은 나에게, 그가 다가왔다. 이제 그는 나의 지도교수가 아니라, 같은 학회의 동료 연구자였다.
@cg n14
jaehyun[gentle]: {n}.
처음으로, 「씨」를 붙이지 않은 이름이었다.
jaehyun[smile]: 오래 기다렸습니다. 이제 이 마음에 이름을 붙여도 되겠습니까.
LETHE 연구는 윤리위원회 승인을 받아 공개 연구로 다시 시작되었다. 첫 번째 논문의 공동 교신저자 칸에는, 두 사람의 이름이 있었다.
그리고 어느 봄날, 그의 동생 재윤이 나를 보며 말했다. 「형이 요즘 많이 웃어요.」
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
@hide all
@cg n15
@fx sparkle
셋, 둘, 하나—!
@se chime
불꽃이 터지는 하늘 아래, 교수님까지 모두가 함께 웃었다.
jaehyun[smile]: …올해 루멘 연구실의 가장 큰 성과는, 논문이 아니라 여러분입니다.
1년 전, 낯선 연구실의 문을 열던 그 아침이 떠올랐다.
이 연구실에서 보낸 한 해는, 어떤 논문보다 소중한 결과였다.
@ending n15

# end_n03
@bgm ending
@hide all
@bg lab_night
자정의 옥상 대신, 나는 실험실로 돌아갔다. 끝내야 할 실험이 있었다.
그 뒤로 몇 년, 나는 누구보다 오래 실험실에 남았다.
@cg n03
@fx sparkle
그리고 12년 뒤의 10월. 새벽 4시에 걸려 온 한 통의 전화.
「스톡홀름입니다. 축하드립니다.」
수상 연설에서, 나는 루멘 연구실의 이름을 하나하나 불렀다.
사랑 대신 진리를 택한 {n}에게, 세상은 박수로 답했다.
@ending n03

# end_n04
@bgm ending
@hide all
@bg lab_day
그 해 겨울 내린 결정들, 기증자와의 약속을 지킨 선택들이 하나하나 쌓여 갔다.
@cg n04
@fx sparkle
5년 뒤. 희귀 유전병을 앓는 아이를 위한 첫 번째 유전자 치료제가 승인되었다.
기증 시료 하나하나에 담긴 이름 없는 사람들의 선의가, 마침내 한 아이의 내일이 되었다.
「선생님, 저 이제 뛰어도 돼요?」
{n}의 연구는 한 아이의 내일을 되찾아 주었다.
@ending n04

# end_n16
@bgm fun
@hide all
@show siwoo happy right c
@show seoyeon smile left c
siwoo[happy]: {n}! 서연이도 합류하기로 했어! 형광 단백질로 진단 키트 감도를 열 배 올릴 수 있대!
seoyeon[happy]: 대표님, 출근 시간은 자율이죠?
siwoo[laugh]: 물론! 단, 푸딩은 공용 아님.
@hide all
@cg n16
1년 뒤, 학교 앞 작은 사무실. 화이트보드에는 세 사람의 꿈이 빼곡했다.
「목표: 전국 보건소 1000곳. 가격: 커피 한 잔 값.」
실험실 밖에서도, 생명과학은 계속되고 있었다.
@ending n16

# end_n10
@bgm sad
@hide all
@bg cryo_biobank
자정, 나는 다시 B3로 내려갔다. 교수님이 그곳에 있을 것 같았다.
@show jaehyun sad center
jaehyun[sad]: …역시 왔군요. 일지를 읽었겠죠.
나: 교수님 혼자 짊어지실 일이 아니에요. 실패한 기록까지, 세상에 공개해요. 그래야 아무도 같은 실수를 안 해요.
jaehyun[cry,tear]: ……3년 동안, 누군가 그 말을 해 주기를 기다렸던 것 같습니다.
@hide all
@cg n10
봉인된 금고의 문이 열렸다. 푸른 보관함의 불빛이, 처음으로 형광등 아래 드러났다.
LETHE의 모든 기록, 실패한 임상까지 전부 학계에 공개되었다. 비난도 있었다. 하지만 그보다 많은 연구자들이 손을 내밀었다.
봉인된 문 너머에는, 아무도 몰랐던 한 사람의 속죄가 있었다. 그리고 그것을 함께 들여다본 사람이 있었다.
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
생물안전 구역 전체가 봉쇄되었다. 나와 서연은 그대로 격리 병동으로 옮겨졌다.
다행히 바이러스는 약한 실험용 균주였다. 하지만 규정 위반으로 BSL 구역 출입이 영구 금지되었다.
두꺼운 유리창 너머로 연구실 사람들이 손을 흔들었다. 그 목소리가, 점점 멀어졌다.
…그 문은, 기다렸다면 15분 뒤에 열렸을 것이다.
@ending b01

# end_b02
@bgm sad
@hide all
@bg conference_hall
@cg b02
이듬해 봄. 해외 학술지에 한 편의 논문이 실렸다. 내 데이터, 내 그래프, 내 아이디어.
저자 명단 어디에도 내 이름은 없었다. 그 「투자사」는 존재하지 않는 회사였다.
연구 부정 조사가 시작되었고, 오히려 데이터를 유출한 내가 조사 대상이 되었다.
{n}의 이름은, 남의 논문 감사의 글에조차 없었다.
@ending b02

# end_b03
@bgm mystery
@hide all
@bg cryo_biobank
@cg b03
B3의 연구실은 따뜻하고, 조용하고, 필요한 모든 것이 갖춰져 있었다.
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
`;
