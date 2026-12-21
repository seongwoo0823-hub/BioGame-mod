// 곡 목록 (bio-beat.html SONGS에서 뽑음) + 커버 화풍(s)·모티프(m)·색(p)
const SONGS=[
{
"id": "cellworld",
"ko": "세포 속 세상",
"en": "Inside the Cell",
"m": "cell",
"s": "pastel",
"p": [
"#f6efe4",
"#ffd8cf",
"#ff8f7a",
"#ffc2b0",
"#5a3a3a"
]
},
{
"id": "dnasecret",
"ko": "DNA의 비밀",
"en": "Secret of DNA",
"m": "dna",
"s": "chrome",
"p": [
"#ffd6f0",
"#c9b6ff",
"#7fd8ff"
]
},
{
"id": "greenmagic",
"ko": "초록빛 마법",
"en": "Green Magic",
"m": "leaf",
"s": "dreamy",
"p": [
"#ffb8d8",
"#c8b8ff",
"#9ad8ff",
"#ffe9f4",
"#ffd0e8",
"#c060a0"
]
},
{
"id": "cellpowerplant",
"ko": "세포의 발전소",
"en": "Powerhouse of the Cell",
"m": "mito",
"s": "neon",
"p": [
"#ff3ad0",
"#ffe04a",
"#3a0a5a"
]
},
{
"id": "lifespark",
"ko": "생명의 스파크",
"en": "Spark of Life",
"m": "spark",
"s": "pop",
"p": [
"#ffe14a",
"#ff4a6a",
"#4ab0ff",
"#ffffff",
"#1a1a2a"
]
},
{
"id": "immunesystem",
"ko": "면역 시스템",
"en": "Immune System",
"m": "shield",
"s": "chrome",
"p": [
"#b8f5ff",
"#a0b8ff",
"#e7b8ff"
]
},
{
"id": "mendellaws",
"ko": "멘델의 유전 법칙",
"en": "Mendel's Laws",
"m": "pea",
"s": "collage",
"p": [
"#e8dcc4",
"#ff9a7a",
"#5ab0ff",
"#ffcf3a",
"#2a2a3a"
]
},
{
"id": "enzymemagic",
"ko": "효소의 마법",
"en": "Enzyme Magic",
"m": "enzyme",
"s": "riso",
"p": [
"#ff5a8a",
"#2a4ad8"
]
},
{
"id": "heartbeat",
"ko": "심장 박동 과정",
"en": "Heartbeat Journey",
"m": "heart",
"s": "pop",
"p": [
"#4affb0",
"#7a4aff",
"#ff7a3a",
"#ffffff",
"#1a1a2a"
]
},
{
"id": "twodivisions",
"ko": "세포의 두 갈래 길",
"en": "Two Paths of Division",
"m": "divide",
"s": "editorial",
"p": [
"#121214",
"#f2efe8",
"#c8a870"
]
},
{
"id": "foodweb",
"ko": "먹이 그물의 교향곡",
"en": "Symphony of the Food Web",
"m": "web",
"s": "collage",
"p": [
"#dfe8d8",
"#9ad0a0",
"#ff7a9a",
"#5a7aff",
"#2a3a2a"
]
},
{
"id": "digestrelay",
"ko": "소화 커팅 릴레이",
"en": "Digestion Cutting Relay",
"m": "scissors",
"s": "riso",
"p": [
"#ff7a2a",
"#1a8a6a"
]
},
{
"id": "breathmagic",
"ko": "외호흡의 마법",
"en": "Magic of Breathing",
"m": "lungs",
"s": "dreamy",
"p": [
"#a8c8ff",
"#d8b8ff",
"#ffd0e0",
"#ffffff",
"#d0e8ff",
"#5a6ac0"
]
},
{
"id": "kidneyclass",
"ko": "신장의 클라스",
"en": "Kidney Class",
"m": "kidney",
"s": "glass",
"p": [
"#d8e0ff",
"#ff9ac8",
"#7ad0ff",
"#b89aff",
"#3a3a7a"
]
},
{
"id": "autofocus",
"ko": "내 눈속의 오토 포커스",
"en": "Auto Focus in My Eyes",
"m": "eye",
"s": "holo",
"p": [
"#c8b8ff",
"#ff9ad8",
"#8ae8ff",
"#ffe08a",
"#a0ffd0",
"#5a4aa0"
]
},
{
"id": "homeostasis",
"ko": "항상성 유지",
"en": "Keeping Homeostasis",
"m": "balance",
"s": "pastel",
"p": [
"#e8f0ec",
"#c8e6d4",
"#5aa880",
"#9ad4b4",
"#2e4a3c"
]
},
{
"id": "musclesecret",
"ko": "근육의 비밀",
"en": "Secret of Muscles",
"m": "muscle",
"s": "neon",
"p": [
"#3affd0",
"#ff4ad0",
"#0a2a5a"
]
},
{
"id": "crossingover",
"ko": "유전자 교차",
"en": "Crossing Over",
"m": "cross",
"s": "holo",
"p": [
"#9ad8ff",
"#c0a0ff",
"#ffb0e0",
"#a0fff0",
"#fff0a0",
"#3a5a9a"
]
},
{
"id": "petridish",
"ko": "나의 둥근 페트리 접시",
"en": "My Round Petri Dish",
"m": "petri",
"s": "riso",
"p": [
"#f0c020",
"#d02a5a"
]
},
{
"id": "myinsulin",
"ko": "내 인슐린",
"en": "My Insulin",
"m": "insulin",
"s": "glass",
"p": [
"#ffe6d8",
"#ffb07a",
"#ff7aa8",
"#ffd86a",
"#6a3a3a"
]
},
{
"id": "centraldogma",
"ko": "생명의 중심원리",
"en": "Central Dogma",
"m": "dogma",
"s": "editorial",
"p": [
"#efe9de",
"#1a1a1c",
"#b8462a"
]
},
{
"id": "photoquest",
"ko": "엽록체 광합성 퀘스트",
"en": "Chloroplast Quest",
"m": "chloro",
"s": "pop",
"p": [
"#ff7ab0",
"#2a2aff",
"#ffe04a",
"#ffffff",
"#1a1a2a"
]
},
{
"id": "lifesurfing",
"ko": "생명의 서핑",
"en": "Surfing of Life",
"m": "wave",
"s": "holo",
"p": [
"#ffc0e0",
"#ffe0a0",
"#a0e0ff",
"#d0a0ff",
"#ffa0c0",
"#8a3a6a"
]
},
{
"id": "phospholipiddance",
"ko": "인지질의 춤",
"en": "Dance of Phospholipids",
"m": "lipid",
"s": "glass",
"p": [
"#d8fff0",
"#5ae0b0",
"#7ab8ff",
"#c0ff7a",
"#1a5a4a"
]
},
{
"id": "greattree",
"ko": "생명의 거대한 나무",
"en": "Great Tree of Life",
"m": "tree",
"s": "dreamy",
"p": [
"#ffd0b0",
"#ffb0c8",
"#c8a8ff",
"#fff4e0",
"#ffe0c0",
"#c06a5a"
]
},
{
"id": "eternalhelix",
"ko": "영원한 이중나선",
"en": "Eternal Double Helix",
"m": "dna",
"s": "editorial",
"p": [
"#0e1a2a",
"#e8eef8",
"#7ab0ff"
]
},
{
"id": "actionspike",
"ko": "액션 스파이크",
"en": "Action Spike",
"m": "neuron",
"s": "neon",
"p": [
"#ff6a3a",
"#3ae0ff",
"#4a0a3a"
]
},
{
"id": "genemelody",
"ko": "유전의 멜로디",
"en": "Melody of Heredity",
"m": "note",
"s": "pastel",
"p": [
"#eef0fa",
"#d4dcff",
"#6a7cf0",
"#a8b6ff",
"#2c3462"
]
},
{
"id": "natureverdict",
"ko": "자연의 판결",
"en": "Verdict of Nature",
"m": "gavel",
"s": "editorial",
"p": [
"#1c1410",
"#f4e8d8",
"#e08a4a"
]
},
{
"id": "endoexovibe",
"ko": "내분비와 외분비의 바이브",
"en": "Endocrine & Exocrine Vibe",
"m": "gland",
"s": "holo",
"p": [
"#a0ffe0",
"#a0c0ff",
"#ffa0e0",
"#e0ffa0",
"#c0a0ff",
"#2a6a5a"
]
},
{
"id": "cellpowerhouse",
"ko": "세포 발전소",
"en": "Cell Powerhouse",
"m": "battery",
"s": "chrome",
"p": [
"#ffe9b8",
"#ffb8d9",
"#b8c8ff"
]
},
{
"id": "funkyfoodweb",
"ko": "Funky Food Web",
"en": "Funky Food Web",
"m": "web",
"s": "pop",
"p": [
"#7ae0ff",
"#ff3a5a",
"#ffd03a",
"#ffffff",
"#1a1a2a"
]
},
{
"id": "syncclone",
"ko": "100 싱크로율 클론",
"en": "100% Sync Clone",
"m": "clone",
"s": "chrome",
"p": [
"#c8ffe4",
"#9ae0ff",
"#c0a8ff"
]
},
{
"id": "eternalcatalyst",
"ko": "영원한 촉매제",
"en": "Eternal Catalyst",
"m": "star",
"s": "neon",
"p": [
"#8a6aff",
"#3affb0",
"#1a0a4a"
]
},
{
"id": "proteinswing",
"ko": "단백질 스윙 파티",
"en": "Protein Swing Party",
"m": "ribbon",
"s": "collage",
"p": [
"#f0e0e8",
"#b8a8ff",
"#ff8a5a",
"#3ac0a0",
"#3a2a3a"
]
},
{
"id": "heart44",
"ko": "심장의 4/4박자",
"en": "Heart 4/4",
"m": "heart44",
"s": "riso",
"p": [
"#3ac0e0",
"#e0402a"
]
},
{
"id": "dreamybreath",
"ko": "몽환적인 호흡",
"en": "Dreamy Breath",
"m": "dream",
"s": "dreamy",
"p": [
"#b8f0e0",
"#a8d0ff",
"#e0c0ff",
"#f0fff8",
"#c0f0e0",
"#4a8a9a"
]
},
{
"id": "nephrongroove",
"ko": "네프론의 그루브",
"en": "Nephron Groove",
"m": "nephron",
"s": "glass",
"p": [
"#f0e0ff",
"#c07aff",
"#7a9aff",
"#ff9ae0",
"#4a2a6a"
]
},
{
"id": "muscleburst",
"ko": "근수축 폭발",
"en": "Muscle Burst",
"m": "muscle",
"s": "pop",
"p": [
"#ff9a3a",
"#2ac08a",
"#ff4ab0",
"#ffffff",
"#1a1a2a"
]
},
{
"id": "innersea",
"ko": "내 안의 바다",
"en": "The Sea Within Me",
"m": "wave",
"s": "pastel",
"p": [
"#fbf3e0",
"#ffe6a8",
"#e8a020",
"#ffd070",
"#4a3818"
]
},
{
"id": "digestparty",
"ko": "소화 파티",
"en": "Digestion Party",
"m": "party",
"s": "collage",
"p": [
"#e4e8f0",
"#ffd0a0",
"#7a5aff",
"#ff5a7a",
"#2a2a40"
]
},
{
"id": "focusver1",
"ko": "너에게만 맞춘 포커스 ver1",
"en": "Focus Only On You ver1",
"m": "focus",
"s": "holo",
"p": [
"#c8b8ff",
"#ff9ad8",
"#8ae8ff",
"#ffe08a",
"#a0ffd0",
"#5a4aa0"
]
},
{
"id": "focusver2",
"ko": "너에게만 맞춘 포커스 ver2",
"en": "Focus Only On You ver2",
"m": "focus",
"s": "glass",
"p": [
"#d8e0ff",
"#ff9ac8",
"#7ad0ff",
"#b89aff",
"#3a3a7a"
]
},
{
"id": "secondaryimmunity",
"ko": "2차 면역의 승리",
"en": "Victory of Secondary Immunity",
"m": "shield",
"s": "chrome",
"p": [
"#ffe0f0",
"#b8c8ff",
"#7fe0ff"
],
"new": true
},
{
"id": "dnafourbeat",
"ko": "DNA의 4박자",
"en": "Four Beats of DNA",
"m": "dna",
"s": "pop",
"p": [
"#fff2a8",
"#ff6f91",
"#5ad1ff",
"#ffffff",
"#2a1a5a"
],
"new": true
},
{
"id": "phototropismdance",
"ko": "굴광성의 춤",
"en": "Dance of Phototropism",
"m": "sprout",
"s": "pastel",
"p": [
"#f2f7e6",
"#d8f0b8",
"#6cc070",
"#ffe58a",
"#2f5a2a"
],
"new": true
},
{
"id": "climaxforest",
"ko": "극상림의 완성",
"en": "Completing the Climax Forest",
"m": "tree",
"s": "editorial",
"p": [
"#f1ede2",
"#2f5a3a",
"#a8743a"
],
"new": true
},
{
"id": "nephronrhythm",
"ko": "네프론의 리듬",
"en": "Rhythm of the Nephron",
"m": "nephron",
"s": "neon",
"p": [
"#3ad8ff",
"#ff5ab4",
"#0a1a4a"
],
"new": true
},
{
"id": "remfog",
"ko": "렘수면의 안개",
"en": "Fog of REM Sleep",
"m": "dream",
"s": "dreamy",
"p": [
"#2a2a6a",
"#8a6ad8",
"#ffb8e0",
"#ffffff",
"#e0d0ff",
"#3a2a7a"
],
"new": true
},
{
"id": "respectmendel",
"ko": "리스펙트 멘델",
"en": "Respect Mendel",
"m": "pea",
"s": "riso",
"p": [
"#3ab06a",
"#ff5a5a"
],
"new": true
},
{
"id": "watersong",
"ko": "물의 노래",
"en": "Song of Water",
"m": "drop",
"s": "glass",
"p": [
"#dff2ff",
"#7ad0ff",
"#4a8aff",
"#b8f0ff",
"#1a3a6a"
],
"new": true
},
{
"id": "lifecatalyst",
"ko": "생명의 촉매",
"en": "Catalyst of Life",
"m": "enzyme",
"s": "holo",
"p": [
"#ffe8b8",
"#ff9ad8",
"#8ae8ff",
"#c8ff9a",
"#b8a0ff",
"#5a3a8a"
],
"new": true
},
{
"id": "tinypowerplant",
"ko": "세포 속 작은 발전소",
"en": "Tiny Powerplant in the Cell",
"m": "battery",
"s": "collage",
"p": [
"#fff0d8",
"#ffb06a",
"#ff5a3a",
"#ffd23a",
"#3a2a2a"
],
"new": true
},
{
"id": "killert",
"ko": "세포독성 T세포",
"en": "Cytotoxic T Cell",
"m": "tcell",
"s": "neon",
"p": [
"#ff3a5a",
"#ffe04a",
"#2a0a3a"
],
"new": true
},
{
"id": "synapseoverdrive",
"ko": "시냅스 오버드라이브",
"en": "Synapse Overdrive",
"m": "neuron",
"s": "chrome",
"p": [
"#ffd0a8",
"#ff6a9a",
"#6a5aff"
],
"new": true
},
{
"id": "heartrocknroll",
"ko": "심장의 로큰롤",
"en": "Heart's Rock'n'Roll",
"m": "heart",
"s": "pop",
"p": [
"#1a1a2a",
"#ff3a4a",
"#ffd23a",
"#ffffff",
"#ffffff"
],
"new": true
},
{
"id": "autonomicdance",
"ko": "자율신경의 춤",
"en": "Dance of the Autonomic Nerves",
"m": "balance",
"s": "glass",
"p": [
"#f0e8ff",
"#ffb0c8",
"#9ad0ff",
"#c8b0ff",
"#3a2a6a"
],
"new": true
},
{
"id": "dogmacore",
"ko": "중심 원리",
"en": "The Central Dogma",
"m": "dogma",
"s": "riso",
"p": [
"#3a6aff",
"#ff6a3a"
],
"new": true
},
{
"id": "earthsymphony",
"ko": "지구의 거대한 교향곡",
"en": "Grand Symphony of the Earth",
"m": "globe",
"s": "dreamy",
"p": [
"#a8e0ff",
"#c8f0d8",
"#fff0c8",
"#4aa0ff",
"#6ad08a",
"#1a4a5a"
],
"new": true
},
{
"id": "greensynth",
"ko": "초록빛 신스",
"en": "Green Synth",
"m": "chloro",
"s": "neon",
"p": [
"#3aff8a",
"#c8ff3a",
"#0a2a1a"
],
"new": true
},
{
"id": "phageattack",
"ko": "파지의 습격",
"en": "Attack of the Phage",
"m": "phage",
"s": "collage",
"p": [
"#e8f0ff",
"#9ab0ff",
"#ff6a8a",
"#ffd23a",
"#1a1a3a"
],
"new": true
},
{
"id": "glucosebalance",
"ko": "혈당의 밸런스",
"en": "Balance of Blood Sugar",
"m": "insulin",
"s": "pastel",
"p": [
"#fff4e8",
"#ffd8b8",
"#ff8a5a",
"#ffc28a",
"#5a3a2a"
],
"new": true
},
{
"id": "actionrush",
"ko": "활동 전위의 질주",
"en": "Action Potential Rush",
"m": "spark",
"s": "holo",
"p": [
"#1a1a4a",
"#ff5ad8",
"#5ae0ff",
"#ffe05a",
"#8a5aff",
"#ffffff"
],
"new": true
},
{
"id": "slidingrush",
"ko": "활주설의 질주",
"en": "Sliding Filament Rush",
"m": "muscle",
"s": "editorial",
"p": [
"#ffe8d8",
"#c83a3a",
"#3a2a5a"
],
"new": true
},
{
"id": "lofibreath",
"ko": "로파이 비트처럼 편안한 숨결",
"en": "Lo-fi Breath",
"m": "lungs",
"s": "riso",
"p": [
"#ff8a5a",
"#2a6a6a"
],
"new": true
},
{
"id": "deepsea",
"ko": "심해의 신비",
"en": "Mystery of the Deep Sea",
"m": "wave",
"s": "glass",
"p": [
"#0a1a3a",
"#3a8aff",
"#5affe0",
"#8a5aff",
"#e0f4ff"
],
"new": true
},
{
"id": "pcrcycle",
"ko": "PCR 사이클",
"en": "PCR Cycle",
"m": "dna",
"s": "collage",
"p": [
"#f0e4cc",
"#ff6a5a",
"#3a9aff",
"#ffd23a",
"#2a2a3a"
],
"new": true
},
{
"id": "futureoflife",
"ko": "생명의 미래",
"en": "Future of Life",
"m": "scissors",
"s": "chrome",
"p": [
"#d8f0ff",
"#b8a8ff",
"#7affc8"
],
"new": true
},
{
"id": "neongenome",
"ko": "네온빛 게놈",
"en": "Neon Genome",
"m": "dna",
"s": "neon",
"p": [
"#3affe8",
"#ff3ab0",
"#0a0a2a"
],
"new": true
},
{
"id": "naturesong",
"ko": "자연이 들려준 노래",
"en": "Song of Nature",
"m": "leaf",
"s": "dreamy",
"p": [
"#c8f0c8",
"#fff0b8",
"#a8d8ff",
"#f0fff0",
"#d8ffd8",
"#3a7a4a"
],
"new": true
},
{
"id": "lifepedigree",
"ko": "생명의 족보",
"en": "Family Tree of Life",
"m": "tree",
"s": "editorial",
"p": [
"#f4efe4",
"#2a3a5a",
"#c87a3a"
],
"new": true
},
{
"id": "mitosisjazz",
"ko": "세포 분열 재즈",
"en": "Mitosis Jazz",
"m": "divide",
"s": "riso",
"p": [
"#ff7a3a",
"#2a3a8a"
],
"new": true
},
{
"id": "bodyharmony",
"ko": "내 몸의 조화",
"en": "Harmony of My Body",
"m": "gland",
"s": "glass",
"p": [
"#e0e8ff",
"#ffb8d8",
"#a8e0ff",
"#c8b8ff",
"#3a3a6a"
],
"new": true
},
{
"id": "digestharmony",
"ko": "소화의 하모니",
"en": "Harmony of Digestion",
"m": "enzyme",
"s": "pastel",
"p": [
"#fff4e4",
"#ffd0b8",
"#ff8a6a",
"#ffc8a0",
"#5a3a2a"
],
"new": true
},
{
"id": "treebreath",
"ko": "나무의 숨 쉬는 기적",
"en": "Miracle of a Breathing Tree",
"m": "tree",
"s": "dreamy",
"p": [
"#d8ffd0",
"#ffe8b8",
"#b8e8ff",
"#f4fff0",
"#c8f0c8",
"#2a6a3a"
],
"new": true
},
{
"id": "wildcountry",
"ko": "야생의 정직한 컨트리 라이프",
"en": "Honest Wild Country Life",
"m": "web",
"s": "collage",
"p": [
"#f0e4c8",
"#c87a3a",
"#6aa84a",
"#ffd23a",
"#3a2a1a"
],
"new": true
},
{
"id": "ecoli8bit",
"ko": "대장균의 8비트 에너지 절약 모드",
"en": "E. coli 8-bit Power Save Mode",
"m": "petri",
"s": "pop",
"p": [
"#5affa0",
"#ff5a8a",
"#3a8aff",
"#ffffff",
"#1a1a2a"
],
"new": true
},
{
"id": "greatcycle",
"ko": "생명의 위대한 순환",
"en": "Great Cycle of Life",
"m": "globe",
"s": "holo",
"p": [
"#b8e8ff",
"#c8ffb8",
"#ffe0a8",
"#ffb8e0",
"#a8ffe8",
"#3a5a7a"
],
"new": true
},
{
"id": "bloodtype",
"ko": "혈액형 헷갈리지 마소",
"en": "Don't Mix Up Blood Types",
"m": "drop",
"s": "pop",
"p": [
"#ff4a5a",
"#ffe04a",
"#4ab0ff",
"#ffffff",
"#2a1a2a"
],
"new": true
},
{
"id": "dopaminenight",
"ko": "도파민 나이트",
"en": "Dopamine Night",
"m": "neuron",
"s": "neon",
"p": [
"#ff3ad0",
"#3ae0ff",
"#1a0a3a"
],
"new": true
},
{
"id": "body36",
"ko": "36",
"en": "36",
"m": "balance",
"s": "chrome",
"p": [
"#ffd8c8",
"#c8d8ff",
"#ffb8a8"
],
"new": true
},
{
"id": "immuneguardian",
"ko": "면역의 수호자",
"en": "Guardian of Immunity",
"m": "shield",
"s": "chrome",
"p": [
"#d8e8ff",
"#ffd8a8",
"#a8c8ff"
],
"new": true
},
{
"id": "geneharmony",
"ko": "유전 하모니",
"en": "Genetic Harmony",
"m": "dna",
"s": "glass",
"p": [
"#e8e0ff",
"#ffb8e0",
"#a8e8ff",
"#d0b8ff",
"#3a3a7a"
],
"new": true
},
{
"id": "slapfunk",
"ko": "슬랩 펑크 그루브",
"en": "Slap Funk Groove",
"m": "muscle",
"s": "pop",
"p": [
"#ffb84a",
"#ff4a8a",
"#4ad0ff",
"#ffffff",
"#2a1a2a"
],
"new": true
},
{
"id": "homeostasisbeat",
"ko": "항상성",
"en": "Homeostasis",
"m": "balance",
"s": "riso",
"p": [
"#3ac0a0",
"#ff5a6a"
],
"new": true
},
{
"id": "evolutionepic",
"ko": "진화의 대서사시",
"en": "Epic of Evolution",
"m": "star",
"s": "holo",
"p": [
"#c8b8ff",
"#ffb8a8",
"#a8f0ff",
"#ffe8a8",
"#b8ffd0",
"#4a3a8a"
],
"new": true
},
{
"id": "silentxmas",
"ko": "고요한 크리스마스",
"en": "Silent Christmas",
"m": "star",
"s": "dreamy",
"p": [
"#e8f0ff",
"#ffe0e8",
"#d0f0ff",
"#ffffff",
"#f0e8ff",
"#3a4a7a"
],
"new": true
},
{
"id": "pupilcool",
"ko": "눈동자의 쿨한 선율",
"en": "Cool Melody of the Pupil",
"m": "eye",
"s": "neon",
"p": [
"#3ae8ff",
"#ff8a3a",
"#0a1a3a"
],
"new": true
},
{
"id": "genedisco",
"ko": "유전 디스코 볼",
"en": "Genetic Disco Ball",
"m": "pea",
"s": "holo",
"p": [
"#ffb8f0",
"#b8d8ff",
"#fff0a8",
"#a8ffd8",
"#e0b8ff",
"#5a3a8a"
],
"new": true
},
{
"id": "calvinrun",
"ko": "달려라 캘빈 회로",
"en": "Run, Calvin Cycle",
"m": "chloro",
"s": "pop",
"p": [
"#7aff5a",
"#ffd23a",
"#3a8aff",
"#ffffff",
"#1a2a1a"
],
"new": true
},
{
"id": "lymphdrive",
"ko": "림프의 야간 드라이브",
"en": "Lymph Night Drive",
"m": "wave",
"s": "neon",
"p": [
"#a85aff",
"#3affd0",
"#0a0a2a"
],
"new": true
},
{
"id": "greentreemagic",
"ko": "초록빛 트리의 마법",
"en": "Magic of the Green Tree",
"m": "chloro",
"s": "pastel",
"p": [
"#f0fff0",
"#c8f0c8",
"#5ac87a",
"#ffd8a8",
"#2a5a3a"
],
"new": true
}
];
