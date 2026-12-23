(() => {
const { normalizeDataset } = window.AlgNoteNormalize;
const { renderCases, renderGroupedCases, renderCaseDetail, renderGroupFilterOptions, renderRecognitionFilterOptions, renderBookmarkFilterOptions, renderDrillFilterOptions, renderSummary, makeAlgorithmNoteEditor } = window.AlgNoteRender;
const { datasetKey, loadJson, saveJson } = window.AlgNoteStorage;

const DEFAULT_COLUMNS = "4";
const DEFAULT_IMAGE_SIZE = 190;
const DEFAULT_SIDEBAR_WIDTH = 288;
const MIN_SIDEBAR_WIDTH = 220;
const MAX_SIDEBAR_WIDTH = 440;
const DEFAULT_DRILL_HISTORY_WIDTH = 430;
const MIN_DRILL_HISTORY_WIDTH = 280;
const MAX_DRILL_HISTORY_WIDTH = 720;
const DEFAULT_MIN_BAD_RATINGS = 1;
const VIEW_MODES = new Set(["compact", "list", "full"]);
const ACCENT_THEMES = new Set(["red", "yellow", "green", "blue", "purple", "mono"]);
const APPEARANCES = new Set(["system", "light", "dark"]);
const DESIGN_THEMES = new Set(["default", "seoul", "kyoto", "kiyomizudera", "pokemon", "kirby", "mitsuri", "reze", "inori"]);
const DARK_DESIGN_THEMES = new Set(["seoul", "kyoto", "kiyomizudera", "reze", "inori"]);
const LANGUAGES = new Set(["ko", "en", "ja"]);
const LANGUAGE_NAMES = {
  ko: "한국어",
  en: "English",
  ja: "日本語",
};
const LANGUAGE_ICON_SOURCES = {
  ko: "./images/flag-ko.svg",
  ja: "./images/flag-ja.svg",
};
const BOOKMARK_TYPES = new Set(["red-sun", "green-moon", "yellow-star", "blue-cloud"]);
const DRILL_AUF_MODES = new Set(["none", "u", "up", "u2", "random"]);
const DRILL_VIEWPOINTS = ["none", "y", "y2", "y'"];
const FTO_VIEWPOINTS = ["none", "+120", "-120"];
const DRILL_ORDER_MODES = new Set(["random", "sequential"]);
const QUIZ_ORDER_MODES = new Set(["random", "sequential"]);
const DRILL_AUF_LABELS = {
  none: "없음",
  u: "U",
  up: "U'",
  u2: "U2",
  random: "랜덤",
};
const UI_LABELS = {
  ko: {
    addNote: "메모 추가",
    resetCaseRatingsConfirm: "이 케이스의 엄지 평가를 모두 초기화할까요? 기록 시간과 메모는 유지됩니다.",
    goodPresent: "만족한 기록 있음",
    badPresent: "추가 연습 표시 있음",
    minBadRatings: "빨간 엄지 최소 개수",
    unrated: "평가 없음",
    algorithmNotes: "ALG 메모",
    moreNote: "더 보기",
    lessNote: "접기",

    case: "케이스",
    reset: "초기화",
    session: "세션",
    statistics: "통계",
    practiceFilter: "연습 필터",
    excludeGood: "있는 케이스 제외",
    practiceTarget: "연습 대상",
    onlyBad: "있는 케이스만",
    onlyUnpracticed: "미연습 케이스만",
    attempts: "등장 횟수",
    averageTime: "평균 기록",
    goodPractice: "만족스러운 연습",
    needsPractice: "추가 연습 필요",
    noPracticeTargets: "조건에 맞는 케이스가 없습니다. 필터를 해제해 주세요.",

    viewpoint: "시점",
    defaultViewpoint: "기본",
    aufEnabled: "활성화",
    aufDisabled: "비활성화",
    all: "전체",
    allJsonEditsDescription: "모든 해법에서 브라우저에 저장된 수정 내용만 모은 결과입니다.",
    allJsonEditsTitle: "수정 json",
    algorithm: "알고리즘",
    "auf.none": "없음",
    "auf.random": "랜덤",
    "auf.u": "U",
    "auf.up": "U'",
    "auf.u2": "U2",
    answerPanel: "정답 패널",
    liveDrill: "현재 케이스 실시간 보기",
    resizeLiveDrill: "케이스 패널 크기 조절",
    bookmark: "북마크",
    bookmarkBlueCloud: "파란 구름",
    bookmarkGreenMoon: "초록 달",
    bookmarkRedSun: "빨간 해",
    bookmarkYellowStar: "노란 별",
    bookmarks: "북마크",
    cancel: "취소",
    confirm: "확인",
    caseCount: "개",
    clear: "해제",
    clearFilters: "초기화",
    collapseControls: "접기",
    close: "닫기",
    closeDrill: "드릴 닫기",
    closeEdit: "편집 닫기",
    closeExport: "출력 닫기",
    closePanel: "패널 닫기",
    color: "색상",
    colorTheme: "색상 테마",
    appearance: "화면 모드",
    appearanceSystem: "시스템",
    appearanceLight: "라이트",
    appearanceDark: "다크",
    baseSettings: "기본 설정",
    designTheme: "디자인 테마",
    themeSeoul: "서울",
    themeKyoto: "교토",
    themeKiyomizudera: "기요미즈데라",
    themePokemon: "포켓몬",
    themeKirby: "커비",
    themeMitsuri: "미츠리",
    themeReze: "레제",
    themeInori: "유즈리하 이노리",
    compact: "간단히",
    closeRecords: "기록 닫기",
    copy: "복사",
    detail: "세부",
    deleteAlgorithm: "알고리즘 삭제",
    delete: "삭제",
    deletePreset: "프리셋 삭제",
    deletePresetConfirm: "\"{name}\" 프리셋을 삭제할까요?",
    deleteRecord: "기록 삭제",
    deleteRecordConfirm: "이 기록을 삭제할까요?",
    download: "다운로드",
    cspProbability: "확률",
    cspCountPlusOne: "카운팅 +1",
    cspCountNone: "추가 카운팅 없음",
    cspSetupPending: "Odd/Even 셋업 준비 중 · 드릴은 셋업 추가 후 지원합니다.",
    drillComplete: "드릴 완료",
    drillMode: "드릴 모드",
    drillOrder: "출제",
    "drillOrder.random": "랜덤",
    "drillOrder.sequential": "순차",
    "drillOrder.uniform": "균일",
    "drillOrder.weighted": "가변",
    weightTitle: "가변 출제",
    weightRule: "모든 케이스를 2회씩 균일 출제한 뒤, 케이스별 최근 최대 5회 평균을 전체 평균과 비교합니다.",
    weightWarmup: "모든 케이스가 2회씩 나올 때까지 균일 출제합니다.",
    weightForced: "강제 출제",
    weightForceRule: "최저 횟수와 다음으로 낮은 횟수가 4회 이상 차이 나면, 최저 횟수인 케이스를 무작위 순서로 한 번씩 출제합니다.",
    weightRecent: "최근 평균",
    weightBaseline: "기준 평균",
    weightRatio: "평균 대비",
    weightNext: "선정 당시 다음 최저",
    weightGap: "선정 당시 차이",
    weightPending: "남은 강제 출제 대상",
    focusMode: "몰입 모드",
    focusMinutes: "연습 시간(분)",
    focusStart: "시작",
    focusStop: "종료",
    focusCount: "연습 횟수",
    focusCountUnit: "회",
    focusMinuteUnit: "분",
    focusDone: "연습 완료",
    drillShuffleHint: "Space 또는 터치로 다시 섞기",
    drillStartHint: "Space 또는 터치",
    drillStopHint: "Space 또는 터치로 정지",
    duplicatePresetName: "같은 해법셋 안에 같은 이름의 프리셋이 이미 있습니다.",
    exclude: "제외",
    editAlgorithm: "알고리즘 편집",
    edit: "편집",
    imageSimulator: "이미지 · 시뮬레이터",
    editJson: "수정된 ALG JSON",
    customExport: "커스텀 JSON 내보내기",
    customImport: "커스텀 JSON 가져오기",
    customDefault: "기본 상태 (가져온 파일 없음)",
    customLoaded: "가져온 JSON",
    customConfirm: "모든 세트의 수정 공식, 메모, 이미지, 선택 프리셋과 알고리즘 슬라이드를 파일 내용으로 교체합니다. 파일에 없는 항목은 삭제됩니다. 계속할까요?",
    customError: "커스텀 JSON 처리에 실패했습니다. 파일 형식과 저장 공간을 확인해 주세요.",
    editSetup: "setup 편집",
    editsOnly: "편집분만",
    editsOnlyDescription: "브라우저에 저장된 편집 케이스만 모은 결과입니다.",
    editsOnlyTitle: "편집분만 출력",
    filter: "필터",
    formulaFolder: "공식 폴더",
    fullJson: "전체 JSON",
    fullJsonDescription: "브라우저에 저장된 편집 내용을 현재 데이터에 병합한 결과입니다.",
    svgsJsonDescription: "현재 세트의 그림입니다. cases.json의 svgId로 연결되며 svgs.json에 저장합니다.",
    fullJsonTitle: "cases.json 출력",
    group: "그룹",
    list: "목록",
    dragPreset: "드래그하여 프리셋 순서 변경",
    dragAlgorithm: "핸들을 드래그하여 ALG 순서 변경",
    noImage: "이미지없음",
    noFilteredAlgorithms: "필터 결과에 보이는 공식이 없습니다.",
    noShortcuts: "등록된 바로가기가 없습니다.",
    noSavedPresets: "저장한 프리셋 없음",
    noSelectedAlgorithms: "선택된 공식이 없습니다.",
    nextAlgorithm: "다음 공식",
    noRecords: "아직 기록 없음",
    noSetup: "등록된 setup이 없습니다.",
    other: "기타",
    pinPreset: "프리셋 고정",
    openPanel: "패널 열기",
    presetNamePlaceholder: "저장할 프리셋 이름 입력",
    presetName: "이름",
    savePresetChanges: "변경사항 저장",
    presetChangesConfirm: "다음 변경사항을 저장할까요?\n{changes}",
    presetChangeName: "이름 변경",
    presetChangeAdded: "{count}개 추가",
    presetChangeRemoved: "{count}개 제거",
    presetStoredCount: "저장됨 {count}개",
    presetChangeCounts: "변경 +{added} / −{removed}",
    presetAfterSaveCount: "저장 후 {count}개",
    addCurrentSelectionCount: "현재 선택 {count}개 추가",
    removeCurrentSelectionCount: "현재 선택 {count}개 제거",
    presets: "프리셋",
    presetShortcuts: "프리셋 바로가기",
    previousAlgorithm: "이전 공식",
    recordDetail: "기록 세부 보기",
    recordDetails: "기록 세부",
    moveRecordsLeft: "기록 왼쪽으로 이동",
    moveRecordsRight: "기록 오른쪽으로 이동",
    recog: "인식",
    resetJson: "JSON 초기화",
    resetJsonConfirm: "브라우저에 저장된 공식·메모 등 수정 JSON을 초기화할까요? 북마크와 프리셋은 유지됩니다.",
    resizePanel: "패널 폭 조절",
    resizeRecords: "기록 영역 크기 조절",
    restore: "복구",
    savedPresets: "저장한 프리셋",
    saveFiltered: "필터 저장",
    save: "저장",
    saveSelected: "선택 저장",
    search: "검색",
    searchPlaceholder: "이름, 공식, 스크램블 검색",
    selectAlgset: "해법 선택",
    selectCases: "케이스를 선택하세요.",
    selectedOnly: "선택만",
    selection: "선택",
    set: "세트",
    settings: "설정",
    license: "라이선스",
    notices: "고지",
    shown: "표시",
    exportMode: "출력 방식",
    home: "홈",
    probabilityTitle: "1L3T 그룹별 등장 확률",
    probabilityTotal: "합계",
    fullSkip: "L3T 스킵",
    probabilityNote: "Even과 Odd의 분수는 케이스 하나당 등장 확률입니다. O의 Even 확률에는 L3T 스킵이 포함됩니다.",
    seconds: "초",
    startDrill: "드릴 시작",
    drill: "드릴",
    quiz: "퀴즈",
    unsupported: "미지원",
    view: "보기",
    viewMode: "보기 모드",
    expandControls: "펼치기",
    unpinPreset: "프리셋 고정 해제",
    undoLast: "직전 취소",
    deleteAll: "전체 삭제",
    deleteAllConfirm: "모든 기록을 삭제할까요?",
    filteredShown: "필터",
    addCurrentSelection: "현재 선택 추가",
    removeCurrentSelection: "현재 선택 제거",
    shortcuts: "단축키",
    toggleDrillMode: "리캡/트레인 전환",
    showAnswer: "공식 보기",
    resetTimer: "타이머 초기화",
  },
  en: {
    addNote: "Add note",
    resetCaseRatingsConfirm: "Reset all ratings for this case? Times and notes will be kept.",
    goodPresent: "Has good ratings",
    badPresent: "Needs practice",
    minBadRatings: "Min. red thumbs",
    unrated: "Unrated",
    algorithmNotes: "ALG notes",
    moreNote: "Show more",
    lessNote: "Show less",

    case: "Case",
    reset: "Reset",
    session: "Session",
    statistics: "Statistics",
    practiceFilter: "Practice filters",
    excludeGood: "Exclude cases with good ratings",
    practiceTarget: "Practice targets",
    onlyBad: "Needs practice",
    onlyUnpracticed: "Only unpracticed cases",
    attempts: "Attempts",
    averageTime: "Average time",
    goodPractice: "Good practice",
    needsPractice: "Needs practice",
    noPracticeTargets: "No matching cases. Clear the filters.",

    viewpoint: "Viewpoint",
    defaultViewpoint: "Default",
    aufEnabled: "On",
    aufDisabled: "Off",
    all: "All",
    allJsonEditsDescription: "Only edited items saved in this browser across all alg sets.",
    allJsonEditsTitle: "Edited JSON",
    algorithm: "Algorithm",
    "auf.none": "None",
    "auf.random": "Random",
    "auf.u": "U",
    "auf.up": "U'",
    "auf.u2": "U2",
    answerPanel: "Answer Panel",
    liveDrill: "Live case view",
    resizeLiveDrill: "Resize case panel",
    bookmark: "bookmark",
    bookmarkBlueCloud: "Blue Cloud",
    bookmarkGreenMoon: "Green Moon",
    bookmarkRedSun: "Red Sun",
    bookmarkYellowStar: "Yellow Star",
    bookmarks: "Bookmarks",
    cancel: "Cancel",
    confirm: "Confirm",
    caseCount: "cases",
    clear: "Clear",
    clearFilters: "Reset Filters",
    close: "Close",
    closeDrill: "Close Drill",
    closeEdit: "Close Edit",
    closeExport: "Close Export",
    closePanel: "Close Panel",
    color: "Color",
    colorTheme: "Color Theme",
    appearance: "Appearance",
    appearanceSystem: "System",
    appearanceLight: "Light",
    appearanceDark: "Dark",
    baseSettings: "Default Settings",
    designTheme: "Design Theme",
    themeSeoul: "Seoul",
    themeKyoto: "Kyoto",
    themeKiyomizudera: "Kiyomizu-dera",
    themePokemon: "Pokémon",
    themeKirby: "Kirby",
    themeMitsuri: "Mitsuri",
    themeReze: "Reze",
    themeInori: "Inori Yuzuriha",
    compact: "Compact",
    closeRecords: "Close Records",
    copy: "Copy",
    detail: "Detail",
    deleteAlgorithm: "Delete Algorithm",
    delete: "Delete",
    deletePreset: "Delete Preset",
    deletePresetConfirm: "Delete \"{name}\" preset?",
    deleteRecord: "Delete Record",
    deleteRecordConfirm: "Delete this record?",
    download: "Download",
    cspProbability: "Probability",
    cspCountPlusOne: "Counting +1",
    cspCountNone: "No extra counting",
    cspSetupPending: "Odd/Even setups pending · Drills will be available once setups are added.",
    drillComplete: "Drill Complete",
    drillMode: "Drill Mode",
    drillOrder: "Order",
    "drillOrder.random": "Random",
    "drillOrder.sequential": "Sequential",
    "drillOrder.uniform": "Uniform",
    "drillOrder.weighted": "Weighted",
    weightTitle: "Weighted practice",
    weightRule: "Practice each case twice, then compare its last five solves or fewer with the average across cases.",
    weightWarmup: "Equal practice until every case has two solves.",
    weightForced: "Required",
    weightForceRule: "If the lowest count trails the next distinct count by 4 or more, practice each tied case once in random order.",
    weightRecent: "Recent average",
    weightBaseline: "Overall average",
    weightRatio: "Relative time",
    weightNext: "Next count at selection",
    weightGap: "Gap at selection",
    weightPending: "Required cases left",
    focusMode: "Focus mode",
    focusMinutes: "Practice time (minutes)",
    focusStart: "Start",
    focusStop: "Stop",
    focusCount: "Practice solves",
    focusCountUnit: " reps",
    focusMinuteUnit: " min",
    focusDone: "Practice complete",
    drillShuffleHint: "Space or touch to shuffle again",
    drillStartHint: "Space or touch",
    drillStopHint: "Space or touch to stop",
    duplicatePresetName: "A preset with the same name already exists in this alg set.",
    exclude: "Exclude",
    editAlgorithm: "Edit Algorithm",
    edit: "Edit",
    imageSimulator: "Image · Simulator",
    editJson: "Edited ALG JSON",
    customExport: "Export custom JSON",
    customImport: "Import custom JSON",
    customDefault: "Default (no import)",
    customLoaded: "Imported JSON",
    customConfirm: "Replace edited algorithms, notes, images, selection presets and slides across all sets? Items missing from the file will be removed.",
    customError: "Could not process custom JSON. Check the file format and available storage.",
    editSetup: "Edit setup",
    editsOnly: "Edits Only",
    editsOnlyDescription: "Only edited cases saved in this browser.",
    editsOnlyTitle: "Edits Only",
    filter: "Filter",
    collapseControls: "Collapse",
    formulaFolder: "Algorithm Folder",
    fullJson: "Full JSON",
    fullJsonDescription: "Current data merged with edits saved in this browser.",
    svgsJsonDescription: "Images for the current set. Save as svgs.json; cases link to them by svgId.",
    fullJsonTitle: "cases.json",
    group: "group",
    list: "List",
    dragAlgorithm: "Drag handle to reorder algorithms",
    noImage: "No image",
    noFilteredAlgorithms: "No algorithms are visible in the filter results.",
    noShortcuts: "No shortcuts saved.",
    noSavedPresets: "No saved presets",
    noSelectedAlgorithms: "No algorithms selected.",
    nextAlgorithm: "Next Algorithm",
    noRecords: "No records yet",
    noSetup: "No setup saved.",
    other: "Other",
    pinPreset: "Pin Preset",
    openPanel: "Open Panel",
    presetNamePlaceholder: "Preset name",
    presetName: "Name",
    savePresetChanges: "Save Changes",
    presetChangesConfirm: "Save these changes?\n{changes}",
    presetChangeName: "Rename preset",
    presetChangeAdded: "Add {count}",
    presetChangeRemoved: "Remove {count}",
    presetStoredCount: "Saved {count}",
    presetChangeCounts: "Changes +{added} / −{removed}",
    presetAfterSaveCount: "After save {count}",
    addCurrentSelectionCount: "Add {count} selected",
    removeCurrentSelectionCount: "Remove {count} selected",
    presets: "Presets",
    presetShortcuts: "Preset Shortcuts",
    previousAlgorithm: "Previous Algorithm",
    recordDetail: "record details",
    recordDetails: "Record Details",
    moveRecordsLeft: "Move Records Left",
    moveRecordsRight: "Move Records Right",
    recog: "recog",
    resetJson: "Reset JSON",
    resetJsonConfirm: "Reset edited JSON, including algorithms and notes, saved in this browser? Bookmarks and presets will be kept.",
    resizePanel: "Resize Panel",
    resizeRecords: "Resize Records",
    restore: "Restore",
    savedPresets: "Saved presets",
    saveFiltered: "Save Filter",
    save: "Save",
    saveSelected: "Save Selected",
    search: "Search",
    searchPlaceholder: "Search name, algorithm, scramble",
    selectAlgset: "Select Alg Set",
    selectCases: "Select cases.",
    selectedOnly: "Selected Only",
    selection: "Selection",
    set: "Set",
    settings: "Settings",
    license: "License",
    notices: "Notices",
    shown: "Shown",
    exportMode: "Export Mode",
    home: "Home",
    probabilityTitle: "1L3T group probabilities",
    probabilityTotal: "Total",
    fullSkip: "L3T skip",
    probabilityNote: "Fractions show the probability of each individual case. O-even includes the L3T skip.",
    seconds: "seconds",
    startDrill: "Start Drill",
    drill: "Drill",
    quiz: "Quiz",
    unsupported: "Unsupported",
    view: "View",
    viewMode: "View Mode",
    expandControls: "Expand",
    unpinPreset: "Unpin Preset",
    undoLast: "Undo Last",
    deleteAll: "Delete All",
    deleteAllConfirm: "Delete all records?",
    filteredShown: "Filtered Shown",
    addCurrentSelection: "Add Current Selection",
    removeCurrentSelection: "Remove Current Selection",
    shortcuts: "Shortcuts",
    toggleDrillMode: "Toggle Recap/Train",
    showAnswer: "Show Algorithm",
    resetTimer: "Reset Timer",
  },
  ja: {
    addNote: "メモを追加",
    resetCaseRatingsConfirm: "このケースの評価をすべてリセットしますか？タイムとメモは保持されます。",
    goodPresent: "満足した記録あり",
    badPresent: "追加練習の評価あり",
    minBadRatings: "赤い評価の最小数",
    unrated: "評価なし",
    algorithmNotes: "ALGメモ",
    moreNote: "もっと見る",
    lessNote: "折りたたむ",

    case: "ケース",
    reset: "リセット",
    session: "セッション",
    statistics: "統計",
    practiceFilter: "練習フィルター",
    excludeGood: "評価済みケースを除外",
    practiceTarget: "練習対象",
    onlyBad: "追加練習のみ",
    onlyUnpracticed: "未練習のケースのみ",
    attempts: "出現回数",
    averageTime: "平均タイム",
    goodPractice: "満足した練習",
    needsPractice: "追加練習が必要",
    noPracticeTargets: "条件に合うケースがありません。フィルターを解除してください。",

    viewpoint: "視点",
    defaultViewpoint: "基本",
    aufEnabled: "有効",
    aufDisabled: "無効",
    all: "すべて",
    allJsonEditsDescription: "すべての手順セットから、このブラウザに保存された編集内容のみを集めた結果です。",
    allJsonEditsTitle: "編集JSON",
    algorithm: "アルゴリズム",
    "auf.none": "なし",
    "auf.random": "ランダム",
    "auf.u": "U",
    "auf.up": "U'",
    "auf.u2": "U2",
    answerPanel: "答えパネル",
    liveDrill: "現在のケースをリアルタイム表示",
    resizeLiveDrill: "ケースパネルのサイズを調整",
    bookmark: "bookmark",
    bookmarkBlueCloud: "青い雲",
    bookmarkGreenMoon: "緑の月",
    bookmarkRedSun: "赤い太陽",
    bookmarkYellowStar: "黄色い星",
    bookmarks: "ブックマーク",
    cancel: "キャンセル",
    confirm: "確定",
    caseCount: "件",
    clear: "解除",
    clearFilters: "フィルターリセット",
    close: "閉じる",
    closeDrill: "ドリルを閉じる",
    closeEdit: "編集を閉じる",
    closeExport: "出力を閉じる",
    closePanel: "パネルを閉じる",
    color: "色",
    colorTheme: "カラーテーマ",
    appearance: "表示モード",
    appearanceSystem: "システム",
    appearanceLight: "ライト",
    appearanceDark: "ダーク",
    baseSettings: "基本設定",
    designTheme: "デザインテーマ",
    themeSeoul: "ソウル",
    themeKyoto: "京都",
    themeKiyomizudera: "清水寺",
    themePokemon: "ポケモン",
    themeKirby: "カービィ",
    themeMitsuri: "蜜璃",
    themeReze: "レゼ",
    themeInori: "楪いのり",
    compact: "簡易",
    closeRecords: "記録を閉じる",
    copy: "コピー",
    detail: "詳細",
    deleteAlgorithm: "アルゴリズム削除",
    delete: "削除",
    deletePreset: "プリセット削除",
    deletePresetConfirm: "「{name}」プリセットを削除しますか？",
    deleteRecord: "記録削除",
    deleteRecordConfirm: "この記録を削除しますか？",
    download: "ダウンロード",
    cspProbability: "確率",
    cspCountPlusOne: "カウント +1",
    cspCountNone: "追加カウントなし",
    cspSetupPending: "Odd/Evenセットアップ準備中 · 追加後にドリルを利用できます。",
    drillComplete: "ドリル完了",
    drillMode: "ドリルモード",
    drillOrder: "出題",
    "drillOrder.random": "ランダム",
    "drillOrder.sequential": "順番",
    "drillOrder.uniform": "均等",
    "drillOrder.weighted": "可変",
    weightTitle: "可変出題",
    weightRule: "全ケースを2回ずつ均等に出題した後、直近最大5回の平均を基準平均と比較します。",
    weightWarmup: "全ケースが2回に達するまで均等に出題します。",
    weightForced: "強制出題",
    weightForceRule: "最少回数と次に少ない回数の差が4回以上なら、最少の全ケースをランダムに1回ずつ出題します。",
    weightRecent: "直近の平均",
    weightBaseline: "基準平均",
    weightRatio: "平均比",
    weightNext: "選定時の次の最少回数",
    weightGap: "選定時の差",
    weightPending: "残りの強制出題対象",
    focusMode: "集中モード",
    focusMinutes: "練習時間（分）",
    focusStart: "開始",
    focusStop: "終了",
    focusCount: "練習回数",
    focusCountUnit: "回",
    focusMinuteUnit: "分",
    focusDone: "練習完了",
    drillShuffleHint: "Spaceまたはタッチで再シャッフル",
    drillStartHint: "Spaceまたはタッチ",
    drillStopHint: "Spaceまたはタッチで停止",
    duplicatePresetName: "同じ手順セット内に同じ名前のプリセットが既にあります。",
    exclude: "除外",
    editAlgorithm: "アルゴリズム編集",
    edit: "編集",
    imageSimulator: "画像 · シミュレーター",
    editJson: "編集済みALG JSON",
    customExport: "カスタムJSONを書き出す",
    customImport: "カスタムJSONを読み込む",
    customDefault: "初期状態（未読み込み）",
    customLoaded: "読み込み済みJSON",
    customConfirm: "全セットの編集済み手順、メモ、画像、選択プリセット、スライドを置き換えます。ファイルにない項目は削除されます。続けますか？",
    customError: "カスタムJSONの処理に失敗しました。ファイル形式と空き容量を確認してください。",
    editSetup: "setup編集",
    editsOnly: "編集分のみ",
    editsOnlyDescription: "このブラウザに保存された編集ケースのみを集めた結果です。",
    editsOnlyTitle: "編集分のみ出力",
    filter: "フィルター",
    collapseControls: "折りたたむ",
    formulaFolder: "手順フォルダー",
    fullJson: "全体JSON",
    fullJsonDescription: "このブラウザに保存された編集内容を現在のデータに反映した結果です。",
    svgsJsonDescription: "現在のセットの画像です。svgs.jsonに保存し、ケースのsvgIdで参照します。",
    fullJsonTitle: "cases.json出力",
    group: "group",
    list: "リスト",
    dragAlgorithm: "ハンドルをドラッグしてALGを並べ替え",
    noImage: "画像なし",
    noFilteredAlgorithms: "フィルター結果に表示されている手順がありません。",
    noShortcuts: "登録されたショートカットはありません。",
    noSavedPresets: "保存済みプリセットなし",
    noSelectedAlgorithms: "選択された手順がありません。",
    nextAlgorithm: "次の手順",
    noRecords: "記録はまだありません",
    noSetup: "登録されたsetupがありません。",
    other: "その他",
    pinPreset: "プリセット固定",
    openPanel: "パネルを開く",
    presetNamePlaceholder: "保存するプリセット名",
    presetName: "名前",
    savePresetChanges: "変更を保存",
    presetChangesConfirm: "次の変更を保存しますか？\n{changes}",
    presetChangeName: "名前を変更",
    presetChangeAdded: "{count}件追加",
    presetChangeRemoved: "{count}件削除",
    presetStoredCount: "保存済み {count}件",
    presetChangeCounts: "変更 +{added} / −{removed}",
    presetAfterSaveCount: "保存後 {count}件",
    addCurrentSelectionCount: "現在の選択 {count}件を追加",
    removeCurrentSelectionCount: "現在の選択 {count}件を削除",
    presets: "プリセット",
    presetShortcuts: "プリセットショートカット",
    previousAlgorithm: "前の手順",
    recordDetail: "記録詳細を見る",
    recordDetails: "記録詳細",
    moveRecordsLeft: "記録を左に移動",
    moveRecordsRight: "記録を右に移動",
    recog: "recog",
    resetJson: "JSONリセット",
    resetJsonConfirm: "このブラウザに保存された手順・メモなどの編集JSONをリセットしますか？ブックマークとプリセットは保持されます。",
    resizePanel: "パネル幅を調整",
    resizeRecords: "記録エリアのサイズを調整",
    restore: "復元",
    savedPresets: "保存済みプリセット",
    saveFiltered: "フィルター保存",
    save: "保存",
    saveSelected: "選択を保存",
    search: "検索",
    searchPlaceholder: "名前、手順、スクランブルを検索",
    selectAlgset: "手順セット選択",
    selectCases: "ケースを選択してください。",
    selectedOnly: "選択のみ",
    selection: "選択",
    set: "セット",
    settings: "設定",
    license: "ライセンス",
    notices: "表記",
    shown: "表示",
    exportMode: "出力方式",
    home: "ホーム",
    probabilityTitle: "1L3T グループ別出現確率",
    probabilityTotal: "合計",
    fullSkip: "L3Tスキップ",
    probabilityNote: "分数は各ケースの出現確率です。OのEvenにはL3Tスキップを含みます。",
    seconds: "秒",
    startDrill: "ドリル開始",
    drill: "ドリル",
    quiz: "クイズ",
    unsupported: "未対応",
    view: "表示",
    viewMode: "表示モード",
    expandControls: "展開する",
    unpinPreset: "プリセット固定解除",
    undoLast: "直前を取り消す",
    deleteAll: "すべて削除",
    deleteAllConfirm: "すべての記録を削除しますか？",
    filteredShown: "フィルター表示",
    addCurrentSelection: "現在の選択を追加",
    removeCurrentSelection: "現在の選択を削除",
    shortcuts: "ショートカット",
    toggleDrillMode: "Recap/Trainを切替",
    showAnswer: "手順を見る",
    resetTimer: "タイマーをリセット",
  },
};
const DRILL_AUF_FIXED_MOVES = {
  u: "U",
  up: "U'",
  u2: "U2",
};

function isDrillCompactLayout() {
  return window.matchMedia("(max-width: 720px)").matches;
}

function initialViewMode() {
  const saved = loadJson("viewModeV3", "");
  if (VIEW_MODES.has(saved)) return saved;
  return loadJson("detailModeV2", "compact") === "full" ? "full" : "compact";
}

function initialAccentTheme() {
  const saved = loadJson("accentTheme", "blue");
  return ACCENT_THEMES.has(saved) ? saved : "blue";
}

function initialAppearance() {
  const saved = loadJson("appearance", "system");
  return APPEARANCES.has(saved) ? saved : "system";
}

function initialDesignTheme() {
  const saved = loadJson("designTheme", "default");
  return DESIGN_THEMES.has(saved) ? saved : "default";
}

function initialLanguage() {
  const saved = loadJson("language", "ko");
  return LANGUAGES.has(saved) ? saved : "ko";
}

function t(key) {
  return UI_LABELS[state.language]?.[key] || UI_LABELS.ko[key] || key;
}

function formatCaseCount(count) {
  const value = Number.isFinite(count) ? count : 0;
  return state.language === "en" ? `${value} ${t("caseCount")}` : `${value}${t("caseCount")}`;
}

function formatCaseProgress(current, total) {
  return state.language === "en" ? `${current}/${total} ${t("caseCount")}` : `${current}/${total}${t("caseCount")}`;
}

function syncAppHeaderHeight() {
  const header = document.querySelector(".app-header");
  document.documentElement.style.setProperty("--app-header-height", `${header?.offsetHeight || 0}px`);
}

function drillAufLabel(mode) {
  return t(`auf.${mode}`);
}

const elements = {
  datasetName: document.getElementById("datasetName"),
  probabilityButton: document.getElementById("probabilityButton"),
  probabilityDialog: document.getElementById("probabilityDialog"),
  datasetSelect: document.getElementById("datasetSelect"),
  homeButton: document.getElementById("homeButton"),
  languageButton: document.getElementById("languageButton"),
  languagePopover: document.getElementById("languagePopover"),
  languageOptions: [...document.querySelectorAll("[data-language]")],
  homeSettingsButton: document.getElementById("homeSettingsButton"),
  homeSettingsBackdrop: document.getElementById("homeSettingsBackdrop"),
  homeSettingsPopover: document.getElementById("homeSettingsPopover"),
  confirmDesignThemeButton: document.getElementById("confirmDesignThemeButton"),
  baseSettingsSection: document.getElementById("baseSettingsSection"),
  accentThemeButtons: [...document.querySelectorAll(".accent-theme-button")],
  appearanceButtons: [...document.querySelectorAll(".appearance-buttons button")],
  designThemeButtons: [...document.querySelectorAll(".design-theme-button")],
  homeView: document.getElementById("homeView"),
  datasetHomeGrid: document.getElementById("datasetHomeGrid"),
  presetShortcutSection: document.getElementById("presetShortcutSection"),
  presetShortcutGrid: document.getElementById("presetShortcutGrid"),
  presetShortcutEmpty: document.getElementById("presetShortcutEmpty"),
  searchInput: document.getElementById("searchInput"),
  appSidebar: document.getElementById("appSidebar"),
  sidebarOpenButton: document.getElementById("sidebarOpenButton"),
  sidebarResizeHandle: document.getElementById("sidebarResizeHandle"),
  toolbarControls: document.getElementById("toolbarControls"),
  toolbarToggleButton: document.getElementById("toolbarToggleButton"),
  filterMenuButtons: [...document.querySelectorAll(".filter-menu-button")],
  groupFilterOptions: document.getElementById("groupFilterOptions"),
  recognitionFilterOptions: document.getElementById("recognitionFilterOptions"),
  bookmarkFilterOptions: document.getElementById("bookmarkFilterOptions"),
  drillFilterOptions: document.getElementById("drillFilterOptions"),
  drillFilterChoices: document.getElementById("drillFilterChoices"),
  algMinBadRatingsInput: document.getElementById("algMinBadRatingsInput"),
  viewModeButtons: [...document.querySelectorAll(".view-mode-button")],
  favoritePresetList: document.getElementById("favoritePresetList"),
  favoritePresetNameInput: document.getElementById("favoritePresetNameInput"),
  saveSelectedPresetButton: document.getElementById("saveSelectedPresetButton"),
  saveFilteredPresetButton: document.getElementById("saveFilteredPresetButton"),
  selectedOnlyButton: document.getElementById("selectedOnlyButton"),
  selectAllCardsButton: document.getElementById("selectAllCardsButton"),
  clearSelectedCardsButton: document.getElementById("clearSelectedCardsButton"),
  exportJsonButton: document.getElementById("exportJsonButton"),
  exportPanelTitle: document.getElementById("exportPanelTitle"),
  exportPanelDescription: document.getElementById("exportPanelDescription"),
  clearFiltersButton: document.getElementById("clearFiltersButton"),
  exportPanel: document.getElementById("exportPanel"),
  exportJsonText: document.getElementById("exportJsonText"),
  copyJsonButton: document.getElementById("copyJsonButton"),
  downloadJsonButton: document.getElementById("downloadJsonButton"),
  resetJsonButton: document.getElementById("resetJsonButton"),
  closeExportButton: document.getElementById("closeExportButton"),
  emptyState: document.getElementById("emptyState"),
  summary: document.getElementById("summary"),
  caseGrid: document.getElementById("caseGrid"),
  caseDetail: document.getElementById("caseDetail"),
  presetEditModal: document.getElementById("presetEditModal"),
  caseCardTemplate: document.getElementById("caseCardTemplate"),
  practiceActions: document.getElementById("practiceActions"),
  practiceSelectionHint: document.getElementById("practiceSelectionHint"),
  quizStartButton: document.getElementById("quizStartButton"),
  quizOverlay: document.getElementById("quizOverlay"),
  quizCloseButton: document.getElementById("quizCloseButton"),
  quizRecapModeButton: document.getElementById("quizRecapModeButton"),
  quizTrainModeButton: document.getElementById("quizTrainModeButton"),
  quizOrderButton: document.getElementById("quizOrderButton"),
  quizOrderPanel: document.getElementById("quizOrderPanel"),
  quizOrderButtons: [...document.querySelectorAll("[data-quiz-order]")],
  quizProgressText: document.getElementById("quizProgressText"),
  quizResume: document.getElementById("quizResume"),
  quizResumeButton: document.getElementById("quizResumeButton"),
  quizNewButton: document.getElementById("quizNewButton"),
  quizQuestion: document.getElementById("quizQuestion"),
  quizImage: document.getElementById("quizImage"),
  quizAnswerReveal: document.getElementById("quizAnswerReveal"),
  quizChoices: document.getElementById("quizChoices"),
  quizPreviousButton: document.getElementById("quizPreviousButton"),
  quizAnswerActions: document.getElementById("quizAnswerActions"),
  quizDetailButton: document.getElementById("quizDetailButton"),
  quizNextButton: document.getElementById("quizNextButton"),
  quizResult: document.getElementById("quizResult"),
  quizResultSummary: document.getElementById("quizResultSummary"),
  quizWrongList: document.getElementById("quizWrongList"),
  quizRetryButton: document.getElementById("quizRetryButton"),
  quizRestartButton: document.getElementById("quizRestartButton"),
  drillStartButton: document.getElementById("drillStartButton"),
  drillOverlay: document.getElementById("drillOverlay"),
  focusDialog: document.getElementById("focusDialog"),
  focusMinutes: document.getElementById("focusMinutes"),
  focusCount: document.getElementById("focusCount"),
  focusButton: document.getElementById("focusButton"),
  focusRemaining: document.getElementById("focusRemaining"),
  focusStop: document.getElementById("focusStop"),
  focusComplete: document.getElementById("focusComplete"),
  focusSummary: document.getElementById("focusSummary"),
  drillProgressText: document.getElementById("drillProgressText"),
  drillRecapModeButton: document.getElementById("drillRecapModeButton"),
  drillTrainModeButton: document.getElementById("drillTrainModeButton"),
  drillRandomAufButton: document.getElementById("drillRandomAufButton"),
  drillAufPanel: document.getElementById("drillAufPanel"),
  drillAufDialog: document.getElementById("drillAufDialog"),
  drillAufCloseButton: document.getElementById("drillAufCloseButton"),
  drillAufModeButtons: [...document.querySelectorAll("[data-auf-mode]")],
  drillOrderButton: document.getElementById("drillOrderButton"),
  drillOrderPanel: document.getElementById("drillOrderPanel"),
  drillOrderButtons: [...document.querySelectorAll("[data-drill-order]")],
  drillCurrentCaseText: document.getElementById("drillCurrentCaseText"),
  drillSetupText: document.getElementById("drillSetupText"),
  drillMain: document.getElementById("drillMain"),
  drillBody: document.querySelector(".drill-body"),
  drillResizeHandle: document.getElementById("drillResizeHandle"),
  drillHistoryPanel: document.querySelector(".drill-history-panel"),
  drillHistorySideButton: document.getElementById("drillHistorySideButton"),
  drillTimerText: document.getElementById("drillTimerText"),
  drillHintText: document.getElementById("drillHintText"),
  drillTimesText: document.getElementById("drillTimesText"),
  drillClearResultsButton: document.getElementById("drillClearResultsButton"),
  drillToggleHistoryButton: document.getElementById("drillToggleHistoryButton"),
  drillExcludeGoodInput: document.getElementById("drillExcludeGoodInput"),
  drillTargetInputs: [...document.querySelectorAll("input[name=drillTarget]")],
  drillMinBadRatingsInput: document.getElementById("drillMinBadRatingsInput"),
  drillResetFilterButton: document.getElementById("drillResetFilterButton"),
  drillFilterCount: document.getElementById("drillFilterCount"),
  drillSessionTab: document.getElementById("drillSessionTab"),
  drillStatsTab: document.getElementById("drillStatsTab"),
  drillStatsPanel: document.getElementById("drillStatsPanel"),
  drillResultList: document.getElementById("drillResultList"),
  drillShowAnswerButton: document.getElementById("drillShowAnswerButton"),
  drillLiveButton: document.getElementById("drillLiveButton"),
  drillLivePanel: document.getElementById("drillLivePanel"),
  drillLiveContent: document.getElementById("drillLiveContent"),
  drillLiveHandle: document.getElementById("drillLiveHandle"),
  drillUndoButton: document.getElementById("drillUndoButton"),
  drillCloseButton: document.getElementById("drillCloseButton"),
  drillShortcutButton: document.getElementById("drillShortcutButton"),
  drillShortcutPanel: document.getElementById("drillShortcutPanel"),
};

const state = {
  entries: null,
  dataset: null,
  key: "",
  query: "",
  groupFilters: new Set(),
  recognitionFilters: new Set(),
  bookmarkFilters: new Set(),
  drillFilters: new Set(),
  minBadRatings: DEFAULT_MIN_BAD_RATINGS,
  caseRatings: new Map(),
  algorithmNotes: new Map(),
  imageOverrides: new Map(),
  allImageOverrides: new Map(),
  viewMode: initialViewMode(),
  accentTheme: initialAccentTheme(),
  appearance: initialAppearance(),
  designTheme: initialDesignTheme(),
  language: initialLanguage(),
  sidebarOpen: loadJson("sidebarOpen", true),
  sidebarWidth: loadJson("sidebarWidth", DEFAULT_SIDEBAR_WIDTH),
  toolbarControlsCollapsed: loadJson("toolbarControlsCollapsed", false) === true,
  columns: DEFAULT_COLUMNS,
  imagesVisible: true,
  imageSize: DEFAULT_IMAGE_SIZE,
  editingCaseId: "",
  selectedCaseId: "",
  selectedCards: new Set(),
  selectedOnly: false,
  bookmarks: new Map(),
  edits: new Map(),
  selectionPresets: [],
  activeSelectionPresetId: "",
  editingSelectionPresetId: "",
  editingSelectionPresetDraft: null,
  pendingScrollY: null,
  scrollSaveTimer: 0,
  openFilterMenu: "",
  isHomeView: true,
  quiz: {
    active: false,
    screen: "question",
    mode: "recap",
    orderMode: "random",
    selectionIds: [],
    sourceIds: [],
    pool: [],
    queue: [],
    questions: [],
    index: 0,
    round: 0,
    initialResult: null,
    pendingSession: null,
  },
  drill: {
    active: false,
    mode: "recap",
    aufMode: "none",
    viewpoints: ["none"],
    orderMode: "random",
    weighted: false,
    forcedGroup: null,
    historyWidth: loadJson("drillHistoryWidth", DEFAULT_DRILL_HISTORY_WIDTH),
    historySide: loadJson("drillHistorySide", "right") === "left" ? "left" : "right",
    source: [],
    queue: [],
    index: 0,
    currentSetup: "",
    timerStatus: "idle",
    startedAt: 0,
    elapsedMs: 0,
    displayMs: 0,
    results: [],
    historyExpanded: !isDrillCompactLayout(),
    filters: normalizeDrillFilters(),
    recordTab: "session",
    statsSort: { key: "name", descending: false },
    tickHandle: 0,
    completed: false,
  },
};
const imageEngineWindows = new Set();
window.name = "alg-note-main";


function applyAccentTheme() {
  const accent = state.accentTheme;
  document.documentElement.dataset.accentTheme = accent;
  for (const button of elements.accentThemeButtons) {
    const active = button.dataset.accentTheme === accent;
    button.classList.toggle("is-active", active);
    button.setAttribute("aria-pressed", active ? "true" : "false");
  }
}

function applyAppearance() {
  const baseScheme = state.appearance === "system"
    ? (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light")
    : state.appearance;
  const scheme = state.designTheme === "default" ? baseScheme : (DARK_DESIGN_THEMES.has(state.designTheme) ? "dark" : "light");
  document.documentElement.dataset.appearance = state.appearance;
  document.documentElement.dataset.colorScheme = scheme;
  document.querySelector('meta[name="theme-color"]').content = state.designTheme === "default"
    ? (scheme === "dark" ? "#12161d" : "#fbf8ff")
    : getComputedStyle(document.documentElement).getPropertyValue("--bg").trim();
  for (const button of elements.appearanceButtons) {
    const active = button.dataset.appearance === state.appearance;
    button.classList.toggle("is-active", active);
    button.setAttribute("aria-pressed", active ? "true" : "false");
  }
}

function applyDesignTheme() {
  document.documentElement.dataset.designTheme = state.designTheme;
  elements.baseSettingsSection?.classList.toggle("is-active", state.designTheme === "default");
  for (const button of elements.designThemeButtons) {
    const active = button.dataset.designTheme === state.designTheme;
    button.classList.toggle("is-active", active);
    button.setAttribute("aria-pressed", active ? "true" : "false");
  }
  applyAppearance();
  applyAccentTheme();
}

function makeLanguageIcon(language) {
  if (language === "en") {
    const icon = document.createElement("span");
    icon.className = "language-icon language-globe";
    icon.setAttribute("aria-hidden", "true");
    icon.textContent = "🌐";
    return icon;
  }

  const icon = document.createElement("img");
  icon.className = "language-icon";
  icon.src = LANGUAGE_ICON_SOURCES[language];
  icon.alt = "";
  icon.setAttribute("aria-hidden", "true");
  return icon;
}

function applyLanguage() {
  document.documentElement.lang = state.language;
  window.AlgNoteCustomJson.updateStatus(t);
  window.AlgNoteLocale = { language: state.language, labels: UI_LABELS[state.language] };
  elements.languageButton.replaceChildren(
    makeLanguageIcon(state.language),
    document.createTextNode(LANGUAGE_NAMES[state.language]),
  );

  for (const option of elements.languageOptions) {
    const active = option.dataset.language === state.language;
    option.classList.toggle("is-active", active);
    option.setAttribute("aria-pressed", active ? "true" : "false");
  }

  for (const node of document.querySelectorAll("[data-i18n]")) {
    const textKey = node.dataset.i18nText || node.dataset.i18n;
    const attrKeys = (node.dataset.i18nAttr || "").split(":").filter(Boolean);
    if (!node.dataset.i18nText && !attrKeys.length) node.textContent = t(textKey);
    if (node.dataset.i18nText) node.textContent = t(textKey);
    for (const attr of attrKeys) node.setAttribute(attr, t(node.dataset.i18n));
  }

  elements.homeSettingsButton.setAttribute("aria-label", t("settings"));
  elements.homeSettingsButton.title = t("settings");
  elements.languageButton.setAttribute("aria-label", LANGUAGE_NAMES[state.language]);
  elements.languageButton.title = LANGUAGE_NAMES[state.language];
  updateToolbarControls();
  updateSidebarLayout();
  updateFilterMenuButtons();
  updateExportPanelText();
  updateDrillHistoryLayout();
  if (state.isHomeView) renderDatasetOptions();
  if (state.dataset) render();
}


function closeLanguageMenu() {
  elements.languagePopover.hidden = true;
  elements.languageButton.setAttribute("aria-expanded", "false");
}


function toggleLanguageMenu() {
  const willOpen = elements.languagePopover.hidden;
  elements.languagePopover.hidden = !willOpen;
  elements.languageButton.setAttribute("aria-expanded", willOpen ? "true" : "false");
  if (willOpen) closeHomeSettings();
}


function closeHomeSettings() {
  if (elements.homeSettingsPopover.hidden) return;
  elements.homeSettingsPopover.hidden = true;
  elements.homeSettingsBackdrop.hidden = true;
  elements.homeSettingsButton.setAttribute("aria-expanded", "false");
  state.designTheme = initialDesignTheme();
  applyDesignTheme();
}


function toggleHomeSettings() {
  const willOpen = elements.homeSettingsPopover.hidden;
  if (!willOpen) {
    closeHomeSettings();
    return;
  }
  elements.homeSettingsPopover.hidden = false;
  const top = elements.homeSettingsPopover.getBoundingClientRect().top;
  elements.homeSettingsPopover.style.maxHeight = `calc(100dvh - ${top + 10}px)`;
  elements.homeSettingsPopover.scrollTop = 0;
  elements.homeSettingsBackdrop.hidden = false;
  elements.homeSettingsButton.setAttribute("aria-expanded", "true");
  closeLanguageMenu();
}


function savePersonalState() {
  if (!state.key) return;
  const sourceKey = state.key === "FTO:tcp" ? "FTO:1l3t" : state.key;
  const shared = loadJson(`personal.${sourceKey}`, {});
  // A TCP save updates only its 18 cases, preserving other 1L3T edits.
  for (const field of ["edits", "algorithmNotes"]) {
    const values = { ...shared[field] };
    for (const item of state.dataset.cases) {
      if (state[field].has(item.id)) values[item.id] = state[field].get(item.id);
      else delete values[item.id];
    }
    shared[field] = values;
  }
  saveJson(`personal.${sourceKey}`, shared);
  saveJson(`personal.${state.key}`, {
    bookmarks: Object.fromEntries(state.bookmarks),
    ...(sourceKey === state.key ? { edits: shared.edits, algorithmNotes: shared.algorithmNotes } : {}),
    caseRatings: Object.fromEntries(state.caseRatings),
  });
}


function migrateFto1l3tTrailingAuf(saved) {
  if (!["FTO:1l3t", "FTO:tcp"].includes(state.key)) return;
  const migrationKey = "migrations.fto1l3tTrailingAuf20261112v2";
  if (loadJson(migrationKey, false)) return;
  let changed = false;
  const cases = state.key === "FTO:tcp"
    ? window.AlgNoteBundledData["1l3t"]["cases.json"].cases
    : state.dataset.cases;
  for (const item of cases) {
    const edit = saved.edits?.[item.id];
    if (!edit || !/ U'?$/.test(item.scramble)) continue;
    if (edit.scramble !== item.scramble.replace(/ U'?$/, "")) continue;
    edit.scramble = item.scramble;
    changed = true;
  }
  if (changed) saveJson("personal.FTO:1l3t", saved);
  saveJson(migrationKey, true);
}


function loadPersonalState() {
  const saved = loadJson(`personal.${state.key}`, { favorites: [] });
  const shared = state.key === "FTO:tcp" ? loadJson("personal.FTO:1l3t", {}) : saved;
  migrateFto1l3tTrailingAuf(shared);
  state.bookmarks = new Map(
    Object.entries(saved.bookmarks || {}).filter(([, value]) => BOOKMARK_TYPES.has(value)),
  );
  for (const id of saved.favorites || []) {
    if (!state.bookmarks.has(id)) state.bookmarks.set(id, "yellow-star");
  }
  const caseIds = new Set(state.dataset.cases.map((item) => item.id));
  state.edits = new Map(Object.entries(shared.edits || {}).filter(([id]) => caseIds.has(id)));
  state.caseRatings = new Map(Object.entries(saved.caseRatings || {}).map(([id, counts]) => [id, {
    good: Math.max(0, Number(counts?.good) || 0),
    bad: Math.max(0, Number(counts?.bad) || 0),
  }]));
  state.algorithmNotes = new Map(state.dataset.cases
    .filter((item) => item.algorithmNotes && typeof item.algorithmNotes === "object")
    .map((item) => [item.id, item.algorithmNotes]));
  for (const [id, notes] of Object.entries(shared.algorithmNotes || {})) {
    if (caseIds.has(id)) state.algorithmNotes.set(id, notes);
  }
}


function selectionPresetKey(key = state.key) {
  return `selectionPresets.${key}`;
}


function loadSelectionPresets() {
  const saved = loadJson(selectionPresetKey(), { presets: [], activePresetId: "" });
  let migrated = false;
  state.selectionPresets = (saved.presets || [])
    .filter((preset) => preset && preset.name)
    .map((preset) => ({
      id: preset.id ? String(preset.id) : makePresetId(),
      name: String(preset.name),
      selectedCards: Array.isArray(preset.selectedCards) ? preset.selectedCards.map(String) : [],
      pinned: preset.pinned === true,
    }))
    .map((preset, index, presets) => {
      const original = (saved.presets || [])[index];
      if (!original?.id) migrated = true;
      if (original?.pinned !== preset.pinned) migrated = true;
      while (presets.find((entry) => entry !== preset && entry.id === preset.id)) {
        preset.id = makePresetId();
        migrated = true;
      }
      return preset;
    });
  state.activeSelectionPresetId = state.selectionPresets.some((preset) => preset.id === saved.activePresetId)
    ? saved.activePresetId
    : "";
  if (migrated) saveSelectionPresets();
}


function saveSelectionPresets() {
  if (!state.key) return;
  saveJson(selectionPresetKey(), {
    presets: state.selectionPresets,
    activePresetId: state.activeSelectionPresetId,
  });
}


function renderSelectionPresetOptions() {
  elements.favoritePresetList.replaceChildren();

  if (!state.selectionPresets.length) {
    const empty = document.createElement("p");
    empty.className = "preset-empty";
    empty.textContent = t("noSavedPresets");
    elements.favoritePresetList.append(empty);
  }

  const presets = state.selectionPresets
    .map((preset, index) => ({ preset, index }))
    .sort((a, b) => Number(b.preset.pinned) - Number(a.preset.pinned) || a.index - b.index)
    .map((entry) => entry.preset);

  for (const preset of presets) {
    const item = document.createElement("div");
    item.className = "preset-item";
    item.classList.toggle("is-active", preset.id === state.activeSelectionPresetId);
    item.classList.toggle("is-pinned", preset.pinned);
    item.dataset.presetId = preset.id;
    item.setAttribute("role", "listitem");

    const applyButton = document.createElement("button");
    applyButton.className = "preset-apply-button";
    applyButton.type = "button";
    applyButton.dataset.presetAction = "apply";

    const name = document.createElement("span");
    name.textContent = preset.name;
    const count = document.createElement("strong");
    count.textContent = formatCaseCount(preset.selectedCards.length);
    const text = document.createElement("span");
    text.className = "preset-file-text";
    text.append(name, count);

    const pinButton = document.createElement("button");
    pinButton.className = "preset-file-icon-button";
    pinButton.type = "button";
    pinButton.dataset.presetAction = "pin";
    pinButton.setAttribute("aria-label", `${preset.name} ${preset.pinned ? t("unpinPreset") : t("pinPreset")}`);
    pinButton.setAttribute("aria-pressed", preset.pinned ? "true" : "false");
    pinButton.title = preset.pinned ? t("unpinPreset") : t("pinPreset");
    const icon = document.createElement("span");
    icon.className = "preset-file-icon";
    icon.setAttribute("aria-hidden", "true");
    pinButton.append(icon);
    applyButton.append(text);

    const deleteButton = document.createElement("button");
    deleteButton.className = "preset-delete-button";
    deleteButton.type = "button";
    deleteButton.dataset.presetAction = "delete";
    deleteButton.setAttribute("aria-label", `${preset.name} ${t("deletePreset")}`);
    deleteButton.title = t("delete");
    deleteButton.textContent = "×";

    const editButton = document.createElement("button");
    editButton.className = "preset-edit-button";
    editButton.type = "button";
    editButton.dataset.presetAction = "edit";
    editButton.setAttribute("aria-expanded", state.editingSelectionPresetId === preset.id ? "true" : "false");
    editButton.textContent = t("edit");

    const handle = window.AlgNotePresetDrag(item, String(preset.pinned === true), (rows) => {
      const reordered = rows.map(row => state.selectionPresets.find(entry => entry.id === row.dataset.presetId));
      let index = 0;
      state.selectionPresets = state.selectionPresets.map(entry => (entry.pinned === true) === (preset.pinned === true) ? reordered[index++] : entry);
      saveSelectionPresets();
      renderPresetShortcuts();
    }, t("dragPreset"));
    item.append(handle, pinButton, applyButton, editButton, deleteButton);
    elements.favoritePresetList.append(item);
  }

  renderPresetEditModal();

  elements.selectedOnlyButton.classList.toggle("is-active", state.selectedOnly);
  elements.selectedOnlyButton.setAttribute("aria-pressed", state.selectedOnly ? "true" : "false");
}


function renderPresetEditModal() {
  elements.presetEditModal.replaceChildren();
  const draft = state.editingSelectionPresetDraft;
  const preset = state.selectionPresets.find((entry) => entry.id === state.editingSelectionPresetId);
  if (!draft || !preset || draft.id !== preset.id) {
    elements.presetEditModal.hidden = true;
    return;
  }

  elements.presetEditModal.hidden = false;
  elements.presetEditModal.dataset.presetId = preset.id;

  const title = document.createElement("h2");
  title.textContent = `${t("presets")} ${t("edit")}`;

  const closeButton = document.createElement("button");
  closeButton.className = "preset-edit-close-button";
  closeButton.type = "button";
  closeButton.dataset.presetAction = "close-edit";
  closeButton.setAttribute("aria-label", t("close"));
  closeButton.textContent = "×";

  const nameLabel = document.createElement("label");
  nameLabel.className = "preset-edit-name-label";
  nameLabel.textContent = t("presetName");
  const nameInput = document.createElement("input");
  nameInput.type = "text";
  nameInput.value = draft.name;
  nameInput.setAttribute("aria-label", t("presetNamePlaceholder"));
  nameInput.dataset.presetEditName = "";
  nameLabel.append(nameInput);

  const { addedCount, removedCount } = presetEditChangeCounts(preset, draft);
  const caseSummary = document.createElement("p");
  caseSummary.className = "preset-edit-case-summary";
  const storedCount = document.createElement("span");
  storedCount.textContent = t("presetStoredCount").replace("{count}", preset.selectedCards.length);
  caseSummary.append(storedCount);
  if (addedCount || removedCount) {
    const changes = document.createElement("span");
    changes.textContent = t("presetChangeCounts")
      .replace("{added}", addedCount)
      .replace("{removed}", removedCount);
    const afterSaveCount = document.createElement("span");
    afterSaveCount.textContent = t("presetAfterSaveCount").replace("{count}", draft.selectedCards.length);
    caseSummary.append(changes, afterSaveCount);
  }

  const selectionActions = document.createElement("div");
  selectionActions.className = "preset-edit-selection-actions";
  const addButton = document.createElement("button");
  addButton.type = "button";
  addButton.dataset.presetAction = "add-current-selection";
  addButton.textContent = t("addCurrentSelectionCount").replace("{count}", state.selectedCards.size);
  const removeButton = document.createElement("button");
  removeButton.type = "button";
  removeButton.dataset.presetAction = "remove-current-selection";
  removeButton.textContent = t("removeCurrentSelectionCount").replace("{count}", state.selectedCards.size);
  selectionActions.append(addButton, removeButton);

  const saveChangesButton = document.createElement("button");
  saveChangesButton.className = "preset-edit-save-button";
  saveChangesButton.type = "button";
  saveChangesButton.dataset.presetAction = "save-changes";
  saveChangesButton.textContent = t("savePresetChanges");

  elements.presetEditModal.append(title, closeButton, nameLabel, caseSummary, selectionActions, saveChangesButton);
}


function makePresetId() {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}


function hasDuplicatePresetName(name, exceptPresetId = "") {
  const normalized = name.trim().toLocaleLowerCase();
  return state.selectionPresets.some((preset) => preset.id !== exceptPresetId && preset.name.trim().toLocaleLowerCase() === normalized);
}


function presetEditChangeSummary(preset, draft) {
  const { addedCount, removedCount } = presetEditChangeCounts(preset, draft);
  const changes = [];
  if (preset.name !== draft.name) changes.push(t("presetChangeName"));
  if (addedCount) changes.push(t("presetChangeAdded").replace("{count}", addedCount));
  if (removedCount) changes.push(t("presetChangeRemoved").replace("{count}", removedCount));
  return changes;
}


function presetEditChangeCounts(preset, draft) {
  const originalIds = new Set(preset.selectedCards);
  const editedIds = new Set(draft.selectedCards);
  const addedCount = [...editedIds].filter((id) => !originalIds.has(id)).length;
  const removedCount = [...originalIds].filter((id) => !editedIds.has(id)).length;
  return { addedCount, removedCount };
}


function applySelectionPreset(preset) {
  state.selectedCards = new Set(preset.selectedCards);
  state.selectedOnly = true;
  state.selectedCaseId = "";
  state.activeSelectionPresetId = preset.id;
  saveSelectionPresets();
  render();
}


function applySelectionPresetById(presetId) {
  const preset = state.selectionPresets.find((entry) => entry.id === presetId);
  if (!preset) return false;
  applySelectionPreset(preset);
  return true;
}


function saveSelectionPresetFromIds(cardIds, emptyMessage) {
  const selectedCards = [...new Set(cardIds.map(String))];
  if (!selectedCards.length) {
    window.alert(emptyMessage);
    return;
  }

  const name = elements.favoritePresetNameInput.value.trim();
  if (!name) {
    elements.favoritePresetNameInput.focus();
    return;
  }
  if (hasDuplicatePresetName(name)) {
    window.alert(t("duplicatePresetName"));
    elements.favoritePresetNameInput.focus();
    return;
  }

  const preset = {
    id: makePresetId(),
    name,
    selectedCards,
    pinned: false,
  };
  state.selectionPresets.push(preset);
  state.activeSelectionPresetId = preset.id;
  elements.favoritePresetNameInput.value = "";
  saveSelectionPresets();
  renderPresetShortcuts();
  render();
}


function recognitionList(value) {
  if (Array.isArray(value)) return value.filter(Boolean).map((item) => String(item));
  return value ? [String(value)] : [];
}


function sameStringArray(a, b) {
  if (a.length !== b.length) return false;
  return a.every((value, index) => value === b[index]);
}


function recognitionValueForJson(values) {
  if (!values.length) return "";
  return values;
}


function applyCaseEdit(item) {
  const edit = state.edits.get(item.id);
  if (!edit) return item;
  const tags = { ...(typeof item.tags === "object" && !Array.isArray(item.tags) ? item.tags : {}) };
  if (state.dataset.algset !== "f2l" && Object.prototype.hasOwnProperty.call(edit, "recognition")) {
    const recognitions = recognitionList(edit.recognition);
    if (recognitions.length) {
      tags.recognition = recognitionValueForJson(recognitions);
    } else {
      delete tags.recognition;
    }
  }
  return {
    ...item,
    scramble: edit.scramble,
    algorithms: edit.algorithms,
    tags,
  };
}


function effectiveCases() {
  return state.dataset.cases.map((item) => {
    const edited = applyCaseEdit(item);
    const image = state.imageOverrides.get(item.id);
    return image ? { ...edited, imageState: image.imageState, svg: image.svg } : edited;
  });
}


async function loadImageOverrides() {
  const key = state.key;
  try {
    const records = await window.AlgNoteImageStore.list();
    if (state.key !== key) return;
    state.allImageOverrides = new Map();
    for (const record of records) {
      if (!state.allImageOverrides.has(record.dataset)) state.allImageOverrides.set(record.dataset, new Map());
      state.allImageOverrides.get(record.dataset).set(record.caseId, {
        svg: record.svg || record.imageState?.svg,
        imageState: imageStateForJson(record.imageState),
      });
    }
    state.imageOverrides = state.allImageOverrides.get(key === "FTO:tcp" ? "FTO:1l3t" : key) || new Map();
    if (!elements.exportPanel.hidden) updateExportPanel();
    if (!state.editingCaseId) render();
  } catch (error) {
    console.error("이미지 불러오기 실패", error);
  }
}


function matchesQuery(item, query) {
  if (!query) return true;
  const tagValues = Array.isArray(item.tags) ? item.tags : Object.values(item.tags || {}).flatMap(recognitionList);
  const haystack = [
    item.id,
    item.name,
    item.groupName,
    item.scramble,
    item.csp?.u.name,
    item.csp?.d.name,
    item.csp?.notes,
    ...item.algorithms,
    ...item.scrambles,
    ...tagValues,
  ].join(" ").toLowerCase();
  return haystack.includes(query);
}


function filteredCases() {
  const query = state.query.trim().toLowerCase();
  return effectiveCases().filter((item) => {
    const groupOk = state.groupFilters.size === 0 || state.groupFilters.has(item.group);
    const recognitionOk =
      state.recognitionFilters.size === 0 ||
      recognitionList(item.tags?.recognition).some((value) => state.recognitionFilters.has(value));
    const bookmarkOk = state.bookmarkFilters.size === 0 || state.bookmarkFilters.has(state.bookmarks.get(item.id));
    const queryOk = matchesQuery(item, query);
    const selectedOk = !state.selectedOnly || state.selectedCards.has(item.id);
    const ratings = state.caseRatings.get(item.id) || { good: 0, bad: 0 };
    const drillOk = (!state.drillFilters.has("unrated") || (!ratings.good && !ratings.bad))
      && (!state.drillFilters.has("good") || ratings.good > 0)
      && (!state.drillFilters.has("bad") || ratings.bad >= state.minBadRatings);
    return groupOk && recognitionOk && bookmarkOk && queryOk && selectedOk && drillOk;
  });
}


function visibleCases() {
  const savedSelectedOnly = state.selectedOnly;
  state.selectedOnly = false;
  const rows = filteredCases();
  state.selectedOnly = savedSelectedOnly;
  return rows;
}


function selectedDrillCases() {
  if (!state.dataset) return [];
  const selectedIds = new Set(state.selectedCards);
  return effectiveCases().filter((item) => selectedIds.has(item.id));
}


function shuffledItems(items) {
  const result = [...items];
  for (let index = result.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [result[index], result[swapIndex]] = [result[swapIndex], result[index]];
  }
  return result;
}


function randomItem(values) {
  return values[Math.floor(Math.random() * values.length)];
}


function quizStateKey(key = state.key) {
  return `quizState.${key}`;
}


function quizOrderModeKey(key = state.key) {
  return `quizOrderMode.${key}`;
}


function normalizeQuizOrderMode(mode) {
  return QUIZ_ORDER_MODES.has(mode) ? mode : "random";
}


function loadQuizOrderMode() {
  return normalizeQuizOrderMode(loadJson(quizOrderModeKey(), "random"));
}


function saveQuizOrderMode(mode) {
  state.quiz.orderMode = normalizeQuizOrderMode(mode);
  if (state.key) saveJson(quizOrderModeKey(), state.quiz.orderMode);
}


function primaryAlgorithm(item) {
  return (item?.algorithms || []).map((value) => String(value).trim()).find(Boolean) || "";
}


function makeQuizSnapshot(item, order) {
  return {
    id: item.id,
    name: item.name,
    group: item.group,
    groupName: item.groupName,
    algorithm: primaryAlgorithm(item),
    recognition: recognitionList(item.tags?.recognition),
    order,
  };
}


function quizSelectionMatches(sourceIds) {
  if (!Array.isArray(sourceIds) || sourceIds.length !== state.selectedCards.size) return false;
  const selected = new Set(state.selectedCards);
  return sourceIds.every((id) => selected.has(id));
}


function validQuizSession(saved) {
  return saved && typeof saved === "object"
    && ["recap", "train"].includes(saved.mode)
    && quizSelectionMatches(saved.selectionIds || saved.sourceIds)
    && Array.isArray(saved.pool)
    && Array.isArray(saved.queue)
    && saved.queue.length > 0
    && Array.isArray(saved.questions);
}


function saveQuizState() {
  if (!state.key || !state.quiz.sourceIds.length || state.quiz.screen === "resume") return;
  saveJson(quizStateKey(), {
    mode: state.quiz.mode,
    orderMode: state.quiz.orderMode,
    screen: state.quiz.screen,
    selectionIds: state.quiz.selectionIds,
    sourceIds: state.quiz.sourceIds,
    pool: state.quiz.pool,
    queue: state.quiz.queue,
    questions: state.quiz.questions,
    index: state.quiz.index,
    round: state.quiz.round,
    initialResult: state.quiz.initialResult,
  });
}


function restoreQuizSession(saved) {
  state.quiz.mode = saved.mode;
  state.quiz.orderMode = normalizeQuizOrderMode(saved.orderMode);
  state.quiz.screen = saved.screen === "result" ? "result" : "question";
  state.quiz.selectionIds = (saved.selectionIds || saved.sourceIds).map(String);
  state.quiz.sourceIds = saved.sourceIds.map(String);
  state.quiz.pool = saved.pool;
  state.quiz.queue = saved.queue.map(String);
  state.quiz.questions = saved.questions;
  state.quiz.index = Math.min(Math.max(0, Number(saved.index) || 0), Math.max(0, state.quiz.questions.length - 1));
  state.quiz.round = Math.max(0, Number(saved.round) || 0);
  state.quiz.initialResult = saved.initialResult || null;
  state.quiz.pendingSession = null;
}


function commonAlgorithmPrefix(left, right) {
  const leftTokens = String(left).trim().split(/\s+/).filter(Boolean);
  const rightTokens = String(right).trim().split(/\s+/).filter(Boolean);
  let length = 0;
  while (length < leftTokens.length && leftTokens[length] === rightTokens[length]) length += 1;
  return length;
}


function sharesRecognition(left, right) {
  const values = new Set(left || []);
  return (right || []).some((value) => values.has(value));
}


function quizDistractors(answer) {
  const candidates = state.quiz.pool
    .filter((item) => item.id !== answer.id && item.algorithm && item.algorithm !== answer.algorithm)
    .map((item) => ({
      item,
      sameGroup: item.group === answer.group ? 1 : 0,
      sameRecognition: sharesRecognition(item.recognition, answer.recognition) ? 1 : 0,
      prefix: commonAlgorithmPrefix(item.algorithm, answer.algorithm),
      distance: Math.abs(item.order - answer.order),
      tie: Math.random(),
    }))
    .sort((left, right) => right.sameGroup - left.sameGroup
      || right.sameRecognition - left.sameRecognition
      || right.prefix - left.prefix
      || left.distance - right.distance
      || left.tie - right.tie);
  const seen = new Set([answer.algorithm]);
  const choices = [];
  for (const candidate of candidates) {
    if (seen.has(candidate.item.algorithm)) continue;
    seen.add(candidate.item.algorithm);
    choices.push(candidate.item.algorithm);
    if (choices.length === 3) break;
  }
  return choices;
}


function makeQuizQuestion(caseId) {
  const answer = state.quiz.pool.find((item) => item.id === caseId);
  if (!answer) return null;
  return {
    caseId,
    correctAlgorithm: answer.algorithm,
    options: shuffledItems([answer.algorithm, ...quizDistractors(answer)]),
    selectedAlgorithm: "",
    correct: null,
  };
}


function ensureQuizQuestion(index) {
  while (state.quiz.questions.length <= index && state.quiz.questions.length < state.quiz.queue.length) {
    const question = makeQuizQuestion(state.quiz.queue[state.quiz.questions.length]);
    if (!question) break;
    state.quiz.questions.push(question);
  }
  return state.quiz.questions[index] || null;
}


function nextTrainingCaseId() {
  const source = state.quiz.sourceIds;
  const previousId = state.quiz.queue[state.quiz.queue.length - 1];
  const candidates = source.length > 1 ? source.filter((id) => id !== previousId) : source;
  return randomItem(candidates);
}


function startNewQuiz(mode = "recap", sourceIds = null, round = 0, initialResult = null) {
  const cases = effectiveCases();
  const selectedIds = sourceIds || cases.filter((item) => state.selectedCards.has(item.id)).map((item) => item.id);
  const selected = new Set(selectedIds);
  const pool = cases.map(makeQuizSnapshot).filter((item) => item.algorithm);
  const validSourceIds = pool.filter((item) => selected.has(item.id)).map((item) => item.id);
  if (!validSourceIds.length) return;
  state.quiz.active = true;
  state.quiz.screen = "question";
  state.quiz.mode = mode;
  state.quiz.selectionIds = [...state.selectedCards];
  state.quiz.sourceIds = validSourceIds;
  state.quiz.pool = pool;
  const orderedIds = mode === "recap" && state.quiz.orderMode === "sequential"
    ? validSourceIds
    : shuffledItems(validSourceIds);
  state.quiz.queue = mode === "train" ? [orderedIds[0]] : orderedIds;
  state.quiz.questions = [];
  state.quiz.index = 0;
  state.quiz.round = round;
  state.quiz.initialResult = initialResult;
  state.quiz.pendingSession = null;
  ensureQuizQuestion(0);
  saveQuizState();
  renderQuiz();
}


function openQuiz() {
  if (!state.selectedCards.size) return;
  state.quiz.orderMode = loadQuizOrderMode();
  const saved = loadJson(quizStateKey(), null);
  state.quiz.active = true;
  if (validQuizSession(saved)) {
    state.quiz.mode = saved.mode;
    state.quiz.screen = "resume";
    state.quiz.pendingSession = saved;
    renderQuiz();
    return;
  }
  startNewQuiz("recap");
}


function closeQuiz() {
  saveQuizState();
  closeQuizOrderPanel();
  state.quiz.active = false;
  state.quiz.pendingSession = null;
  document.body.classList.remove("is-quiz-active");
  elements.quizOverlay.hidden = true;
  updatePracticeActions();
}


function closeQuizOrderPanel() {
  elements.quizOrderPanel.hidden = true;
  elements.quizOrderButton.setAttribute("aria-expanded", "false");
}


function toggleQuizOrderPanel() {
  if (state.quiz.mode === "train") return;
  const willOpen = elements.quizOrderPanel.hidden;
  elements.quizOrderPanel.hidden = !willOpen;
  elements.quizOrderButton.setAttribute("aria-expanded", willOpen ? "true" : "false");
}


function updateQuizOrderControls() {
  const mode = normalizeQuizOrderMode(state.quiz.orderMode);
  const disabled = state.quiz.mode === "train";
  if (state.quiz.orderMode !== mode) saveQuizOrderMode(mode);
  elements.quizOrderButton.textContent = `${t("drillOrder")}:${t(`drillOrder.${mode}`)}`;
  elements.quizOrderButton.disabled = disabled;
  elements.quizOrderButton.classList.toggle("is-active", mode === "sequential");
  elements.quizOrderButton.setAttribute("aria-pressed", mode === "sequential" ? "true" : "false");
  if (disabled) closeQuizOrderPanel();
  for (const button of elements.quizOrderButtons) {
    const active = button.dataset.quizOrder === mode;
    button.disabled = disabled;
    button.classList.toggle("is-active", active);
    button.setAttribute("aria-pressed", active ? "true" : "false");
  }
}


function currentQuizQuestion() {
  return state.quiz.questions[state.quiz.index] || null;
}


function quizResultData() {
  const questions = state.quiz.questions.filter((question) => question.selectedAlgorithm);
  const correct = questions.filter((question) => question.correct).length;
  return { correct, total: questions.length, wrong: questions.filter((question) => !question.correct) };
}


function showQuizResult() {
  if (!state.quiz.round) state.quiz.initialResult = quizResultData();
  state.quiz.screen = "result";
  saveQuizState();
  renderQuiz();
}


function advanceQuiz() {
  const question = currentQuizQuestion();
  if (!question?.selectedAlgorithm) return;
  if (state.quiz.mode === "recap" && state.quiz.index === state.quiz.queue.length - 1) {
    showQuizResult();
    return;
  }
  if (state.quiz.mode === "train" && state.quiz.index === state.quiz.queue.length - 1) {
    state.quiz.queue.push(nextTrainingCaseId());
  }
  ensureQuizQuestion(state.quiz.index + 1);
  state.quiz.index += 1;
  saveQuizState();
  renderQuiz();
}


function answerQuiz(algorithm) {
  const question = currentQuizQuestion();
  if (!question || question.selectedAlgorithm) return;
  question.selectedAlgorithm = algorithm;
  question.correct = algorithm === question.correctAlgorithm;
  saveQuizState();
  renderQuiz();
}


function updatePracticeActions() {
  const hidden = state.isHomeView || state.drill.active || state.quiz.active;
  const hasSelection = state.selectedCards.size > 0;
  elements.practiceActions.hidden = hidden;
  elements.practiceSelectionHint.hidden = hasSelection;
  elements.quizStartButton.disabled = !hasSelection;
  elements.drillStartButton.disabled = !hasSelection;
  elements.quizStartButton.title = hasSelection ? t("quiz") : t("selectCases");
  elements.drillStartButton.title = hasSelection ? t("startDrill") : t("selectCases");
  elements.quizStartButton.setAttribute("aria-label", elements.quizStartButton.title);
  elements.drillStartButton.setAttribute("aria-label", elements.drillStartButton.title);
}


function renderQuizResult() {
  const result = quizResultData();
  const percent = result.total ? Math.round((result.correct / result.total) * 100) : 0;
  elements.quizResultSummary.replaceChildren();
  const initial = state.quiz.initialResult || result;
  const lines = [`최초 결과: ${initial.correct} / ${initial.total}`];
  if (state.quiz.round) lines.push(`오답 다시 풀기: ${result.correct} / ${result.total}`);
  lines.push(`정답률 ${percent}% · 정답 ${result.correct} · 오답 ${result.total - result.correct}`);
  for (const value of lines) {
    const line = document.createElement("p");
    line.textContent = value;
    elements.quizResultSummary.append(line);
  }
  elements.quizWrongList.replaceChildren();
  const seen = new Set();
  for (const question of result.wrong) {
    if (seen.has(question.caseId)) continue;
    seen.add(question.caseId);
    const item = state.quiz.pool.find((entry) => entry.id === question.caseId);
    const button = document.createElement("button");
    button.type = "button";
    button.dataset.quizDetailId = question.caseId;
    button.textContent = item ? `${item.groupName} · ${item.name}` : question.caseId;
    elements.quizWrongList.append(button);
  }
  if (!result.wrong.length) {
    const empty = document.createElement("p");
    empty.textContent = "모든 문제를 맞혔습니다.";
    elements.quizWrongList.append(empty);
  }
  elements.quizRetryButton.hidden = !result.wrong.length;
}


function renderQuiz() {
  document.body.classList.toggle("is-quiz-active", state.quiz.active);
  elements.quizOverlay.hidden = !state.quiz.active;
  if (!state.quiz.active) return;
  updatePracticeActions();
  updateQuizOrderControls();
  elements.quizRecapModeButton.classList.toggle("is-active", state.quiz.mode === "recap");
  elements.quizTrainModeButton.classList.toggle("is-active", state.quiz.mode === "train");
  elements.quizResume.hidden = state.quiz.screen !== "resume";
  elements.quizQuestion.hidden = state.quiz.screen !== "question";
  elements.quizResult.hidden = state.quiz.screen !== "result";
  if (state.quiz.screen === "resume") {
    elements.quizProgressText.textContent = "";
    return;
  }
  if (state.quiz.screen === "result") {
    elements.quizProgressText.textContent = "결과";
    renderQuizResult();
    return;
  }
  const question = ensureQuizQuestion(state.quiz.index);
  if (!question) return;
  const snapshot = state.quiz.pool.find((item) => item.id === question.caseId);
  const liveItem = effectiveCases().find((item) => item.id === question.caseId);
  elements.quizProgressText.textContent = state.quiz.mode === "train"
    ? `${state.quiz.index + 1}문제째`
    : `${state.quiz.index + 1} / ${state.quiz.queue.length}`;
  elements.quizImage.innerHTML = liveItem?.svg || "";
  elements.quizImage.classList.toggle("is-missing", !liveItem?.svg);
  const showCaseName = state.quiz.mode === "recap" && state.quiz.orderMode === "sequential";
  elements.quizAnswerReveal.hidden = !showCaseName && !question.selectedAlgorithm;
  elements.quizAnswerReveal.textContent = showCaseName
    ? `[${snapshot?.groupName || t("other")}] ${snapshot?.name || question.caseId}`
    : (question.selectedAlgorithm ? `${snapshot?.groupName || ""} · ${snapshot?.name || question.caseId}` : "");
  elements.quizChoices.replaceChildren();
  for (const algorithm of question.options) {
    const button = document.createElement("button");
    button.type = "button";
    button.dataset.quizAlgorithm = algorithm;
    button.textContent = algorithm;
    button.disabled = Boolean(question.selectedAlgorithm);
    if (question.selectedAlgorithm) {
      button.classList.toggle("is-correct", algorithm === question.correctAlgorithm);
      button.classList.toggle("is-wrong", algorithm === question.selectedAlgorithm && !question.correct);
    }
    elements.quizChoices.append(button);
  }
  elements.quizPreviousButton.disabled = state.quiz.index === 0;
  elements.quizAnswerActions.hidden = !question.selectedAlgorithm;
  elements.quizNextButton.textContent = state.quiz.mode === "recap" && state.quiz.index === state.quiz.queue.length - 1
    ? "결과 보기"
    : "다음 문제";
}


function drillAufModeKey(key = state.key) {
  return `drillAufMode.${key}`;
}


function drillOrderModeKey(key = state.key) {
  return `drillOrderMode.${key}`;
}


function drillStateKey(key = state.key) {
  return `drillState.${key}`;
}


function drillCaseIds(items) {
  return items.map((item) => item.id);
}


function drillCasesFromIds(ids) {
  if (!Array.isArray(ids)) return [];
  const byId = new Map(effectiveCases().map((item) => [item.id, item]));
  return ids.map((id) => byId.get(id)).filter(Boolean);
}


function saveDrillState() {
  if (!state.key || !state.drill.source.length) return;
  saveJson(drillStateKey(), {
    sourceIds: drillCaseIds(state.drill.source),
    queueIds: drillCaseIds(state.drill.queue),
    index: state.drill.index,
    mode: state.drill.mode,
    aufMode: state.drill.aufMode,
    viewpoints: state.drill.viewpoints,
    ftoViewpointVersion: isFtoDrill() ? 2 : undefined,
    orderMode: state.drill.orderMode,
    displayMs: state.drill.displayMs,
    currentSetup: state.drill.currentSetup,
    results: state.drill.results,
    forcedGroup: state.drill.forcedGroup,
    historyExpanded: state.drill.historyExpanded,
    filters: state.drill.filters,
    recordTab: state.drill.recordTab,
    completed: state.drill.completed,
  });
}


function restoreDrillState() {
  state.drill.forcedGroup = null;
  state.drill.source = [];
  state.drill.queue = [];
  state.drill.results = [];
  state.drill.filters = normalizeDrillFilters();
  state.drill.recordTab = "session";
  const saved = loadJson(drillStateKey(), null);
  if (!saved || typeof saved !== "object") return;

  const source = drillCasesFromIds(saved.sourceIds);
  const queue = drillCasesFromIds(saved.queueIds);
  if (!source.length) return;

  state.drill.source = source;
  state.drill.forcedGroup = saved.forcedGroup ?? null;
  state.drill.filters = normalizeDrillFilters(saved.filters);
  state.drill.recordTab = saved.recordTab === "stats" ? "stats" : "session";
  state.drill.queue = queue;
  state.drill.index = Math.min(Math.max(0, Number(saved.index) || 0), Math.max(0, queue.length - 1));
  state.drill.mode = ["recap", "train"].includes(saved.mode) ? saved.mode : "recap";
  state.drill.aufMode = normalizeDrillAufMode(saved.aufMode);
  state.drill.viewpoints = normalizeDrillViewpoints(saved.viewpoints);
  state.drill.orderMode = normalizeDrillOrderMode(saved.orderMode);
  state.drill.displayMs = Math.max(0, Number(saved.displayMs) || 0);
  state.drill.results = Array.isArray(saved.results)
    ? saved.results.filter((result) => result && typeof result.caseId === "string")
    : [];
  let migratedRatings = false;
  for (const result of state.drill.results) {
    if (["good", "bad"].includes(result.rating) && !result.ratingCounted) {
      adjustCaseRating(result.caseId, result.rating, 1);
      result.ratingCounted = true;
      migratedRatings = true;
    }
  }
  state.drill.historyExpanded = typeof saved.historyExpanded === "boolean"
    ? saved.historyExpanded
    : !isDrillCompactLayout();
  state.drill.completed = !queue.length || Boolean(saved.completed);
  const legacySetup = (isZbll() && !Array.isArray(saved.viewpoints))
    || (isFtoDrill() && saved.ftoViewpointVersion !== 2 && (
      state.drill.viewpoints.some((value) => value !== "none")
      || (!saved.ftoViewpointApplied && state.drill.aufMode !== "none")
    ));
  state.drill.currentSetup = state.drill.completed
    ? ""
    : (!legacySetup && typeof saved.currentSetup === "string" && saved.currentSetup)
      || makeDrillSetup(currentDrillItem());
  if (isZbll()) state.drill.currentSetup = simplifyCubeSetup(state.drill.currentSetup);
  state.drill.timerStatus = "idle";
  state.drill.elapsedMs = 0;
  if (migratedRatings) {
    savePersonalState();
    saveDrillState();
  }
}


function drillSourceMatchesSelection(selected) {
  return selected.length === state.drill.source.length
    && selected.every((item) => state.drill.source.some((sourceItem) => sourceItem.id === item.id));
}


function normalizeDrillOrderMode(mode) {
  return DRILL_ORDER_MODES.has(mode) ? mode : "random";
}


function loadDrillOrderMode() {
  return normalizeDrillOrderMode(loadJson(drillOrderModeKey(), "random"));
}


function saveDrillOrderMode(mode) {
  state.drill.orderMode = normalizeDrillOrderMode(mode);
  if (state.key) saveJson(drillOrderModeKey(), state.drill.orderMode);
}


function drillWeights(items, stats) {
  const counts = items.map(({ id }) => stats.get(id).timedCount);
  const minimum = Math.min(...counts);
  if (minimum < 2 || !items.length) {
    state.drill.forcedGroup = null;
    return null;
  }

  // Keep tied cases together even after the first solve changes the next-lowest count.
  let group = state.drill.forcedGroup;
  const pending = new Set(group?.ids);
  let forced = items.filter(({ id }) => pending.has(id) && stats.get(id).timedCount <= group.minimum);
  if (!forced.length) {
    const next = Math.min(...counts.filter((count) => count > minimum));
    group = null;
    if (Number.isFinite(next) && next - minimum >= 4) {
      forced = items.filter(({ id }) => stats.get(id).timedCount === minimum);
      group = { ids: drillCaseIds(forced), minimum, next };
    }
    state.drill.forcedGroup = group;
  }
  const averages = new Map();
  for (const item of items) {
    const times = stats.get(item.id).recent;
    averages.set(item.id, times.reduce((sum, ms) => sum + ms, 0) / times.length);
  }
  const baseline = [...averages.values()].reduce((sum, ms) => sum + ms, 0) / averages.size;
  const weights = new Map(items.map(({ id }) => {
    const average = averages.get(id);
    const weight = average <= baseline ? 1
      : average >= baseline * 1.5 ? 4 : average >= baseline * 1.2 ? 3 : 2;
    return [id, weight];
  }));
  return { weights, averages, baseline, forced, group };
}


function drillQueue(items, previousId) {
  const stats = drillCaseStatistics();
  items = filteredDrillCases(items, stats);
  if (state.drill.mode === "train" && state.drill.weighted && items.length > 1) {
    const plan = drillWeights(items, stats);
    const candidates = items.filter((item) => item.id !== previousId);
    if (!plan) {
      // Draw without repeats within each round, including after a reload or a record deletion.
      const count = (item) => stats.get(item.id).timedCount;
      const minimum = Math.min(...candidates.map(count));
      return [randomItem(candidates.filter((item) => count(item) === minimum))];
    }
    const { weights, forced } = plan;
    const required = forced.filter((item) => item.id !== previousId);
    if (required.length) return [randomItem(required)];
    let draw = Math.random() * candidates.reduce((sum, item) => sum + weights.get(item.id), 0);
    for (const item of candidates) {
      draw -= weights.get(item.id);
      if (draw < 0) return [item];
    }
    return [candidates.at(-1)];
  }
  return state.drill.mode === "recap" && state.drill.orderMode === "sequential"
    ? [...items]
    : shuffledItems(items);
}


function drillAufMoves(dataset = state.dataset) {
  const puzzle = String(dataset?.puzzle || "").toLowerCase();
  if (puzzle.includes("sq1")) return [];
  if (isFtoDrill(dataset)) return ["U", "U'"];
  if (puzzle.includes("3x3")) return ["U", "U'", "U2"];
  return [];
}


function supportsDrillAuf(dataset = state.dataset) {
  return drillAufMoves(dataset).length > 0;
}


function normalizeDrillAufMode(mode, dataset = state.dataset) {
  const value = DRILL_AUF_MODES.has(mode) ? mode : "none";
  if (supportsDrillViewpoints(dataset)) return value === "none" ? "none" : "random";
  if (value === "u2" && !drillAufMoves(dataset).includes("U2")) return "none";
  return value;
}


function loadDrillAufMode() {
  return normalizeDrillAufMode(loadJson(drillAufModeKey(), "none"));
}


function saveDrillAufMode(mode) {
  state.drill.aufMode = normalizeDrillAufMode(mode);
  if (state.key) saveJson(drillAufModeKey(), state.drill.aufMode);
}


function randomAufMove() {
  return randomItem(drillAufMoves());
}


function randomLeadingAufMove() {
  return randomItem(["", ...drillAufMoves()]);
}


function isZbll(dataset = state.dataset) {
  return dataset?.algset === "zbll";
}


function isFtoDrill(dataset = state.dataset) {
  return String(dataset?.puzzle || "").toLowerCase().includes("fto");
}


function supportsDrillViewpoints(dataset = state.dataset) {
  return isZbll(dataset) || isFtoDrill(dataset);
}


function normalizeDrillViewpoints(values) {
  const options = isFtoDrill() ? FTO_VIEWPOINTS : DRILL_VIEWPOINTS;
  const selected = options.filter((value) => Array.isArray(values) && values.includes(value));
  return selected.length ? selected : ["none"];
}


function makeFtoDrillSetup(setup, viewpoint, front) {
  const faces = {
    "+120": { L: "R", R: "B", B: "L", F: "BR", BR: "BL", BL: "F" },
    "-120": { L: "B", B: "R", R: "L", F: "BL", BL: "BR", BR: "F" },
  }[viewpoint];
  const rotated = faces ? setup.replace(/B[RrLl]|[LFRB]/g, (face) => faces[face.toUpperCase()]) : setup;
  if (!front) return rotated;
  const moves = rotated.split(/\s+/);
  let turns = front === "U" ? 1 : 2;
  while (moves[0] === "U" || moves[0] === "U'") {
    turns += moves.shift() === "U" ? 1 : 2;
  }
  return [["", "U", "U'"][turns % 3], ...moves].filter(Boolean).join(" ");
}


function simplifyCubeSetup(setup) {
  const moves = [];
  for (const move of setup.trim().split(/\s+/).filter(Boolean)) {
    const match = /^([URFDLB])(2|')?$/.exec(move);
    const previous = moves[moves.length - 1];
    if (!match) {
      moves.push({ text: move });
      continue;
    }
    const turns = match[2] === "2" ? 2 : match[2] === "'" ? 3 : 1;
    if (previous?.face === match[1]) {
      const total = (previous.turns + turns) % 4;
      moves.pop();
      if (total) moves.push({ face: match[1], turns: total });
    } else {
      moves.push({ face: match[1], turns });
    }
  }
  return moves.map((move) => move.text || move.face + ["", "", "2", "'"][move.turns]).join(" ");
}


function makeDrillSetup(item) {
  const setup = (item?.scramble || "").trim();
  if (!setup) return t("noSetup");
  const mode = normalizeDrillAufMode(state.drill.aufMode);
  if (isZbll()) {
    const viewpoint = randomItem(normalizeDrillViewpoints(state.drill.viewpoints));
    const trailingAuf = { none: "", y: "U", y2: "U2", "y'": "U'" }[viewpoint];
    return simplifyCubeSetup([mode === "random" ? randomLeadingAufMove() : "", setup, trailingAuf].filter(Boolean).join(" "));
  }
  if (isFtoDrill()) {
    const viewpoint = randomItem(normalizeDrillViewpoints(state.drill.viewpoints));
    return makeFtoDrillSetup(setup, viewpoint, mode === "random" ? randomLeadingAufMove() : "");
  }
  if (mode === "none" || !supportsDrillAuf()) return setup;

  const front = randomLeadingAufMove();
  const back = mode === "random" ? randomAufMove() : DRILL_AUF_FIXED_MOVES[mode];
  return [front, setup, back].filter(Boolean).join(" ");
}


function currentDrillItem() {
  return state.drill.queue[state.drill.index] || null;
}


function setDrillMode(mode) {
  if (!["recap", "train"].includes(mode) || state.drill.mode === mode) return;
  state.drill.mode = mode;
  if (!state.drill.active) return;

  const source = state.drill.source.length ? state.drill.source : selectedDrillCases();
  state.drill.source = source;
  state.drill.queue = drillQueue(source);
  state.drill.index = 0;
  state.drill.currentSetup = makeDrillSetup(currentDrillItem());
  state.drill.completed = !state.drill.queue.length;
  resetDrillTimer();
  renderDrill();
}


function formatDrillTime(ms) {
  const totalHundredths = Math.round(Math.max(0, ms) / 10);
  const minutes = Math.floor(totalHundredths / 6000);
  const remainder = totalHundredths % 6000;
  const seconds = Math.floor(remainder / 100);
  const hundredths = String(remainder % 100).padStart(2, "0");
  const time = `${minutes ? String(seconds).padStart(2, "0") : seconds}.${hundredths}`;
  return minutes ? `${minutes}:${time}` : time;
}


function stopDrillTicker() {
  if (!state.drill.tickHandle) return;
  window.cancelAnimationFrame(state.drill.tickHandle);
  state.drill.tickHandle = 0;
}


function updateDrillTimerDisplay() {
  if (state.drill.timerStatus === "running") {
    state.drill.elapsedMs = performance.now() - state.drill.startedAt;
    state.drill.displayMs = state.drill.elapsedMs;
  }
  elements.drillTimerText.textContent = formatDrillTime(state.drill.displayMs);
}


function tickDrillTimer() {
  if (!state.drill.active || state.drill.timerStatus !== "running") return;
  updateDrillTimerDisplay();
  state.drill.tickHandle = window.requestAnimationFrame(tickDrillTimer);
}


function resetDrillTimer({ preserveDisplay = false } = {}) {
  stopDrillTicker();
  state.drill.timerStatus = "idle";
  state.drill.startedAt = 0;
  state.drill.elapsedMs = 0;
  if (!preserveDisplay) state.drill.displayMs = 0;
}


function makeDrillResult(item, elapsedMs) {
  return {
    id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
    caseId: item.id,
    caseName: item.name || item.id,
    groupName: item.groupName || "",
    setup: state.drill.currentSetup,
    elapsedMs,
    createdAt: Date.now(),
  };
}


function drillItemById(caseId) {
  return state.drill.queue.find((item) => item.id === caseId)
    || state.drill.source.find((item) => item.id === caseId)
    || effectiveCases().find((item) => item.id === caseId)
    || null;
}


function makeDrillRatingIcon(rating) {
  const icon = document.createElement("span");
  icon.className = `drill-rating-icon is-${rating}`;
  icon.setAttribute("aria-hidden", "true");
  return icon;
}


function adjustCaseRating(caseId, rating, delta) {
  if (!["good", "bad"].includes(rating)) return;
  const counts = { good: 0, bad: 0, ...state.caseRatings.get(caseId) };
  counts[rating] = Math.max(0, counts[rating] + delta);
  state.caseRatings.set(caseId, counts);
}


function removeResultRating(result) {
  if (!result?.rating || !result.ratingCounted) return;
  adjustCaseRating(result.caseId, result.rating, -1);
  result.ratingCounted = false;
  savePersonalState();
}


function resetCaseRatings(caseId) {
  if (state.drill.timerStatus === "running" || !window.confirm(t("resetCaseRatingsConfirm"))) return;
  state.caseRatings.delete(caseId);
  for (const result of state.drill.results) {
    if (result.caseId !== caseId) continue;
    result.rating = "";
    result.ratingCounted = true;
  }
  savePersonalState();
  saveDrillState();
  if (state.drill.active) refreshDrillFilterTargets();
  render();
}


function renderDrillResults() {
  elements.drillResultList.replaceChildren();

  const results = state.drill.results.map((result, index) => ({ ...result, order: index + 1 })).reverse();
  if (!results.length) {
    const empty = document.createElement("p");
    empty.className = "drill-result-empty";
    empty.textContent = t("noRecords");
    elements.drillResultList.append(empty);
    return;
  }

  for (const result of results) {
    const row = document.createElement("div");
    row.className = "drill-result-row";
    const body = document.createElement("div");
    body.className = "drill-result-body";
    body.dataset.resultDetailId = result.id;
    body.tabIndex = 0;
    body.setAttribute("role", "button");
    body.setAttribute("aria-label", `${result.caseName} ${t("recordDetail")}`);
    const top = document.createElement("div");
    top.className = "drill-result-top";
    const order = document.createElement("span");
    order.className = "drill-result-order";
    order.textContent = `${result.order}.`;
    const name = document.createElement("span");
    name.textContent = result.groupName ? `${result.groupName} ${result.caseName}` : result.caseName;
    const time = document.createElement("strong");
    time.textContent = formatDrillTime(result.elapsedMs);
    const setup = document.createElement("p");
    setup.textContent = result.setup;
    top.append(order, name, time);
    body.append(top, setup);

    const ratings = ["good", "bad"].map((rating) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = `drill-rating-button is-${rating}`;
      button.dataset.resultRatingId = result.id;
      button.dataset.rating = rating;
      button.append(makeDrillRatingIcon(rating));
      button.setAttribute("aria-pressed", String(result.rating === rating));
      button.setAttribute("aria-label", t(rating === "good" ? "goodPractice" : "needsPractice"));
      button.title = button.getAttribute("aria-label");
      button.disabled = state.drill.timerStatus === "running";
      return button;
    });
    const deleteButton = document.createElement("button");
    deleteButton.className = "drill-delete-result-button";
    deleteButton.type = "button";
    deleteButton.dataset.resultDeleteId = result.id;
    deleteButton.textContent = t("delete");
    deleteButton.setAttribute("aria-label", t("deleteRecord"));
    deleteButton.title = t("deleteRecord");
    const actions = document.createElement("div");
    actions.className = "drill-result-actions";
    deleteButton.disabled = state.drill.timerStatus === "running";
    actions.append(...ratings, deleteButton);

    row.append(body, actions);
    elements.drillResultList.append(row);
  }
}


function updateDrillStartButton() {
  const cspPending = state.dataset?.puzzle === "SQ1" && state.dataset?.algset === "csp";
  updatePracticeActions();
  if (cspPending) {
    elements.drillStartButton.disabled = true;
    elements.drillStartButton.title = t("cspSetupPending");
  }
  elements.drillStartButton.setAttribute("aria-label", elements.drillStartButton.title);
}


function closeDrillAufPanel() {
  if (elements.drillAufDialog.open) {
    elements.drillAufDialog.close();
    elements.drillRandomAufButton.parentElement.append(elements.drillAufPanel);
    elements.drillRandomAufButton.focus();
  }
  elements.drillAufPanel.hidden = true;
  elements.drillRandomAufButton.setAttribute("aria-expanded", "false");
}


function closeDrillOrderPanel() {
  elements.drillOrderPanel.hidden = true;
  elements.drillOrderButton.setAttribute("aria-expanded", "false");
}


function toggleDrillOrderPanel() {
  if (state.drill.mode === "train") return;
  const willOpen = elements.drillOrderPanel.hidden;
  elements.drillOrderPanel.hidden = !willOpen;
  elements.drillOrderButton.setAttribute("aria-expanded", willOpen ? "true" : "false");
}


function toggleDrillAufPanel() {
  if (!supportsDrillAuf()) return;
  const willOpen = elements.drillAufPanel.hidden;
  if (!willOpen) {
    closeDrillAufPanel();
    return;
  }
  elements.drillAufPanel.hidden = !willOpen;
  elements.drillRandomAufButton.setAttribute("aria-expanded", willOpen ? "true" : "false");
  if (supportsDrillViewpoints()) {
    updateDrillViewpointImages();
    elements.drillAufDialog.append(elements.drillAufPanel);
    elements.drillAufDialog.showModal();
  }
}


function updateDrillViewpointImages() {
  const item = state.drill.completed ? null : currentDrillItem();
  document.getElementById("drillViewpointCaseName").textContent = item?.name || "";
  for (const container of document.querySelectorAll(".drill-viewpoint-image")) {
    container.replaceChildren();
    if (isFtoDrill()) continue;
    if (item?.svg) {
      const image = document.createElement("img");
      image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(item.svg)}`;
      image.alt = item.name || item.id;
      container.append(image);
    } else {
      container.textContent = t("noImage");
    }
  }
}


function closeDrillShortcutPanel() {
  elements.drillShortcutPanel.hidden = true;
  elements.drillShortcutButton.setAttribute("aria-expanded", "false");
}


function toggleDrillShortcutPanel() {
  const willOpen = elements.drillShortcutPanel.hidden;
  elements.drillShortcutPanel.hidden = !willOpen;
  elements.drillShortcutButton.setAttribute("aria-expanded", willOpen ? "true" : "false");
}


function updateDrillAufControls() {
  const withViewpoints = supportsDrillViewpoints();
  const supported = supportsDrillAuf();
  const moves = drillAufMoves();
  const mode = supported ? normalizeDrillAufMode(state.drill.aufMode) : "none";
  const active = supported && (mode !== "none" || (withViewpoints && state.drill.viewpoints.some((value) => value !== "none")));

  if (state.drill.aufMode !== mode) saveDrillAufMode(mode);
  elements.drillRandomAufButton.textContent = supported ? `AUF: ${drillAufLabel(mode)}` : `AUF: ${t("unsupported")}`;
  if (withViewpoints) elements.drillRandomAufButton.textContent = `AUF/${t("viewpoint")}`;
  const viewpointControls = document.getElementById("drillViewpointControls");
  viewpointControls.hidden = !withViewpoints;
  viewpointControls.querySelector(".zbll-viewpoints").hidden = !isZbll();
  viewpointControls.querySelector(".fto-viewpoints").hidden = !isFtoDrill();
  for (const button of viewpointControls.querySelectorAll("[data-viewpoint]")) {
    const selected = state.drill.viewpoints.includes(button.dataset.viewpoint);
    button.classList.toggle("is-active", selected);
    button.setAttribute("aria-pressed", String(selected));
  }
  elements.drillRandomAufButton.disabled = !supported;
  elements.drillRandomAufButton.classList.toggle("is-active", active);
  elements.drillRandomAufButton.setAttribute("aria-pressed", active ? "true" : "false");

  if (!supported) closeDrillAufPanel();

  for (const button of elements.drillAufModeButtons) {
    const option = button.dataset.aufMode;
    const visible = withViewpoints ? ["none", "random"].includes(option) : option !== "u2" || moves.includes("U2");
    button.textContent = withViewpoints ? t(option === "none" ? "aufDisabled" : "aufEnabled") : drillAufLabel(option);
    button.hidden = !visible;
    button.classList.toggle("is-active", supported && option === mode);
    button.setAttribute("aria-pressed", supported && option === mode ? "true" : "false");
  }
}


function updateDrillOrderControls() {
  const train = state.drill.mode === "train";
  const mode = train ? (state.drill.weighted ? "weighted" : "uniform") : state.drill.orderMode;
  const active = mode === "sequential" || mode === "weighted";
  elements.drillOrderButton.textContent = `${t("drillOrder")}:${t(`drillOrder.${mode}`)}`;
  elements.drillOrderButton.classList.toggle("is-active", active);
  elements.drillOrderButton.setAttribute("aria-pressed", String(active));
  if (train) closeDrillOrderPanel();
  for (const button of elements.drillOrderButtons) {
    const active = button.dataset.drillOrder === mode;
    button.disabled = train;
    button.classList.toggle("is-active", active);
    button.setAttribute("aria-pressed", active ? "true" : "false");
  }
}


function updateDrillLivePanel() {
  const panel = elements.drillLivePanel;
  const content = elements.drillLiveContent;
  elements.drillLiveButton.disabled = panel.hidden && elements.drillShowAnswerButton.disabled;
  if (panel.hidden) return;
  const item = currentDrillItem();
  if (!item || state.drill.completed) {
    content.textContent = state.drill.queue.length ? t("drillComplete") : t("noPracticeTargets");
    return;
  }
  const changed = content.firstElementChild?.dataset.caseId !== item.id;
  content.replaceChildren(window.AlgNoteRender.makeLiveDrillCard(elements.caseCardTemplate, item, state));
  if (changed) content.scrollTop = 0;
}


function setDrillLivePanel(open) {
  elements.drillLivePanel.hidden = !open;
  elements.drillLiveButton.setAttribute("aria-expanded", String(open));
  if (!open) {
    elements.drillLiveContent.replaceChildren();
    if (elements.drillLivePanel.parentElement === elements.drillOverlay) {
      elements.drillMain.after(elements.drillLivePanel);
      elements.drillLivePanel.removeAttribute("style");
    }
  }
  updateDrillLivePanel();
}


function renderDrill() {
  if (!state.drill.active) {
    elements.drillOverlay.hidden = true;
    updateDrillStartButton();
    return;
  }

  elements.drillOverlay.hidden = false;
  updateDrillStartButton();
  updateDrillHistoryLayout();

  const total = state.drill.queue.length;
  elements.drillRecapModeButton.classList.toggle("is-active", state.drill.mode === "recap");
  elements.drillTrainModeButton.classList.toggle("is-active", state.drill.mode === "train");
  elements.drillRecapModeButton.setAttribute("aria-pressed", state.drill.mode === "recap" ? "true" : "false");
  elements.drillTrainModeButton.setAttribute("aria-pressed", state.drill.mode === "train" ? "true" : "false");
  updateDrillAufControls();
  updateDrillOrderControls();

  if (state.drill.mode === "recap") {
    elements.drillProgressText.textContent = formatCaseProgress(Math.min(state.drill.index + 1, total), total);
  } else {
    elements.drillProgressText.textContent = formatCaseCount(filteredDrillCases().length);
  }

  if (state.drill.completed) {
    elements.drillSetupText.textContent = t("drillComplete");
    elements.drillShowAnswerButton.disabled = true;
    elements.drillHintText.textContent = t("drillShuffleHint");
  } else {
    elements.drillSetupText.textContent = state.drill.currentSetup;
    elements.drillShowAnswerButton.disabled = false;
    elements.drillHintText.textContent = state.drill.timerStatus === "running" ? t("drillStopHint") : t("drillStartHint");
  }

  const item = currentDrillItem();
  const showCurrentCase = state.drill.mode === "recap"
    && state.drill.orderMode === "sequential"
    && !state.drill.completed
    && item;
  elements.drillCurrentCaseText.hidden = !showCurrentCase;
  elements.drillCurrentCaseText.textContent = showCurrentCase ? `[${item.groupName || t("other")}] ${item.name || item.id}` : "";

  updateDrillTimerDisplay();
  elements.drillTimesText.textContent = `Times ${state.drill.results.length}`;
  elements.drillHistoryPanel.classList.toggle("is-expanded", state.drill.historyExpanded);
  elements.drillToggleHistoryButton.textContent = state.drill.historyExpanded ? t("closeRecords") : t("recordDetails");
  elements.drillToggleHistoryButton.setAttribute("aria-expanded", state.drill.historyExpanded ? "true" : "false");
  const running = state.drill.timerStatus === "running";
  elements.drillExcludeGoodInput.checked = state.drill.filters.excludeGood;
  for (const input of elements.drillTargetInputs) {
    input.checked = input.value === state.drill.filters.target;
    input.disabled = running;
  }
  elements.drillExcludeGoodInput.disabled = running;
  elements.drillMinBadRatingsInput.value = state.drill.filters.minBadRatings;
  elements.drillMinBadRatingsInput.disabled = running || state.drill.filters.target !== "bad";
  elements.drillResetFilterButton.disabled = running;
  const targetCount = filteredDrillCases().length;
  elements.drillFilterCount.textContent = `${t("practiceTarget")} ${targetCount} / ${state.drill.source.length}`;
  if (!targetCount) elements.drillHintText.textContent = t("noPracticeTargets");
  updateDrillLivePanel();
  const stats = state.drill.recordTab === "stats";
  elements.drillSessionTab.setAttribute("aria-selected", String(!stats));
  elements.drillStatsTab.setAttribute("aria-selected", String(stats));
  elements.drillResultList.hidden = stats;
  elements.drillStatsPanel.hidden = !stats;
  elements.drillClearResultsButton.disabled = state.drill.timerStatus === "running" || state.drill.results.length === 0;
  elements.drillUndoButton.disabled = state.drill.timerStatus === "running" || state.drill.results.length === 0;
  renderDrillResults();
  renderDrillStatistics();
  saveDrillState();
  updateFocusGoal();
}


function startDrill({ clearResults = true, restart = false } = {}) {
  if (state.dataset?.puzzle === "SQ1" && state.dataset?.algset === "csp") return;
  const source = selectedDrillCases();
  const sameSelection = drillSourceMatchesSelection(source);
  if (!restart && source.length && sameSelection) {
    state.drill.active = true;
    render();
    return;
  }

  if (!source.length) {
    window.alert(t("selectCases"));
    return;
  }
  if (!sameSelection) state.drill.filters = normalizeDrillFilters();
  state.drill.active = true;
  state.drill.source = source;
  if (clearResults) {
    state.drill.results = [];
    state.drill.forcedGroup = null;
  }
  state.drill.queue = drillQueue(source);
  state.drill.index = 0;
  resetDrillTimer();
  state.drill.historyExpanded = !isDrillCompactLayout();
  state.drill.completed = !state.drill.queue.length;
  state.drill.currentSetup = makeDrillSetup(currentDrillItem());
  state.selectedCaseId = "";
  state.editingCaseId = "";
  render();
}


let focusInterval;
let focusGoal = null;


function stopFocusTimer() {
  clearInterval(focusInterval);
  focusGoal = null;
  elements.focusRemaining.textContent = "";
  elements.focusStop.hidden = true;
}


function formatFocusCount(count) {
  return state.language === "en" && count === 1 ? "1 rep" : `${count}${t("focusCountUnit")}`;
}


function updateFocusGoal() {
  if (!focusGoal) return;
  const { target, deadline, previous } = focusGoal;
  const remaining = deadline
    ? Math.ceil((deadline - Date.now()) / 1000)
    : target - state.drill.results.filter((result) => !previous.has(result.id)).length;
  if (remaining > 0) {
    elements.focusRemaining.textContent = deadline
      ? `${Math.floor(remaining / 60)}:${String(remaining % 60).padStart(2, "0")}`
      : formatFocusCount(remaining);
    return;
  }
  if (state.drill.timerStatus === "running") {
    elements.focusRemaining.textContent = t("focusDone");
    return;
  }
  stopFocusTimer();
  if (elements.focusDialog.open) elements.focusDialog.close("cancel");
  elements.focusSummary.textContent = deadline ? `${target}${t("focusMinuteUnit")}` : formatFocusCount(target);
  elements.focusComplete.showModal();
}


function startFocusGoal(mode, target) {
  stopFocusTimer();
  elements.focusStop.hidden = false;
  if (mode === "minutes") {
    focusGoal = { target, deadline: Date.now() + target * 60000 };
    focusInterval = setInterval(updateFocusGoal, 1000);
  } else {
    focusGoal = { target, previous: new Set(state.drill.results.map((result) => result.id)) };
  }
  updateFocusGoal();
}


function closeDrill() {
  hideWeightTip();
  stopFocusTimer();
  setDrillLivePanel(false);
  stopDrillTicker();
  closeDrillAufPanel();
  closeDrillOrderPanel();
  closeDrillShortcutPanel();
  state.drill.active = false;
  state.drill.timerStatus = "idle";
  state.drill.elapsedMs = 0;
  saveDrillState();
  renderDrill();
}


function moveToNextDrillCase({ preserveTimerDisplay = false } = {}) {
  if (!state.drill.active) return;

  if (state.drill.mode === "train") {
    const previousId = currentDrillItem()?.id;
    const source = state.drill.source.length ? state.drill.source : selectedDrillCases();
    state.drill.source = source;
    state.drill.index += 1;
    if (state.drill.weighted || state.drill.index >= state.drill.queue.length) {
      state.drill.queue = drillQueue(source, previousId);
      state.drill.index = 0;
      // Keep each cycle balanced without repeating at the cycle boundary.
      if (state.drill.queue.length > 1 && state.drill.queue[0].id === previousId) {
        const swapIndex = 1 + Math.floor(Math.random() * (state.drill.queue.length - 1));
        [state.drill.queue[0], state.drill.queue[swapIndex]] = [state.drill.queue[swapIndex], state.drill.queue[0]];
      }
    }
    state.drill.currentSetup = makeDrillSetup(currentDrillItem());
    state.drill.completed = !state.drill.queue.length;
    resetDrillTimer({ preserveDisplay: preserveTimerDisplay });
    renderDrill();
    return;
  }

  state.drill.index += 1;
  if (state.drill.index >= state.drill.queue.length) {
    state.drill.completed = true;
    state.drill.currentSetup = "";
  } else {
    state.drill.currentSetup = makeDrillSetup(currentDrillItem());
  }
  resetDrillTimer({ preserveDisplay: preserveTimerDisplay });
  renderDrill();
}


function toggleDrillTimer() {
  if (!state.drill.active) return;
  if (state.drill.completed) {
    if (!filteredDrillCases().length) return;
    startDrill({ clearResults: false, restart: true });
    return;
  }

  if (state.drill.timerStatus !== "running") {
    state.drill.timerStatus = "running";
    state.drill.startedAt = performance.now() - state.drill.elapsedMs;
    stopDrillTicker();
    tickDrillTimer();
    renderDrill();
    return;
  }

  stopDrillTicker();
  updateDrillTimerDisplay();
  const item = currentDrillItem();
  const result = item ? makeDrillResult(item, state.drill.elapsedMs) : null;
  if (result) state.drill.results.push(result);
  if (state.drill.filters.target === "unpracticed") {
    resetDrillTimer({ preserveDisplay: true });
    applyDrillFilters();
    renderDrill();
    return;
  }
  moveToNextDrillCase({ preserveTimerDisplay: true });
}


function undoDrillResult() {
  if (!state.drill.active || state.drill.timerStatus === "running" || !state.drill.results.length) return;
  const last = state.drill.results.pop();
  removeResultRating(last);
  refreshDrillFilterTargets();
  const lastItem = drillItemById(last.caseId);
  if (!filteredDrillCases().some((item) => item.id === last.caseId)) {
    resetDrillTimer();
    renderDrill();
    return;
  }
  if (state.drill.mode === "train" && lastItem) {
    if (state.drill.weighted) {
      state.drill.queue = [lastItem];
    } else if (state.drill.index === 0) {
      state.drill.queue.unshift(lastItem);
    }
    state.drill.currentSetup = last.setup;
    state.drill.completed = false;
  }
  const index = state.drill.queue.findIndex((item) => item.id === last.caseId);
  if (index !== -1) {
    state.drill.index = index;
    state.drill.currentSetup = last.setup;
    state.drill.completed = false;
  }
  resetDrillTimer();
  renderDrill();
}


function deleteDrillResult(resultId) {
  if (!state.drill.active || state.drill.timerStatus === "running") return;
  const nextResults = state.drill.results.filter((item) => item.id !== resultId);
  if (nextResults.length === state.drill.results.length) return;
  if (!window.confirm(t("deleteRecordConfirm"))) return;
  removeResultRating(state.drill.results.find((result) => result.id === resultId));
  state.drill.results = nextResults;
  refreshDrillFilterTargets();
  renderDrill();
}


function clearDrillResults() {
  if (!state.drill.active || state.drill.timerStatus === "running" || !state.drill.results.length) return;
  if (!window.confirm(t("deleteAllConfirm"))) return;
  for (const result of state.drill.results) removeResultRating(result);
  state.drill.results = [];
  state.drill.forcedGroup = null;
  refreshDrillFilterTargets();
  renderDrill();
}


function normalizeMinBadRatings(count) {
  return Number.isSafeInteger(count) && count > 0 ? count : DEFAULT_MIN_BAD_RATINGS;
}


function normalizeDrillFilters(filters) {
  return {
    excludeGood: filters?.excludeGood === true,
    target: ["bad", "unpracticed"].includes(filters?.target) ? filters.target : "all",
    minBadRatings: normalizeMinBadRatings(filters?.minBadRatings),
  };
}


function drillCaseStatistics() {
  const stats = new Map(state.drill.source.map((item) => [item.id, { item, count: 0, totalMs: 0, timedCount: 0, good: 0, bad: 0 }]));
  for (const result of state.drill.results) {
    if (!stats.has(result.caseId)) {
      stats.set(result.caseId, { item: { id: result.caseId, name: result.caseName, groupName: result.groupName }, count: 0, totalMs: 0, timedCount: 0, good: 0, bad: 0 });
    }
    const entry = stats.get(result.caseId);
    entry.count += 1;
    if (Number.isFinite(result.elapsedMs) && result.elapsedMs >= 0) {
      entry.totalMs += result.elapsedMs;
      entry.timedCount += 1;
      entry.recent ??= [];
      entry.recent.push(result.elapsedMs);
      if (entry.recent.length > 5) entry.recent.shift();
    }
    if (result.rating === "good") entry.good += 1;
    if (result.rating === "bad") entry.bad += 1;
  }
  return stats;
}


function filteredDrillCases(items = state.drill.source, stats = drillCaseStatistics()) {
  const { excludeGood, target, minBadRatings } = state.drill.filters;
  return items.filter((item) => {
    const entry = stats.get(item.id);
    const ratings = state.caseRatings.get(item.id);
    return !(excludeGood && ratings?.good)
      && (target !== "bad" || ratings?.bad >= minBadRatings)
      && (target !== "unpracticed" || !entry?.count);
  });
}


function applyDrillFilters() {
  state.drill.queue = drillQueue(state.drill.source);
  state.drill.index = 0;
  state.drill.completed = !state.drill.queue.length;
  state.drill.currentSetup = state.drill.completed ? "" : makeDrillSetup(currentDrillItem());
  resetDrillTimer({ preserveDisplay: true });
}


function refreshDrillFilterTargets() {
  if (state.drill.filters.excludeGood || state.drill.filters.target !== "all") applyDrillFilters();
}


function changeDrillFilters(filters) {
  if (state.drill.timerStatus === "running") return;
  state.drill.filters = normalizeDrillFilters(filters);
  applyDrillFilters();
  renderDrill();
}


const weightTip = document.getElementById("drillWeightTip");
let weightTipAnchor;
let weightTipTimer;
let weightLongPress = false;

function hideWeightTip() {
  clearTimeout(weightTipTimer);
  weightTipAnchor?.removeAttribute("aria-describedby");
  weightTipAnchor = null;
  weightTip.hidden = true;
}

function scheduleWeightTip(event, entry, plan) {
  if (event.pointerType !== "mouse") return;
  const button = event.currentTarget;
  hideWeightTip();
  weightTipTimer = setTimeout(() => showWeightTip(button, entry, plan), 300);
}

function leaveWeightTip(event) {
  if (event.pointerType === "mouse") hideWeightTip();
}

function showWeightTip(button, entry, plan) {
  hideWeightTip();
  if (!button.isConnected || state.drill.mode !== "train" || !state.drill.weighted) return;
  weightTipAnchor = button;
  button.setAttribute("aria-describedby", weightTip.id);
  const title = document.createElement("strong");
  weightTip.replaceChildren(title);
  const note = (key) => {
    const text = document.createElement("p");
    text.textContent = t(key);
    weightTip.append(text);
  };
  const row = (label, value, color) => {
    const line = document.createElement("div");
    const number = document.createElement("b");
    if (color) line.dataset.weight = color;
    number.textContent = value;
    line.append(label, number);
    weightTip.append(line);
  };
  if (!entry) {
    title.textContent = t("weightTitle");
    note("weightRule");
    row("×1", "≤ 100%", 1);
    row("×2", "> 100%, < 120%", 2);
    row("×3", "≥ 120%, < 150%", 3);
    row("×4", "≥ 150%", 4);
    row(t("weightForced"), `≥ ${formatFocusCount(4)}`, "forced");
    note("weightForceRule");
  } else {
    title.textContent = button.getAttribute("aria-label");
    title.dataset.weight = button.dataset.weight;
    if (button.dataset.weight === "forced") {
      const { next, minimum } = plan.group;
      row(t("attempts"), formatFocusCount(entry.count));
      row(t("weightNext"), formatFocusCount(next));
      row(t("weightGap"), formatFocusCount(next - minimum));
      row(t("weightPending"), formatCaseCount(plan.forced.length));
    } else if (plan) {
      const average = plan.averages.get(entry.item.id);
      row(t("weightRecent"), formatDrillTime(average));
      row(t("weightBaseline"), formatDrillTime(plan.baseline));
      row(t("weightRatio"), plan.baseline ? `${(average / plan.baseline * 100).toFixed(1)}%` : "—");
    } else {
      row(t("attempts"), formatFocusCount(entry.count));
      note("weightWarmup");
    }
  }

  weightTip.hidden = false;
  const rect = button.getBoundingClientRect();
  const center = rect.left + rect.width / 2;
  const left = Math.max(8, Math.min(center - weightTip.offsetWidth / 2, window.innerWidth - weightTip.offsetWidth - 8));
  const above = rect.bottom + weightTip.offsetHeight + 18 > window.innerHeight && rect.top > window.innerHeight - rect.bottom;
  weightTip.classList.toggle("is-above", above);
  weightTip.style.left = `${left}px`;
  const top = above ? rect.top - weightTip.offsetHeight - 10 : rect.bottom + 10;
  weightTip.style.top = `${Math.max(8, Math.min(top, window.innerHeight - weightTip.offsetHeight - 8))}px`;
  weightTip.style.setProperty("--arrow-x", `${center - left}px`);
}


function renderDrillStatistics() {
  hideWeightTip();
  const table = document.createElement("table");
  const head = table.createTHead().insertRow();
  const sort = state.drill.statsSort;
  for (const [key, label] of [["name", t("case")], ["count", t("attempts")], ["average", t("averageTime")], ["good", t("goodPractice")], ["bad", t("needsPractice")]]) {
    const cell = document.createElement("th");
    cell.scope = "col";
    const button = document.createElement("button");
    button.type = "button";
    button.dataset.statsSort = key;
    if (key === "good" || key === "bad") {
      button.append(makeDrillRatingIcon(key));
      button.setAttribute("aria-label", label);
    } else {
      button.textContent = label;
    }
    button.title = label;
    if (sort.key === key) {
      cell.setAttribute("aria-sort", sort.descending ? "descending" : "ascending");
      button.append(sort.descending ? " ↓" : " ↑");
    }
    cell.append(button);
    head.append(cell);
  }
  const body = table.createTBody();
  const stats = drillCaseStatistics();
  const entries = [...stats.values()];
  const targets = state.drill.mode === "train" && state.drill.weighted
    ? filteredDrillCases(state.drill.source, stats) : null;
  const plan = targets && drillWeights(targets, stats);
  const weights = targets && (plan?.weights ?? new Map(targets.map(({ id }) => [id, 1])));
  const value = (entry) => sort.key === "average"
    ? (entry.timedCount ? entry.totalMs / entry.timedCount : null)
    : sort.key === "name" ? [entry.item.groupName, entry.item.name || entry.item.id].filter(Boolean).join(" ") : entry[sort.key];
  entries.sort((a, b) => {
    const first = value(a);
    const second = value(b);
    if (first === null || second === null) return first === second ? 0 : first === null ? 1 : -1;
    const compared = typeof first === "string" ? first.localeCompare(second, state.language, { numeric: true }) : first - second;
    return sort.descending ? -compared : compared;
  });
  for (const entry of entries) {
    const row = body.insertRow();
    const name = [entry.item.groupName, entry.item.name || entry.item.id].filter(Boolean).join(" ");
    for (const value of [name, entry.count, entry.timedCount ? formatDrillTime(entry.totalMs / entry.timedCount) : "—", entry.good, entry.bad]) {
      row.insertCell().textContent = value;
    }
    if (!weights) continue;
    const weight = weights.get(entry.item.id);
    const average = row.cells[2];
    average.className = "drill-average";
    if (weight) {
      const dot = document.createElement("button");
      dot.type = "button";
      dot.className = "drill-weight";
      const forced = plan?.forced.includes(entry.item);
      dot.dataset.weight = forced ? "forced" : entry.timedCount ? weight : "none";
      dot.setAttribute("aria-label", forced ? t("weightForced") : `${t("drillOrder.weighted")} ×${weight}`);
      dot.addEventListener("click", () => showWeightTip(dot, entry, plan));
      dot.addEventListener("pointerenter", (event) => scheduleWeightTip(event, entry, plan));
      dot.addEventListener("pointerleave", leaveWeightTip);
      average.append(dot);
    }
  }
  elements.drillStatsPanel.replaceChildren(table);
}


function toggleDrillAnswer() {
  const item = currentDrillItem();
  if (!item || state.drill.completed) return;
  state.selectedCaseId = item.id;
  state.editingCaseId = "";
  render();
}


function showDrillResultDetail(resultId) {
  const result = state.drill.results.find((item) => item.id === resultId);
  const item = result ? drillItemById(result.caseId) : null;
  if (!item) return;
  state.selectedCaseId = item.id;
  state.editingCaseId = "";
  render();
}


function clampSidebarWidth(value) {
  const width = Number(value);
  if (!Number.isFinite(width)) return DEFAULT_SIDEBAR_WIDTH;
  return Math.min(MAX_SIDEBAR_WIDTH, Math.max(MIN_SIDEBAR_WIDTH, Math.round(width)));
}


function updateSidebarLayout() {
  state.sidebarWidth = clampSidebarWidth(state.sidebarWidth);
  document.documentElement.style.setProperty("--sidebar-width", `${state.sidebarWidth}px`);
  document.body.classList.toggle("sidebar-closed", state.isHomeView || !state.sidebarOpen);
  elements.sidebarOpenButton.setAttribute("aria-expanded", state.sidebarOpen ? "true" : "false");
  elements.sidebarOpenButton.setAttribute("aria-label", state.sidebarOpen ? t("closePanel") : t("openPanel"));
  elements.sidebarOpenButton.title = state.sidebarOpen ? t("closePanel") : t("openPanel");
}


function clampDrillHistoryWidth(value) {
  const width = Number(value);
  if (!Number.isFinite(width)) return DEFAULT_DRILL_HISTORY_WIDTH;
  const maxByViewport = Math.max(MIN_DRILL_HISTORY_WIDTH, Math.floor(window.innerWidth * 0.6));
  const maxWidth = Math.min(MAX_DRILL_HISTORY_WIDTH, maxByViewport);
  return Math.min(maxWidth, Math.max(MIN_DRILL_HISTORY_WIDTH, Math.round(width)));
}


function updateDrillHistoryLayout() {
  const width = clampDrillHistoryWidth(state.drill.historyWidth);
  document.documentElement.style.setProperty("--drill-history-width", `${width}px`);
  const isLeft = state.drill.historySide === "left";
  elements.drillBody.classList.toggle("is-history-left", isLeft);
  elements.drillHistorySideButton.textContent = isLeft ? "→" : "←";
  const label = t(isLeft ? "moveRecordsRight" : "moveRecordsLeft");
  elements.drillHistorySideButton.setAttribute("aria-label", label);
  elements.drillHistorySideButton.title = label;
}


function showHomeView() {
  saveCurrentViewState();
  closeDrill();
  state.isHomeView = true;
  state.selectedCaseId = "";
  state.editingCaseId = "";
  elements.homeView.hidden = false;
  elements.homeButton.hidden = true;
  elements.datasetName.textContent = "";
  elements.probabilityButton.hidden = true;
  renderPresetShortcuts();
  document.body.classList.add("is-home-view");
  updateSidebarLayout();
  updateDrillStartButton();
  window.scrollTo({ top: 0, left: 0 });
}


function showNoteView() {
  state.isHomeView = false;
  elements.homeView.hidden = true;
  elements.exportPanel.hidden = true;
  elements.homeButton.hidden = false;
  closeHomeSettings();
  document.body.classList.remove("is-home-view");
  updateSidebarLayout();
  updateDrillStartButton();
}

function updateFilterMenuButtons() {
  const counts = {
    group: state.groupFilters.size,
    recognition: state.recognitionFilters.size,
    bookmark: state.bookmarkFilters.size,
    drill: state.drillFilters.size,
  };
  const labels = {
    group: t("group"),
    recognition: t("recog"),
    bookmark: t("bookmark"),
    drill: t("drill"),
  };
  for (const button of elements.filterMenuButtons) {
    const type = button.dataset.filterMenu;
    const count = counts[type] || 0;
    button.textContent = count ? `${labels[type]} · ${count}` : labels[type];
    button.classList.toggle("is-active", count > 0);
  }
}


function updateToolbarControls() {
  const expanded = !state.toolbarControlsCollapsed;
  elements.toolbarControls.hidden = !expanded;
  elements.toolbarToggleButton.setAttribute("aria-expanded", expanded ? "true" : "false");
  const label = t(expanded ? "collapseControls" : "expandControls");
  elements.toolbarToggleButton.querySelector(".toolbar-toggle-label").textContent = label;
  elements.toolbarToggleButton.setAttribute("aria-label", label);
  elements.toolbarToggleButton.title = label;
}


function closeFilterMenus() {
  for (const button of elements.filterMenuButtons) {
    const panel = document.getElementById(`${button.dataset.filterMenu}FilterOptions`);
    panel.hidden = true;
    button.setAttribute("aria-expanded", "false");
  }
  state.openFilterMenu = "";
}


function openFilterMenu(type) {
  const button = document.querySelector(`[data-filter-menu="${type}"]`);
  const panel = document.getElementById(`${type}FilterOptions`);
  if (!button || !panel) return;
  panel.hidden = false;
  button.setAttribute("aria-expanded", "true");
  state.openFilterMenu = type;
}


function updateViewModeButtons() {
  for (const button of elements.viewModeButtons) {
    const active = button.dataset.viewMode === state.viewMode;
    button.classList.toggle("is-active", active);
    button.setAttribute("aria-pressed", active ? "true" : "false");
  }
}


function viewStateKey(key = state.key) {
  return `viewState.${key}`;
}


function saveCurrentViewState() {
  if (!state.key) return;
  saveJson(viewStateKey(), {
    query: state.query,
    groupFilters: [...state.groupFilters],
    recognitionFilters: [...state.recognitionFilters],
    bookmarkFilters: [...state.bookmarkFilters],
    drillFilters: [...state.drillFilters],
    minBadRatings: state.minBadRatings,
    viewMode: state.viewMode,
    selectedCards: [...state.selectedCards],
    selectedCaseId: state.selectedCaseId,
    scrollY: Math.max(0, Math.round(window.scrollY || 0)),
  });
}


function restoreCurrentViewState() {
  const saved = loadJson(viewStateKey(), {});
  const groupIds = new Set(state.dataset.groups.map((group) => group.id));
  const availableRecognitions = new Set(effectiveCases().flatMap((item) => recognitionList(item.tags?.recognition)));

  state.query = typeof saved.query === "string" ? saved.query : "";
  const savedGroups = Array.isArray(saved.groupFilters) ? saved.groupFilters : (groupIds.has(saved.group) ? [saved.group] : []);
  state.groupFilters = new Set(savedGroups.filter((value) => groupIds.has(value)));
  state.recognitionFilters = new Set((Array.isArray(saved.recognitionFilters) ? saved.recognitionFilters : []).filter((value) => availableRecognitions.has(value)));
  state.bookmarkFilters = new Set((Array.isArray(saved.bookmarkFilters) ? saved.bookmarkFilters : []).filter((value) => BOOKMARK_TYPES.has(value)));
  state.drillFilters = new Set((Array.isArray(saved.drillFilters) ? saved.drillFilters : []).filter((value) => ["good", "bad", "unrated"].includes(value)));
  state.minBadRatings = normalizeMinBadRatings(saved.minBadRatings);
  state.viewMode = VIEW_MODES.has(saved.viewMode) ? saved.viewMode : state.viewMode;
  const caseIds = new Set(state.dataset.cases.map((item) => item.id));
  state.selectedCards = new Set((Array.isArray(saved.selectedCards) ? saved.selectedCards : []).filter((value) => caseIds.has(value)));
  state.selectedCaseId = typeof saved.selectedCaseId === "string" ? saved.selectedCaseId : "";
  state.pendingScrollY = Number.isFinite(saved.scrollY) ? saved.scrollY : null;

  elements.searchInput.value = state.query;
}


function closeCaseDetail() {
  state.selectedCaseId = "";
  state.editingCaseId = "";
  render();
}


function openCaseDetail(caseId) {
  state.selectedCaseId = caseId;
  state.editingCaseId = "";
  render();
  if (state.dataset?.puzzle === "FTO" || (state.dataset?.puzzle === "3x3" && ["f2l", "oll", "pll"].includes(state.dataset?.algset))) window.AlgNoteCasePlayer.prepare(state.dataset.puzzle);
}


function moveSelectedCase(delta) {
  const rows = filteredCases();
  const currentIndex = rows.findIndex((item) => item.id === state.selectedCaseId);
  if (currentIndex === -1) return;

  const nextIndex = currentIndex + delta;
  if (nextIndex < 0 || nextIndex >= rows.length) return;

  state.selectedCaseId = rows[nextIndex].id;
  state.editingCaseId = "";
  render();
}


function refreshRecognitionFilters() {
  elements.recognitionFilterOptions.closest(".filter-menu").hidden = state.dataset.algset === "f2l";
  const available = new Set(effectiveCases().flatMap((item) => recognitionList(item.tags?.recognition)));
  state.recognitionFilters = new Set([...state.recognitionFilters].filter((value) => available.has(value)));
  renderRecognitionFilterOptions(elements.recognitionFilterOptions, effectiveCases(), state.recognitionFilters);
}


function render({ preserveDrillFilterChoices = false } = {}) {
  if (!state.dataset) return;

  const rows = filteredCases();
  const selectedCase = rows.find((item) => item.id === state.selectedCaseId)
    || (state.drill.active || state.quiz.active ? effectiveCases().find((item) => item.id === state.selectedCaseId) : null);
  if (state.selectedCaseId && !selectedCase) state.selectedCaseId = "";

  elements.emptyState.hidden = true;
  elements.summary.hidden = false;
  elements.caseGrid.hidden = false;
  refreshRecognitionFilters();
  elements.caseGrid.dataset.columns = state.columns;
  elements.caseGrid.dataset.viewMode = state.viewMode;
  elements.caseGrid.classList.toggle("is-csp-grid", state.dataset.puzzle === "SQ1" && state.dataset.algset === "csp");
  elements.caseGrid.classList.toggle("is-grouped", state.viewMode === "compact");
  elements.caseGrid.style.setProperty("--image-size", `${state.imageSize}px`);
  elements.caseDetail.style.setProperty("--image-size", `${state.imageSize}px`);
  elements.datasetName.textContent = `${state.dataset.puzzle} · ${state.dataset.name}`;
  elements.probabilityButton.hidden = state.key !== "FTO:1l3t";
  renderSelectionPresetOptions();
  renderGroupFilterOptions(elements.groupFilterOptions, state.dataset.groups, state.groupFilters);
  renderBookmarkFilterOptions(elements.bookmarkFilterOptions, state.bookmarkFilters);
  if (!preserveDrillFilterChoices) renderDrillFilterOptions(elements.drillFilterChoices, state.drillFilters);
  elements.algMinBadRatingsInput.value = state.minBadRatings;
  elements.algMinBadRatingsInput.disabled = !state.drillFilters.has("bad");
  updateFilterMenuButtons();
  updateViewModeButtons();
  if (state.openFilterMenu) openFilterMenu(state.openFilterMenu);

  renderSummary(elements.summary, state.dataset, rows, state);
  syncAppHeaderHeight();
  if (state.viewMode === "compact") {
    renderGroupedCases(elements.caseGrid, elements.caseCardTemplate, rows, state);
  } else {
    renderCases(elements.caseGrid, elements.caseCardTemplate, rows, state);
  }

  if (state.selectedCaseId) {
    const selectedIndex = rows.findIndex((item) => item.id === state.selectedCaseId);
    renderCaseDetail(
      elements.caseDetail,
      elements.caseCardTemplate,
      selectedCase,
      {
        ...state,
        detailNav: {
          hasPrev: selectedIndex > 0,
          hasNext: selectedIndex >= 0 && selectedIndex < rows.length - 1,
        },
      },
    );
  } else {
    elements.caseDetail.hidden = true;
    elements.caseDetail.replaceChildren();
  }

  if (state.pendingScrollY !== null) {
    const scrollY = state.pendingScrollY;
    state.pendingScrollY = null;
    requestAnimationFrame(() => window.scrollTo({ top: scrollY, left: 0 }));
  }
  renderDrill();
  renderQuiz();
}


function setDataset(entries) {
  closeQuiz();
  closeDrill();
  saveCurrentViewState();
  state.entries = entries;
  state.dataset = normalizeDataset(entries);
  state.key = datasetKey(state.dataset);
  state.imageOverrides = new Map();
  state.drill.aufMode = loadDrillAufMode();
  state.drill.viewpoints = normalizeDrillViewpoints(loadJson(`drillViewpoints.${state.key}`, ["none"]));
  state.drill.orderMode = loadDrillOrderMode();
  state.drill.weighted = loadJson(`drillWeighted.${state.key}`, false) === true;
  state.query = "";
  state.groupFilters = new Set();
  state.recognitionFilters = new Set();
  state.bookmarkFilters = new Set();
  state.drillFilters = new Set();
  state.editingCaseId = "";
  state.selectedCaseId = "";
  state.selectedCards = new Set();
  state.selectedOnly = false;
  elements.searchInput.value = "";
  elements.exportPanel.hidden = true;
  elements.exportJsonText.value = "";
  loadPersonalState();
  loadSelectionPresets();
  refreshRecognitionFilters();
  restoreCurrentViewState();
  restoreDrillState();
  saveJson("lastDataset", state.key);
  render();
  loadImageOverrides();
}


function notesForAlgorithms(algorithms, notes = {}) {
  return Object.fromEntries(algorithms.filter((algorithm) => typeof notes?.[algorithm] === "string" && notes[algorithm].trim())
    .map((algorithm) => [algorithm, notes[algorithm]]));
}


function imageStateForJson(value) {
  if (!value) return undefined;
  const settings = { ...value };
  delete settings.svg;
  return Object.keys(settings).length ? settings : undefined;
}


function editedCasesForDataset(entries, savedEdits, savedNotes) {
  const dataset = normalizeDataset(entries);
  const notation = (value) => (value || "").replace(/([A-Za-z]+)2['’′]/g, "$1'2");
  const notes = (algorithms, values) => Object.fromEntries(
    Object.entries(notesForAlgorithms(algorithms.map(notation), Object.fromEntries(
      Object.entries(values || {}).map(([algorithm, note]) => [notation(algorithm), note]),
    )))
      .sort(([a], [b]) => a.localeCompare(b)),
  );
  return dataset.cases.flatMap((original) => {
    const edit = savedEdits.get(original.id);
    const sourceAlgorithms = original.algorithms || [];
    const editedAlgorithms = edit?.algorithms || sourceAlgorithms;
    const algorithms = editedAlgorithms.map(notation);
    const scramble = notation(edit ? edit.scramble : original.scramble);
    const recognition = recognitionList(edit ? edit.recognition : original.tags?.recognition);
    const algorithmNotes = notes(editedAlgorithms, savedNotes.has(original.id) ? savedNotes.get(original.id) : original.algorithmNotes);
    const unchanged = scramble === notation(original.scramble)
      && JSON.stringify(algorithms) === JSON.stringify(sourceAlgorithms.map(notation))
      && JSON.stringify([...new Set(recognition)].sort()) === JSON.stringify([...new Set(recognitionList(original.tags?.recognition))].sort())
      && JSON.stringify(algorithmNotes) === JSON.stringify(notes(sourceAlgorithms, original.algorithmNotes));
    if (unchanged) return [];
    return [{
      id: original.id,
      name: original.name || "",
      group: original.group || "",
      groupName: original.groupName || "",
      ...(original.svgId !== undefined ? { svgId: original.svgId } : {}),
      scramble,
      algorithms,
      algorithmNotes,
      recognition,
    }];
  });
}


function makeAllEditedCasesJson() {
  const bundled = window.AlgNoteBundledData || {};
  const datasets = [];

  for (const [bundleKey, entries] of Object.entries(bundled)) {
    if (entries["algset.json"].sourceAlgset) continue;
    const dataset = normalizeDataset(entries);
    const key = datasetKey(dataset);
    const saved = loadJson(`personal.${key}`, { edits: {} });
    const edits = key === state.key
      ? state.edits
      : new Map(Object.entries(saved.edits || {}));
    const notes = key === state.key ? state.algorithmNotes : new Map(Object.entries(saved.algorithmNotes || {}));
    const cases = editedCasesForDataset(entries, edits, notes);
    if (!cases.length) continue;

    datasets.push({
      key,
      bundleKey,
      algset: dataset.algset,
      name: dataset.name,
      puzzle: dataset.puzzle,
      editedCount: cases.length,
      cases,
    });
  }

  return {
    editedCount: datasets.reduce((total, dataset) => total + dataset.editedCount, 0),
    datasets,
  };
}


function updateExportPanelText() {
  elements.exportPanelTitle.textContent = t("allJsonEditsTitle");
  elements.exportPanelDescription.textContent = t("allJsonEditsDescription");
}


function updateExportPanel() {
  updateExportPanelText();
  elements.exportJsonText.value = JSON.stringify(makeAllEditedCasesJson(), null, 2);
  elements.exportPanel.hidden = false;
  elements.exportJsonText.focus();
}


function downloadJson(content, filename) {
  const blob = new Blob([content], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}


function resetSavedJsonEdits() {
  const bundled = window.AlgNoteBundledData || {};
  let changed = false;

  for (const entries of Object.values(bundled)) {
    const dataset = normalizeDataset(entries);
    const key = datasetKey(dataset);
    const saved = loadJson(`personal.${key}`, null);
    if (!saved || (!Object.keys(saved.edits || {}).length && !Object.keys(saved.algorithmNotes || {}).length)) continue;
    saved.edits = {};
    saved.algorithmNotes = {};
    saveJson(`personal.${key}`, saved);
    changed = true;
  }

  state.edits = new Map();
  state.algorithmNotes = new Map((state.dataset?.cases || []).filter((item) => item.algorithmNotes).map((item) => [item.id, item.algorithmNotes]));
  state.editingCaseId = "";
  state.selectedCaseId = "";
  updateExportPanel();
  if (state.dataset) {
    if (changed) refreshRecognitionFilters();
    render();
  }
}


function saveCardEdit(card) {
  const caseId = card.dataset.caseId;
  const original = state.dataset.cases.find((item) => item.id === caseId);
  if (!original) return;

  const scramble = card.querySelector(".setup-editor")?.value.trim() || "";
  const algorithms = [...card.querySelectorAll(".algorithm-editor")]
    .map((textarea) => textarea.value.trim())
    .filter((value) => original.csp || Boolean(value));
  const recognitions = [...card.querySelectorAll(".recognition-editor:checked")].map((input) => input.value);
  const originalTags = typeof original.tags === "object" && !Array.isArray(original.tags) ? original.tags : {};
  const originalRecognitions = recognitionList(originalTags.recognition);

  const originalAlgorithms = original.algorithms || [];
  const unchanged =
    scramble === (original.scramble || "") &&
    sameStringArray(recognitions, originalRecognitions) &&
    algorithms.length === originalAlgorithms.length &&
    algorithms.every((value, index) => value === originalAlgorithms[index]);

  if (unchanged) {
    state.edits.delete(caseId);
  } else {
    state.edits.set(caseId, { scramble, algorithms, recognition: recognitions });
  }

  const notes = {};
  for (const editor of card.querySelectorAll(".algorithm-editor")) {
    const algorithm = editor.value.trim();
    const note = editor.parentElement.querySelector(".card-algorithm-note-editor")?.value.trim();
    if (algorithm && note) notes[algorithm] = note;
  }
  state.algorithmNotes.set(caseId, notes);
  state.editingCaseId = "";
  savePersonalState();
  refreshRecognitionFilters();
  render();
}


function renderDatasetOptions() {
  const bundled = window.AlgNoteBundledData || {};
  const sectionName = (algset) => algset.puzzle === "3x3"
    ? `3x3 ${["f2l", "oll", "pll"].includes(algset.id) ? "CFOP" : "ZB"}`
    : algset.puzzle || "FTO";
  const puzzleOrder = ["FTO", "SQ1", "3x3 CFOP", "3x3 ZB"];
  const keys = Object.keys(bundled).sort((a, b) => {
    const algsetA = bundled[a]["algset.json"] || {};
    const algsetB = bundled[b]["algset.json"] || {};
    const puzzleA = sectionName(algsetA);
    const puzzleB = sectionName(algsetB);
    const puzzleCompare =
      (puzzleOrder.indexOf(puzzleA) === -1 ? puzzleOrder.length : puzzleOrder.indexOf(puzzleA)) -
      (puzzleOrder.indexOf(puzzleB) === -1 ? puzzleOrder.length : puzzleOrder.indexOf(puzzleB));
    if (puzzleCompare !== 0) return puzzleCompare;
    if (puzzleA === "FTO") {
      const order = ["tcp", "1l3t", "lbt"];
      const rank = (id) => order.includes(id) ? order.indexOf(id) : order.length;
      const compare = rank(algsetA.id) - rank(algsetB.id);
      if (compare !== 0) return compare;
    }
    return (algsetA.name || a).localeCompare(algsetB.name || b);
  });

  elements.datasetSelect.replaceChildren();
  elements.datasetHomeGrid.replaceChildren();

  const puzzleSections = new Map();
  for (const key of keys) {
    const algset = bundled[key]["algset.json"] || {};
    const cases = bundled[key]["cases.json"]?.cases || [];
    const previewCase = normalizeDataset(bundled[key]).cases.find((item) => (item.svg || "").trim());
    const option = document.createElement("option");
    option.value = key;
    option.textContent = algset.name || key;
    elements.datasetSelect.append(option);

    const button = document.createElement("button");
    button.className = "dataset-choice-button";
    button.type = "button";
    button.dataset.datasetKey = key;

    const name = document.createElement("strong");
    name.textContent = algset.name || key;
    const meta = document.createElement("span");
    meta.textContent = `${algset.puzzle || "FTO"} · ${formatCaseCount(cases.length)}`;

    const preview = document.createElement("div");
    preview.className = "dataset-choice-preview";
    if (previewCase?.svg) {
      preview.innerHTML = previewCase.svg;
    } else {
      preview.classList.add("is-missing");
      preview.textContent = t("noImage");
    }

    const textBlock = document.createElement("div");
    textBlock.className = "dataset-choice-text";
    textBlock.append(name, meta);

    button.append(preview, textBlock);

    const puzzle = sectionName(algset);
    if (!puzzleSections.has(puzzle)) {
      const section = document.createElement("section");
      section.className = "dataset-puzzle-section";
      section.dataset.puzzle = puzzle;

      const title = document.createElement("h3");
      title.className = "dataset-puzzle-title";
      title.textContent = `[${puzzle}]`;

      const grid = document.createElement("div");
      grid.className = "dataset-puzzle-grid";

      section.append(title, grid);
      elements.datasetHomeGrid.append(section);
      puzzleSections.set(puzzle, grid);
    }
    puzzleSections.get(puzzle).append(button);
  }

  renderPresetShortcuts();
  return keys;
}


function collectPinnedPresetShortcuts() {
  const bundled = window.AlgNoteBundledData || {};
  const keys = Object.keys(bundled).sort((a, b) => {
    const nameA = bundled[a]["algset.json"]?.name || a;
    const nameB = bundled[b]["algset.json"]?.name || b;
    return nameA.localeCompare(nameB);
  });
  const shortcuts = [];

  for (const key of keys) {
    const dataset = normalizeDataset(bundled[key]);
    const algset = bundled[key]["algset.json"] || {};
    const saved = loadJson(selectionPresetKey(datasetKey(dataset)), { presets: [] });
    for (const preset of saved.presets || []) {
      if (!preset?.id || !preset.name || preset.pinned !== true) continue;
      shortcuts.push({
        datasetKey: key,
        presetId: String(preset.id),
        presetName: String(preset.name),
        supportsDrill: !(dataset.puzzle === "SQ1" && dataset.algset === "csp"),
        selectedCount: Array.isArray(preset.selectedCards) ? preset.selectedCards.length : 0,
        datasetName: algset.name || key,
        puzzle: algset.puzzle || "FTO",
      });
    }
  }

  return shortcuts;
}


function renderPresetShortcuts() {
  const shortcuts = collectPinnedPresetShortcuts();
  elements.presetShortcutGrid.replaceChildren();
  elements.presetShortcutEmpty.hidden = shortcuts.length > 0;
  if (!shortcuts.length) return;

  const fragment = document.createDocumentFragment();
  for (const shortcut of shortcuts) {
    const card = document.createElement("div");
    card.className = "preset-shortcut-card";
    card.dataset.datasetKey = shortcut.datasetKey;
    card.dataset.presetId = shortcut.presetId;
    const button = document.createElement("button");
    button.className = "preset-shortcut-button";
    button.type = "button";

    const icon = document.createElement("span");
    icon.className = "preset-shortcut-icon";
    icon.setAttribute("aria-hidden", "true");
    icon.textContent = "★";

    const text = document.createElement("span");
    text.className = "preset-shortcut-text";
    const name = document.createElement("strong");
    name.textContent = shortcut.presetName;
    const meta = document.createElement("span");
    meta.textContent = `${shortcut.puzzle} · ${shortcut.datasetName} · ${formatCaseCount(shortcut.selectedCount)}`;
    text.append(name, meta);

    button.append(icon, text);
    card.append(button);
    if (shortcut.supportsDrill && shortcut.selectedCount) {
      const drill = document.createElement("button");
      drill.type = "button";
      drill.className = "preset-shortcut-drill";
      drill.textContent = `▶ ${t("drill")}`;
      drill.setAttribute("aria-label", `${shortcut.presetName} ${t("startDrill")}`);
      card.append(drill);
    }
    fragment.append(card);
  }

  elements.presetShortcutGrid.append(fragment);
}


function updateDatasetChoiceButtons() {
  for (const button of elements.datasetHomeGrid.querySelectorAll(".dataset-choice-button")) {
    button.classList.toggle("is-active", button.dataset.datasetKey === elements.datasetSelect.value);
  }
}


function loadBundledDataset(key, options = {}) {
  const bundled = window.AlgNoteBundledData || {};
  if (!bundled[key]) return;
  elements.datasetSelect.value = key;
  showNoteView();
  setDataset(bundled[key]);
  if (options.presetId && applySelectionPresetById(options.presetId) && options.startDrill) {
    startDrill();
  }
  updateDatasetChoiceButtons();
}


elements.datasetSelect.addEventListener("change", (event) => {
  loadBundledDataset(event.target.value);
});

elements.homeButton.addEventListener("click", () => {
  showHomeView();
});

elements.languageButton.addEventListener("click", (event) => {
  event.stopPropagation();
  toggleLanguageMenu();
});

elements.languagePopover.addEventListener("click", (event) => {
  const button = event.target.closest("[data-language]");
  if (!button) return;
  event.stopPropagation();
  const nextLanguage = button.dataset.language;
  if (!LANGUAGES.has(nextLanguage)) return;
  state.language = nextLanguage;
  saveJson("language", state.language);
  applyLanguage();
  closeLanguageMenu();
});

elements.homeSettingsButton.addEventListener("click", (event) => {
  event.stopPropagation();
  toggleHomeSettings();
});

elements.homeSettingsPopover.addEventListener("click", (event) => {
  event.stopPropagation();
});

elements.homeSettingsBackdrop.addEventListener("click", (event) => {
  event.stopPropagation();
  closeHomeSettings();
});

for (const button of elements.accentThemeButtons) {
  button.addEventListener("click", () => {
    const nextTheme = button.dataset.accentTheme;
    if (!ACCENT_THEMES.has(nextTheme)) return;
    state.accentTheme = nextTheme;
    saveJson("accentTheme", state.accentTheme);
    applyAccentTheme();
  });
}

for (const button of elements.appearanceButtons) {
  button.addEventListener("click", () => {
    const nextAppearance = button.dataset.appearance;
    if (!APPEARANCES.has(nextAppearance)) return;
    state.appearance = nextAppearance;
    saveJson("appearance", state.appearance);
    if (state.designTheme !== "default") {
      state.designTheme = "default";
      saveJson("designTheme", state.designTheme);
      applyDesignTheme();
    }
    applyAppearance();
  });
}

for (const button of elements.designThemeButtons) {
  button.addEventListener("click", () => {
    const nextTheme = button.dataset.designTheme;
    if (!DESIGN_THEMES.has(nextTheme) || state.designTheme === nextTheme) return;
    state.designTheme = nextTheme;
    applyDesignTheme();
  });
}

elements.confirmDesignThemeButton.addEventListener("click", () => {
  saveJson("designTheme", state.designTheme);
  closeHomeSettings();
});

window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => {
  if (state.appearance === "system") applyAppearance();
});

elements.datasetHomeGrid.addEventListener("click", (event) => {
  const button = event.target.closest(".dataset-choice-button");
  if (!button) return;
  loadBundledDataset(button.dataset.datasetKey);
  saveJson("lastBundledDataset", button.dataset.datasetKey);
});

elements.presetShortcutGrid.addEventListener("click", (event) => {
  const button = event.target.closest("button");
  if (!button) return;
  const { datasetKey, presetId } = button.closest(".preset-shortcut-card").dataset;
  loadBundledDataset(datasetKey, { presetId, startDrill: button.classList.contains("preset-shortcut-drill") });
  saveJson("lastBundledDataset", datasetKey);
});

elements.searchInput.addEventListener("input", (event) => {
  state.query = event.target.value;
  state.selectedCaseId = "";
  render();
});

for (const button of elements.filterMenuButtons) {
  button.addEventListener("click", () => {
    const panel = document.getElementById(`${button.dataset.filterMenu}FilterOptions`);
    const willOpen = panel.hidden;
    closeFilterMenus();
    if (willOpen) {
      openFilterMenu(button.dataset.filterMenu);
    }
  });
}

elements.toolbarToggleButton.addEventListener("click", () => {
  state.toolbarControlsCollapsed = !state.toolbarControlsCollapsed;
  saveJson("toolbarControlsCollapsed", state.toolbarControlsCollapsed);
  if (state.toolbarControlsCollapsed) closeFilterMenus();
  updateToolbarControls();
});

document.addEventListener("click", (event) => {
  if (event.target instanceof Element && event.target.closest(".language-wrapper")) return;
  closeLanguageMenu();
  if (event.target instanceof Element && event.target.closest(".home-settings-wrapper")) return;
  closeHomeSettings();
  if (event.target instanceof Element && event.target.closest(".filter-menu")) return;
  closeFilterMenus();
  if (event.target instanceof Element && event.target.closest(".quiz-order-control")) return;
  closeQuizOrderPanel();
  if (event.target instanceof Element && event.target.closest(".drill-auf-control, #drillAufDialog")) return;
  if (event.target instanceof Element && event.target.closest(".drill-order-control")) return;
  closeDrillAufPanel();
  closeDrillOrderPanel();
});

function toggleFilterValue(set, value) {
  if (set.has(value)) {
    set.delete(value);
  } else {
    set.add(value);
  }
  state.selectedCaseId = "";
  render();
}

elements.groupFilterOptions.addEventListener("change", (event) => {
  if (event.target.matches("input[type='checkbox']")) toggleFilterValue(state.groupFilters, event.target.value);
});

elements.recognitionFilterOptions.addEventListener("click", (event) => {
  const button = event.target.closest(".filter-choice-button");
  if (!button) return;
  event.stopPropagation();
  toggleFilterValue(state.recognitionFilters, button.dataset.value);
  openFilterMenu("recognition");
});

elements.bookmarkFilterOptions.addEventListener("click", (event) => {
  const button = event.target.closest(".filter-choice-button");
  if (!button) return;
  event.stopPropagation();
  toggleFilterValue(state.bookmarkFilters, button.dataset.value);
  openFilterMenu("bookmark");
});

elements.drillFilterOptions.addEventListener("click", (event) => {
  const button = event.target.closest("[data-value]");
  if (!button) return;
  event.stopPropagation();
  const value = button.dataset.value;
  if (value === "all") state.drillFilters.clear();
  else if (state.drillFilters.has(value)) state.drillFilters.delete(value);
  else {
    if (value === "unrated") state.drillFilters.clear();
    else state.drillFilters.delete("unrated");
    state.drillFilters.add(value);
  }
  render();
  openFilterMenu("drill");
});

elements.algMinBadRatingsInput.addEventListener("change", () => {
  state.minBadRatings = normalizeMinBadRatings(elements.algMinBadRatingsInput.valueAsNumber);
  render({ preserveDrillFilterChoices: true });
  saveCurrentViewState();
});

for (const button of elements.viewModeButtons) {
  button.addEventListener("click", () => {
    const nextMode = button.dataset.viewMode;
    if (!VIEW_MODES.has(nextMode) || state.viewMode === nextMode) return;
    state.viewMode = nextMode;
    state.editingCaseId = "";
    state.selectedCaseId = "";
    saveJson("viewModeV3", state.viewMode);
    render();
  });
}

elements.saveSelectedPresetButton.addEventListener("click", () => {
  saveSelectionPresetFromIds([...state.selectedCards], t("noSelectedAlgorithms"));
});

elements.saveFilteredPresetButton.addEventListener("click", () => {
  saveSelectionPresetFromIds(visibleCases().map((item) => item.id), t("noFilteredAlgorithms"));
});

function handleSelectionPresetAction(event) {
  const button = event.target.closest("[data-preset-action]");
  const presetNode = event.target.closest("[data-preset-id]");
  if (!button || !presetNode) return;

  const preset = state.selectionPresets.find((entry) => entry.id === presetNode.dataset.presetId);
  if (!preset) return;

  if (button.dataset.presetAction === "delete") {
    if (!window.confirm(t("deletePresetConfirm").replace("{name}", preset.name))) return;
    state.selectionPresets = state.selectionPresets.filter((entry) => entry.id !== preset.id);
    if (state.activeSelectionPresetId === preset.id) state.activeSelectionPresetId = "";
    if (state.editingSelectionPresetId === preset.id) state.editingSelectionPresetId = "";
    if (state.editingSelectionPresetDraft?.id === preset.id) state.editingSelectionPresetDraft = null;
    saveSelectionPresets();
    renderPresetShortcuts();
    render();
    return;
  }

  if (button.dataset.presetAction === "pin") {
    preset.pinned = !preset.pinned;
    saveSelectionPresets();
    renderPresetShortcuts();
    render();
    return;
  }

  if (button.dataset.presetAction === "edit") {
    const willOpen = state.editingSelectionPresetId !== preset.id;
    state.editingSelectionPresetId = willOpen ? preset.id : "";
    state.editingSelectionPresetDraft = willOpen
      ? { id: preset.id, name: preset.name, selectedCards: [...preset.selectedCards] }
      : null;
    render();
    return;
  }

  if (button.dataset.presetAction === "close-edit") {
    state.editingSelectionPresetId = "";
    state.editingSelectionPresetDraft = null;
    render();
    return;
  }

  if (button.dataset.presetAction === "save-changes") {
    const draft = state.editingSelectionPresetDraft;
    if (!draft || draft.id !== preset.id) return;
    const name = draft.name.trim();
    if (!name) {
      presetNode.querySelector("[data-preset-edit-name]")?.focus();
      return;
    }
    if (hasDuplicatePresetName(name, preset.id)) {
      window.alert(t("duplicatePresetName"));
      presetNode.querySelector("[data-preset-edit-name]")?.focus();
      return;
    }
    draft.name = name;
    const changes = presetEditChangeSummary(preset, draft);
    if (!changes.length) {
      state.editingSelectionPresetId = "";
      state.editingSelectionPresetDraft = null;
      render();
      return;
    }
    if (!window.confirm(t("presetChangesConfirm").replace("{changes}", changes.join("\n")))) return;
    preset.name = name;
    preset.selectedCards = [...draft.selectedCards];
    state.editingSelectionPresetId = "";
    state.editingSelectionPresetDraft = null;
    saveSelectionPresets();
    renderPresetShortcuts();
    render();
    return;
  }

  if (button.dataset.presetAction === "add-current-selection" || button.dataset.presetAction === "remove-current-selection") {
    if (!state.selectedCards.size) {
      window.alert(t("noSelectedAlgorithms"));
      return;
    }
    const draft = state.editingSelectionPresetDraft;
    if (!draft || draft.id !== preset.id) return;
    draft.selectedCards = button.dataset.presetAction === "add-current-selection"
      ? [...new Set([...draft.selectedCards, ...state.selectedCards])]
      : draft.selectedCards.filter((id) => !state.selectedCards.has(id));
    render();
    return;
  }

  applySelectionPreset(preset);
}

function handleSelectionPresetNameInput(event) {
  const nameInput = event.target.closest("[data-preset-edit-name]");
  const presetNode = event.target.closest("[data-preset-id]");
  if (!nameInput || !presetNode || state.editingSelectionPresetDraft?.id !== presetNode.dataset.presetId) return;
  state.editingSelectionPresetDraft.name = nameInput.value;
}

elements.favoritePresetList.addEventListener("click", handleSelectionPresetAction);
elements.favoritePresetList.addEventListener("input", handleSelectionPresetNameInput);
elements.presetEditModal.addEventListener("click", handleSelectionPresetAction);
elements.presetEditModal.addEventListener("input", handleSelectionPresetNameInput);


elements.selectedOnlyButton.addEventListener("click", () => {
  state.selectedOnly = !state.selectedOnly;
  state.selectedCaseId = "";
  render();
});

elements.selectAllCardsButton.addEventListener("click", () => {
  for (const item of visibleCases()) {
    state.selectedCards.add(item.id);
  }
  state.activeSelectionPresetId = "";
  saveSelectionPresets();
  render();
});

elements.clearSelectedCardsButton.addEventListener("click", () => {
  state.selectedCards = new Set();
  state.selectedOnly = false;
  state.selectedCaseId = "";
  state.activeSelectionPresetId = "";
  saveSelectionPresets();
  render();
});

elements.quizStartButton.addEventListener("click", openQuiz);

elements.quizCloseButton.addEventListener("click", closeQuiz);

elements.quizResumeButton.addEventListener("click", () => {
  if (!state.quiz.pendingSession) return;
  restoreQuizSession(state.quiz.pendingSession);
  renderQuiz();
});

elements.quizNewButton.addEventListener("click", () => {
  startNewQuiz("recap");
});

elements.quizRecapModeButton.addEventListener("click", () => {
  if (state.quiz.screen === "question" && state.quiz.mode === "recap") return;
  startNewQuiz("recap");
});

elements.quizTrainModeButton.addEventListener("click", () => {
  if (state.quiz.screen === "question" && state.quiz.mode === "train") return;
  startNewQuiz("train");
});

elements.quizOrderButton.addEventListener("click", (event) => {
  event.stopPropagation();
  toggleQuizOrderPanel();
});

elements.quizOrderPanel.addEventListener("click", (event) => {
  const button = event.target.closest("[data-quiz-order]");
  if (!button) return;
  event.stopPropagation();
  const mode = normalizeQuizOrderMode(button.dataset.quizOrder);
  if (mode !== state.quiz.orderMode) {
    const pending = state.quiz.screen === "resume" ? state.quiz.pendingSession : null;
    const sourceIds = pending?.sourceIds || state.quiz.sourceIds;
    const round = pending?.round ?? state.quiz.round;
    const initialResult = pending?.initialResult ?? state.quiz.initialResult;
    saveQuizOrderMode(mode);
    startNewQuiz(state.quiz.mode, sourceIds, round, initialResult);
  }
  closeQuizOrderPanel();
  renderQuiz();
});

elements.quizChoices.addEventListener("click", (event) => {
  const button = event.target.closest("[data-quiz-algorithm]");
  if (button) answerQuiz(button.dataset.quizAlgorithm);
});

elements.quizPreviousButton.addEventListener("click", () => {
  if (state.quiz.index <= 0) return;
  state.quiz.index -= 1;
  saveQuizState();
  renderQuiz();
});

elements.quizDetailButton.addEventListener("click", () => {
  const question = currentQuizQuestion();
  if (question) openCaseDetail(question.caseId);
});

elements.quizNextButton.addEventListener("click", advanceQuiz);

elements.quizWrongList.addEventListener("click", (event) => {
  const button = event.target.closest("[data-quiz-detail-id]");
  if (button) openCaseDetail(button.dataset.quizDetailId);
});

elements.quizRetryButton.addEventListener("click", () => {
  const wrongIds = [...new Set(quizResultData().wrong.map((question) => question.caseId))];
  if (wrongIds.length) startNewQuiz("recap", wrongIds, state.quiz.round + 1, state.quiz.initialResult);
});

elements.quizRestartButton.addEventListener("click", () => {
  startNewQuiz(state.quiz.mode);
});

elements.drillStartButton.addEventListener("click", () => {
  startDrill();
});

const focusMode = elements.focusDialog.querySelector("form").elements.goal;

function updateFocusInputs() {
  elements.focusMinutes.disabled = focusMode.value !== "minutes";
  elements.focusCount.disabled = focusMode.value !== "count";
}

elements.focusDialog.addEventListener("change", updateFocusInputs);

elements.focusButton.addEventListener("click", () => {
  elements.focusDialog.returnValue = "";
  focusMode.value = loadJson("focusGoalMode", "minutes");
  elements.focusMinutes.value = loadJson("focusMinutes", elements.focusMinutes.defaultValue);
  elements.focusCount.value = loadJson("focusCount", elements.focusCount.defaultValue);
  updateFocusInputs();
  elements.focusDialog.showModal();
  (elements.focusMinutes.disabled ? elements.focusCount : elements.focusMinutes).select();
});

elements.focusDialog.addEventListener("close", () => {
  if (elements.focusDialog.returnValue === "start") {
    const input = focusMode.value === "count" ? elements.focusCount : elements.focusMinutes;
    saveJson("focusGoalMode", focusMode.value);
    saveJson(input.id, input.valueAsNumber);
    startFocusGoal(focusMode.value, input.valueAsNumber);
  }
  if (elements.focusDialog.returnValue === "stop") stopFocusTimer();
});

elements.drillRecapModeButton.addEventListener("click", () => {
  setDrillMode("recap");
});

elements.drillTrainModeButton.addEventListener("click", () => {
  setDrillMode("train");
});

elements.drillRandomAufButton.addEventListener("click", (event) => {
  event.stopPropagation();
  toggleDrillAufPanel();
});

document.addEventListener("pointerdown", () => {
  hideWeightTip();
  weightLongPress = false;
}, true);
window.addEventListener("resize", hideWeightTip);
elements.drillStatsPanel.addEventListener("scroll", hideWeightTip);
elements.drillOrderButton.addEventListener("pointerenter", scheduleWeightTip);
elements.drillOrderButton.addEventListener("pointerleave", leaveWeightTip);
elements.drillOrderButton.addEventListener("pointerdown", (event) => {
  if (event.pointerType !== "touch" || state.drill.mode !== "train" || !state.drill.weighted) return;
  weightTipTimer = setTimeout(() => {
    weightLongPress = true;
    showWeightTip(elements.drillOrderButton);
  }, 500);
});
elements.drillOrderButton.addEventListener("pointerup", () => clearTimeout(weightTipTimer));
elements.drillOrderButton.addEventListener("pointercancel", hideWeightTip);
elements.drillOrderButton.addEventListener("contextmenu", (event) => {
  if (state.drill.mode === "train" && state.drill.weighted) event.preventDefault();
});
elements.drillOrderButton.addEventListener("click", (event) => {
  event.stopPropagation();
  if (weightLongPress) {
    weightLongPress = false;
    return;
  }
  if (state.drill.mode === "train") {
    state.drill.weighted = !state.drill.weighted;
    saveJson(`drillWeighted.${state.key}`, state.drill.weighted);
    updateDrillOrderControls();
    renderDrillStatistics();
    saveDrillState();
    return;
  }
  toggleDrillOrderPanel();
});

elements.drillOrderPanel.addEventListener("click", (event) => {
  const button = event.target.closest("[data-drill-order]");
  if (!button) return;
  event.stopPropagation();
  const mode = normalizeDrillOrderMode(button.dataset.drillOrder);
  if (mode !== state.drill.orderMode) {
    saveDrillOrderMode(mode);
    if (state.drill.active) {
      state.drill.queue = drillQueue(state.drill.source);
      state.drill.index = 0;
      state.drill.currentSetup = makeDrillSetup(currentDrillItem());
      state.drill.completed = !state.drill.queue.length;
      resetDrillTimer();
    }
  }
  closeDrillOrderPanel();
  renderDrill();
});

elements.drillAufCloseButton.addEventListener("click", closeDrillAufPanel);
elements.probabilityButton.addEventListener("click", () => elements.probabilityDialog.showModal());

elements.drillAufDialog.addEventListener("cancel", (event) => {
  event.preventDefault();
  closeDrillAufPanel();
});
elements.drillAufDialog.addEventListener("click", (event) => {
  if (event.target !== elements.drillAufDialog) return;
  const rect = elements.drillAufDialog.getBoundingClientRect();
  if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) {
    closeDrillAufPanel();
  }
});

elements.drillAufPanel.addEventListener("click", (event) => {
  const button = event.target.closest("[data-auf-mode], [data-viewpoint]");
  if (!button) return;
  event.stopPropagation();
  if (button.dataset.viewpoint) {
    const value = button.dataset.viewpoint;
    const selected = state.drill.viewpoints;
    if (selected.includes(value) && selected.length === 1) return;
    state.drill.viewpoints = normalizeDrillViewpoints(selected.includes(value)
      ? selected.filter((entry) => entry !== value) : [...selected, value]);
    saveJson(`drillViewpoints.${state.key}`, state.drill.viewpoints);
  } else {
    saveDrillAufMode(button.dataset.aufMode);
  }
  if (!supportsDrillViewpoints()) closeDrillAufPanel();
  if (state.drill.active && state.drill.timerStatus === "idle" && !state.drill.completed) {
    state.drill.currentSetup = makeDrillSetup(currentDrillItem());
  }
  renderDrill();
});

elements.drillCloseButton.addEventListener("click", () => {
  closeDrill();
});

elements.drillShortcutButton.addEventListener("click", (event) => {
  event.stopPropagation();
  toggleDrillShortcutPanel();
});

elements.drillLiveButton.addEventListener("click", () => setDrillLivePanel(elements.drillLivePanel.hidden));
document.getElementById("drillLiveClose").addEventListener("click", () => setDrillLivePanel(false));

function positionDrillLivePanel(x, y) {
  const panel = elements.drillLivePanel;
  panel.style.left = `${Math.max(0, Math.min(x, window.innerWidth - panel.offsetWidth))}px`;
  panel.style.top = `${Math.max(0, Math.min(y, window.innerHeight - panel.offsetHeight))}px`;
}

function dragDrillLivePanel(event) {
  if (event.button !== 0 || !event.isPrimary) return;
  event.preventDefault();
  const panel = elements.drillLivePanel;
  const handle = event.currentTarget;
  const resizing = handle.id === "drillLiveResize";
  const bounds = panel.getBoundingClientRect();
  const offsetX = event.clientX - bounds.left;
  const offsetY = event.clientY - bounds.top;
  const move = (pointer) => {
    if (panel.parentElement !== elements.drillOverlay) {
      elements.drillOverlay.append(panel);
      panel.style.width = `${bounds.width}px`;
      panel.style.height = `${bounds.height}px`;
      handle.setPointerCapture(event.pointerId);
    }
    if (resizing) {
      const width = bounds.width + pointer.clientX - event.clientX;
      const height = bounds.height + pointer.clientY - event.clientY;
      panel.style.width = `${Math.min(window.innerWidth - bounds.left, Math.max(160, width))}px`;
      panel.style.height = `${Math.min(window.innerHeight - bounds.top, Math.max(150, height))}px`;
      positionDrillLivePanel(bounds.left, bounds.top);
    } else {
      positionDrillLivePanel(pointer.clientX - offsetX, pointer.clientY - offsetY);
    }
  };
  handle.setPointerCapture(event.pointerId);
  handle.addEventListener("pointermove", move);
  handle.addEventListener("lostpointercapture", () => handle.removeEventListener("pointermove", move), { once: true });
}

elements.drillLiveHandle.addEventListener("pointerdown", dragDrillLivePanel);
document.getElementById("drillLiveResize").addEventListener("pointerdown", dragDrillLivePanel);
elements.drillShowAnswerButton.addEventListener("click", () => {
  toggleDrillAnswer();
});

elements.drillMain.addEventListener("pointerup", (event) => {
  if (event.pointerType !== "touch") return;
  toggleDrillTimer();
});

elements.drillUndoButton.addEventListener("click", () => {
  undoDrillResult();
});

elements.drillToggleHistoryButton.addEventListener("click", () => {
  state.drill.historyExpanded = !state.drill.historyExpanded;
  renderDrill();
});

elements.drillHistorySideButton.addEventListener("click", () => {
  state.drill.historySide = state.drill.historySide === "left" ? "right" : "left";
  saveJson("drillHistorySide", state.drill.historySide);
  updateDrillHistoryLayout();
});

elements.drillClearResultsButton.addEventListener("click", () => {
  clearDrillResults();
});

elements.drillExcludeGoodInput.addEventListener("change", () => {
  changeDrillFilters({ ...state.drill.filters, excludeGood: elements.drillExcludeGoodInput.checked });
});

for (const input of elements.drillTargetInputs) {
  input.addEventListener("change", () => {
    if (input.checked) changeDrillFilters({ ...state.drill.filters, target: input.value });
  });
}

elements.drillMinBadRatingsInput.addEventListener("change", () => {
  changeDrillFilters({ ...state.drill.filters, minBadRatings: elements.drillMinBadRatingsInput.valueAsNumber });
});

elements.drillResetFilterButton.addEventListener("click", () => changeDrillFilters({}));

elements.drillStatsPanel.addEventListener("click", (event) => {
  const button = event.target.closest("[data-stats-sort]");
  if (!button) return;
  const key = button.dataset.statsSort;
  const previous = state.drill.statsSort;
  state.drill.statsSort = { key, descending: previous.key === key ? !previous.descending : key !== "name" };
  renderDrillStatistics();
});

for (const [button, tab] of [[elements.drillSessionTab, "session"], [elements.drillStatsTab, "stats"]]) {
  button.addEventListener("click", () => {
    state.drill.recordTab = tab;
    state.drill.historyExpanded = true;
    renderDrill();
  });
}

elements.drillResultList.addEventListener("click", (event) => {
  const deleteButton = event.target.closest("[data-result-delete-id]");
  if (deleteButton) {
    deleteDrillResult(deleteButton.dataset.resultDeleteId);
    return;
  }
  const ratingButton = event.target.closest("[data-result-rating-id]");
  if (ratingButton) {
    if (state.drill.timerStatus === "running") return;
    const result = state.drill.results.find((item) => item.id === ratingButton.dataset.resultRatingId);
    if (!result) return;
    removeResultRating(result);
    result.rating = result.rating === ratingButton.dataset.rating ? "" : ratingButton.dataset.rating;
    if (result.rating) adjustCaseRating(result.caseId, result.rating, 1);
    result.ratingCounted = true;
    savePersonalState();
    refreshDrillFilterTargets();
    renderDrill();
    return;
  }
  const detailBody = event.target.closest("[data-result-detail-id]");
  if (!detailBody) return;
  showDrillResultDetail(detailBody.dataset.resultDetailId);
});

elements.drillResultList.addEventListener("keydown", (event) => {
  if (!["Enter", " "].includes(event.key)) return;
  const detailBody = event.target.closest("[data-result-detail-id]");
  if (!detailBody) return;
  event.preventDefault();
  showDrillResultDetail(detailBody.dataset.resultDetailId);
});

elements.sidebarOpenButton.addEventListener("click", () => {
  state.sidebarOpen = !state.sidebarOpen;
  saveJson("sidebarOpen", state.sidebarOpen);
  updateSidebarLayout();
});

elements.sidebarResizeHandle.addEventListener("pointerdown", (event) => {
  if (window.matchMedia("(max-width: 720px)").matches) return;
  event.preventDefault();
  elements.sidebarResizeHandle.setPointerCapture(event.pointerId);
  document.body.classList.add("is-resizing-sidebar");

  const handleMove = (moveEvent) => {
    state.sidebarWidth = clampSidebarWidth(moveEvent.clientX);
    updateSidebarLayout();
  };

  const handleUp = () => {
    saveJson("sidebarWidth", state.sidebarWidth);
    document.body.classList.remove("is-resizing-sidebar");
    elements.sidebarResizeHandle.removeEventListener("pointermove", handleMove);
    elements.sidebarResizeHandle.removeEventListener("pointerup", handleUp);
    elements.sidebarResizeHandle.removeEventListener("pointercancel", handleUp);
  };

  elements.sidebarResizeHandle.addEventListener("pointermove", handleMove);
  elements.sidebarResizeHandle.addEventListener("pointerup", handleUp);
  elements.sidebarResizeHandle.addEventListener("pointercancel", handleUp);
});

elements.drillResizeHandle.addEventListener("pointerdown", (event) => {
  if (!state.drill.active || window.matchMedia("(max-width: 720px)").matches) return;
  event.preventDefault();
  event.stopPropagation();
  elements.drillResizeHandle.setPointerCapture(event.pointerId);
  document.body.classList.add("is-resizing-drill");

  const handleMove = (moveEvent) => {
    const bounds = elements.drillBody.getBoundingClientRect();
    const width = state.drill.historySide === "left"
      ? moveEvent.clientX - bounds.left
      : bounds.right - moveEvent.clientX;
    state.drill.historyWidth = clampDrillHistoryWidth(width);
    updateDrillHistoryLayout();
  };

  const handleUp = () => {
    saveJson("drillHistoryWidth", state.drill.historyWidth);
    document.body.classList.remove("is-resizing-drill");
    elements.drillResizeHandle.removeEventListener("pointermove", handleMove);
    elements.drillResizeHandle.removeEventListener("pointerup", handleUp);
    elements.drillResizeHandle.removeEventListener("pointercancel", handleUp);
  };

  elements.drillResizeHandle.addEventListener("pointermove", handleMove);
  elements.drillResizeHandle.addEventListener("pointerup", handleUp);
  elements.drillResizeHandle.addEventListener("pointercancel", handleUp);
});

window.AlgNoteCustomJson.init(t, downloadJson);

elements.exportJsonButton.addEventListener("click", () => {
  updateExportPanel();
});

elements.copyJsonButton.addEventListener("click", async () => {
  await navigator.clipboard.writeText(elements.exportJsonText.value);
});

elements.downloadJsonButton.addEventListener("click", () => {
  downloadJson(elements.exportJsonText.value, "alg-note-edited-cases.json");
});

elements.resetJsonButton.addEventListener("click", () => {
  if (!window.confirm(t("resetJsonConfirm"))) return;
  resetSavedJsonEdits();
});

elements.closeExportButton.addEventListener("click", () => {
  elements.exportPanel.hidden = true;
});

elements.clearFiltersButton.addEventListener("click", () => {
  state.query = "";
  state.groupFilters = new Set();
  state.recognitionFilters = new Set();
  state.bookmarkFilters = new Set();
  state.drillFilters = new Set();
  state.minBadRatings = DEFAULT_MIN_BAD_RATINGS;
  state.selectedCaseId = "";
  elements.searchInput.value = "";
  render();
});

function handleCaseAction(event) {
  const playAlgorithm = event.target.closest(".play-case-algorithm");
  if (playAlgorithm) {
    const item = effectiveCases().find(item => item.id === playAlgorithm.closest(".case-card")?.dataset.caseId);
    const index = Number(playAlgorithm.dataset.algorithmIndex);
    if (item && item.algorithms[index]) window.AlgNoteCasePlayer.open(item, item.algorithms[index], index, playAlgorithm, ["1l3t", "tcp", "lbt"].includes(state.dataset.algset) ? "cif" : undefined, state.dataset.puzzle);
    return;
  }
  if (event.target.closest(".close-detail-button")) {
    closeCaseDetail();
    return;
  }

  if (event.target.closest(".prev-detail-button")) {
    moveSelectedCase(-1);
    return;
  }

  if (event.target.closest(".next-detail-button")) {
    moveSelectedCase(1);
    return;
  }

  const groupTitle = event.target.closest(".case-group-title");
  if (groupTitle) {
    const groupCards = [...groupTitle.closest(".case-group-section").querySelectorAll(".case-card")];
    const groupIds = groupCards.map((card) => card.dataset.caseId).filter(Boolean);
    const shouldClear = groupIds.length > 0 && groupIds.every((id) => state.selectedCards.has(id));
    for (const id of groupIds) {
      if (shouldClear) {
        state.selectedCards.delete(id);
      } else {
        state.selectedCards.add(id);
      }
    }
    state.activeSelectionPresetId = "";
    saveSelectionPresets();
    render();
    return;
  }

  const card = event.target.closest(".case-card");
  if (!card) return;

  const caseId = card.dataset.caseId;
  if (event.target.closest(".reset-case-ratings")) {
    resetCaseRatings(caseId);
    return;
  }
  const noteToggle = event.target.closest(".toggle-card-algorithm-note");
  if (noteToggle) {
    const field = noteToggle.closest(".card-algorithm-note-field");
    const input = field.querySelector(".card-algorithm-note-input");
    const expanded = input.hidden;
    input.hidden = !expanded;
    noteToggle.setAttribute("aria-expanded", String(expanded));
    noteToggle.textContent = t(expanded ? "lessNote" : "addNote");
    if (expanded) input.querySelector("textarea").focus();
    return;
  }
  const note = event.target.closest(".algorithm-note");
  if (note) {
    if (event.target.closest(".toggle-algorithm-note")) {
      const text = note.querySelector(".algorithm-note-text");
      const expanded = text.classList.toggle("is-expanded");
      const button = note.querySelector(".toggle-algorithm-note");
      button.textContent = t(expanded ? "lessNote" : "moreNote");
      button.setAttribute("aria-expanded", String(expanded));
    }
    return;
  }
  if (event.target.closest(".edit-button")) {
    state.editingCaseId = state.editingCaseId === caseId ? "" : caseId;
    render();
    return;
  }

  if (event.target.closest(".add-algorithm-button")) {
    const list = card.querySelector(".algorithm-editor-list");
    const row = document.createElement("div");
    row.className = "algorithm-editor-row";

    const handle = document.createElement("button");
    handle.className = "algorithm-drag-handle icon-button";
    handle.type = "button";
    handle.textContent = "⠿";
    handle.setAttribute("aria-label", t("dragAlgorithm"));
    handle.title = t("dragAlgorithm");

    const textarea = document.createElement("textarea");
    textarea.className = "algorithm-editor";
    textarea.rows = 2;
    textarea.setAttribute("aria-label", t("editAlgorithm"));

    const removeButton = document.createElement("button");
    removeButton.className = "remove-algorithm-button icon-button";
    removeButton.type = "button";
    removeButton.textContent = "×";
    removeButton.setAttribute("aria-label", t("deleteAlgorithm"));
    removeButton.title = t("deleteAlgorithm");

    row.append(handle, textarea, removeButton, makeAlgorithmNoteEditor());
    list.insertBefore(row, card.querySelector(".edit-actions"));
    row.querySelector(".algorithm-editor").focus();
    return;
  }

  if (event.target.closest(".algorithm-drag-handle")) return;

  const removeAlgorithmButton = event.target.closest(".remove-algorithm-button");
  if (removeAlgorithmButton) {
    const rows = card.querySelectorAll(".algorithm-editor-row");
    if (rows.length > 1) {
      removeAlgorithmButton.closest(".algorithm-editor-row").remove();
    } else {
      removeAlgorithmButton.closest(".algorithm-editor-row").querySelector(".algorithm-editor").value = "";
    }
    return;
  }

  if (event.target.closest(".save-edit-button")) {
    saveCardEdit(card);
    return;
  }

  if (event.target.closest(".cancel-edit-button")) {
    state.editingCaseId = "";
    render();
    return;
  }

  if (event.target.closest(".setup-editor, .algorithm-editor, .card-algorithm-note-field, .recognition-edit-section")) {
    return;
  }

  const bookmarkButton = event.target.closest(".bookmark-button");
  if (bookmarkButton) {
    const nextBookmark = bookmarkButton.dataset.bookmark;
    if (state.bookmarks.get(caseId) === nextBookmark) {
      state.bookmarks.delete(caseId);
    } else {
      state.bookmarks.set(caseId, nextBookmark);
    }
    savePersonalState();
    render();
    return;
  }

  if (card.closest("#caseDetail")) {
    return;
  }

  if (state.selectedCards.has(caseId)) {
    state.selectedCards.delete(caseId);
  } else {
    state.selectedCards.add(caseId);
  }
  state.activeSelectionPresetId = "";
  saveSelectionPresets();
  render();

}


function startAlgorithmDrag(event) {
  const handle = event.target.closest(".algorithm-drag-handle");
  if (!handle || event.button !== 0 || !event.isPrimary) return;
  const row = handle.closest(".algorithm-editor-row");
  const list = row.parentElement;
  const rows = [...list.querySelectorAll(".algorithm-editor-row")];
  if (rows.length < 2) return;
  event.preventDefault();
  const capture = event.currentTarget;
  capture.setPointerCapture(event.pointerId);
  const origin = row.getBoundingClientRect();
  const offsetY = event.clientY - origin.top;
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const animations = new Map();
  let pointerY = event.clientY;
  let preview;
  let frame;
  let ended = false;
  let scroller = list.parentElement;
  while (scroller && !/(auto|scroll)/.test(getComputedStyle(scroller).overflowY)) scroller = scroller.parentElement;
  scroller ||= document.scrollingElement;

  function update() {
    if (ended) return;
    if (!row.isConnected) { finish(true); return; }
    if (!preview && Math.abs(pointerY - event.clientY) >= 5) {
      preview = row.cloneNode(true);
      preview.classList.add("algorithm-drag-preview");
      preview.setAttribute("aria-hidden", "true");
      preview.inert = true;
      Object.assign(preview.style, { left: `${origin.left}px`, width: `${origin.width}px` });
      // Keep the preview inside the modal/top layer, but outside the saved ALG list.
      (row.closest("dialog") || document.body).append(preview);
      row.classList.add("algorithm-drag-placeholder");
    }
    if (preview) {
      preview.style.top = `${pointerY - offsetY}px`;
      const bounds = scroller === document.scrollingElement ? { top: 0, bottom: innerHeight } : scroller.getBoundingClientRect();
      const edgeTop = Math.max(0, bounds.top);
      const edgeBottom = Math.min(innerHeight, bounds.bottom);
      const scroll = pointerY < edgeTop + 48 ? -10 : pointerY > edgeBottom - 48 ? 10 : 0;
      if (scroll) scroller.scrollTop += scroll;
      const siblings = [...list.querySelectorAll(".algorithm-editor-row")];
      // Read layout positions, independent of the current FLIP animation.
      const listTop = list.getBoundingClientRect().top;
      const centers = siblings.map((item) => listTop + item.offsetTop - list.offsetTop + item.offsetHeight / 2);
      const target = siblings.find((item, index) => item !== row && pointerY < centers[index]);
      const next = row.nextElementSibling;
      if ((target && target !== next) || (!target && next?.classList.contains("algorithm-editor-row"))) {
        const before = new Map(siblings.map((item) => [item, item.getBoundingClientRect().top]));
        animations.forEach((animation) => animation.cancel());
        animations.clear();
        list.insertBefore(row, target || list.querySelector(".edit-actions"));
        if (!reducedMotion) for (const item of siblings) {
          if (item === row) continue;
          const delta = before.get(item) - item.getBoundingClientRect().top;
          if (delta) animations.set(item, item.animate([
            { transform: `translateY(${delta}px)` }, { transform: "translateY(0)" },
          ], { duration: 160, easing: "ease-out" }));
        }
      }
    }
    frame = requestAnimationFrame(update);
  }
  function move(e) {
    if (e.pointerId === event.pointerId) pointerY = e.clientY;
  }
  function finish(cancelled = false) {
    if (ended) return;
    ended = true;
    cancelAnimationFrame(frame);
    capture.removeEventListener("pointermove", move);
    capture.removeEventListener("pointerup", release);
    capture.removeEventListener("pointercancel", cancel);
    capture.removeEventListener("lostpointercapture", cancel);
    document.removeEventListener("keydown", keydown, true);
    window.removeEventListener("blur", cancel);
    if (capture.hasPointerCapture(event.pointerId)) capture.releasePointerCapture(event.pointerId);
    animations.forEach((animation) => animation.cancel());
    if (cancelled && row.isConnected) for (const item of rows) list.insertBefore(item, list.querySelector(".edit-actions"));
    const cleanup = () => { preview?.remove(); row.classList.remove("algorithm-drag-placeholder"); };
    if (preview && row.isConnected && !reducedMotion) {
      const destination = row.getBoundingClientRect();
      preview.animate([
        { top: preview.style.top, transform: "scale(1.015)" },
        { top: `${destination.top}px`, transform: "scale(1)", boxShadow: "0 0 0 transparent" },
      ], { duration: 160, easing: "ease-out", fill: "forwards" }).finished.then(cleanup, cleanup);
    } else cleanup();
  }
  function release(e) { if (e.pointerId === event.pointerId) finish(); }
  function cancel() { finish(true); }
  function keydown(e) {
    if (e.key === "Escape") { e.preventDefault(); e.stopImmediatePropagation(); cancel(); }
  }
  capture.addEventListener("pointermove", move);
  capture.addEventListener("pointerup", release);
  capture.addEventListener("pointercancel", cancel);
  capture.addEventListener("lostpointercapture", cancel);
  document.addEventListener("keydown", keydown, true);
  window.addEventListener("blur", cancel);
  frame = requestAnimationFrame(update);
}

elements.caseGrid.addEventListener("pointerdown", startAlgorithmDrag);
elements.caseDetail.addEventListener("pointerdown", startAlgorithmDrag);
elements.caseGrid.addEventListener("click", handleCaseAction);
elements.caseDetail.addEventListener("click", handleCaseAction);
document.querySelector(".app-title-link").addEventListener("click", (event) => {
  event.preventDefault();
  const toolWindow = window.open(event.currentTarget.href, "_blank");
  if (toolWindow) imageEngineWindows.add(toolWindow);
  else location.href = event.currentTarget.href;
});
window.addEventListener("focus", () => {
  if (!state.editingCaseId) loadImageOverrides();
});
window.addEventListener("storage", event => {
  const key = state.key === "FTO:tcp" ? "FTO:1l3t" : state.key;
  if (!key || event.key !== `algNote.personal.${key}`) return;
  loadPersonalState();
  if (!state.editingCaseId) render();
});
window.addEventListener("message", (event) => {
  if (!imageEngineWindows.has(event.source) || event.origin !== location.origin ||
      event.data?.type !== "alg-note-image-changed") return;
  const { dataset, caseId, svg, imageState } = event.data;
  const action = svg ? window.AlgNoteImageStore.save(dataset, caseId, svg, imageState)
    : window.AlgNoteImageStore.remove(dataset, caseId);
  action.then(() => {
    loadImageOverrides();
  }).catch((error) => console.error("이미지 반영 실패", error));
});
elements.caseGrid.addEventListener("contextmenu", (event) => {
  const card = event.target.closest(".case-card");
  if (!card) return;
  event.preventDefault();
  openCaseDetail(card.dataset.caseId);
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !weightTip.hidden) {
    hideWeightTip();
    return;
  }
  if (document.querySelector(".case-player-dialog[open]")) return;
  if (event.key === "Escape" && !elements.homeSettingsPopover.hidden) {
    event.preventDefault();
    closeHomeSettings();
    return;
  }
  if (elements.drillAufDialog.open || elements.probabilityDialog.open || elements.focusDialog.open || elements.focusComplete.open) return;
  if (event.target instanceof Element && event.target.closest("input, select, textarea, [contenteditable='true']")) return;

  if (state.quiz.active && !state.selectedCaseId) {
    if (event.key === "Escape" || event.key === "Backspace") {
      event.preventDefault();
      closeQuiz();
      return;
    }
    if (state.quiz.screen === "question" && event.key === "ArrowLeft" && state.quiz.index > 0) {
      event.preventDefault();
      state.quiz.index -= 1;
      saveQuizState();
      renderQuiz();
      return;
    }
    if (state.quiz.screen === "question" && event.key === "ArrowRight" && state.quiz.index < state.quiz.questions.length - 1) {
      event.preventDefault();
      state.quiz.index += 1;
      saveQuizState();
      renderQuiz();
      return;
    }
  }

  if (state.drill.active) {
    if (event.code === "Space") {
      event.preventDefault();
      toggleDrillTimer();
      return;
    }
    if (event.key === "Escape" && state.drill.timerStatus === "running") {
      event.preventDefault();
      resetDrillTimer();
      renderDrill();
      return;
    }
    if (event.key === "Backspace") {
      event.preventDefault();
      closeDrill();
      return;
    }
    if (event.key === "Tab") {
      event.preventDefault();
      setDrillMode(state.drill.mode === "recap" ? "train" : "recap");
      return;
    }
    if (!event.repeat && event.key.toLowerCase() === "d") {
      event.preventDefault();
      clearDrillResults();
      return;
    }
    if (!event.repeat && event.key.toLowerCase() === "r") {
      event.preventDefault();
      undoDrillResult();
      return;
    }
    if (!event.repeat && event.key.toLowerCase() === "a") {
      event.preventDefault();
      toggleDrillAnswer();
      return;
    }
  }

  if (!state.selectedCaseId) return;

  if (event.key === "Escape") {
    event.preventDefault();
    closeCaseDetail();
    return;
  }

  if (event.key === "ArrowLeft") {
    event.preventDefault();
    moveSelectedCase(-1);
    return;
  }

  if (event.key === "ArrowRight") {
    event.preventDefault();
    moveSelectedCase(1);
  }
});
applyAccentTheme();
applyDesignTheme();
applyLanguage();
new ResizeObserver(syncAppHeaderHeight).observe(document.querySelector(".app-header"));
const datasetKeys = renderDatasetOptions();
updateViewModeButtons();
if (datasetKeys.length) {
  const lastKey = loadJson("lastBundledDataset", datasetKeys[0]);
  elements.datasetSelect.value = datasetKeys.includes(lastKey) ? lastKey : datasetKeys[0];
  updateDatasetChoiceButtons();
  showHomeView();
  elements.datasetSelect.addEventListener("change", (event) => {
    saveJson("lastBundledDataset", event.target.value);
  });
} else {
  elements.emptyState.hidden = true;
  showHomeView();
}
async function openLinkedCase() {
  const params = new URLSearchParams(location.hash.slice(1));
  const dataset = params.get("dataset"), caseId = params.get("case");
  let drillIds;
  try { drillIds = JSON.parse(params.get("drill")); } catch {}
  if (!window.AlgNoteBundledData[dataset] || (!caseId && !Array.isArray(drillIds))) return;
  loadBundledDataset(dataset);
  if (caseId && !state.dataset.cases.some(item => item.id === caseId)) return;
  state.query = "";
  elements.searchInput.value = "";
  state.groupFilters.clear();
  state.recognitionFilters.clear();
  state.bookmarkFilters.clear();
  state.drillFilters.clear();
  state.selectedOnly = false;
  if (Array.isArray(drillIds)) {
    const hash = location.hash;
    await loadImageOverrides();
    if (hash !== location.hash) return;
    const ids = new Set(drillIds);
    state.selectedCards = new Set(state.dataset.cases.filter(item => ids.has(item.id)).map(item => item.id));
    if (!state.selectedCards.size) return;
    state.selectedOnly = true;
    state.drill.filters = normalizeDrillFilters();
    startDrill({ restart: true });
    saveCurrentViewState();
  } else openCaseDetail(caseId);
}
window.addEventListener("hashchange", openLinkedCase);
openLinkedCase();
window.addEventListener("beforeunload", saveCurrentViewState);
window.addEventListener("resize", () => {
  if (!state.drill.active) return;
  updateDrillHistoryLayout();
  const panel = elements.drillLivePanel;
  if (panel.parentElement === elements.drillOverlay && !isDrillCompactLayout()) {
    positionDrillLivePanel(panel.offsetLeft, panel.offsetTop);
  }
});
window.addEventListener("scroll", () => {
  if (!state.key || state.pendingScrollY !== null) return;
  window.clearTimeout(state.scrollSaveTimer);
  state.scrollSaveTimer = window.setTimeout(saveCurrentViewState, 150);
}, { passive: true });
})();
