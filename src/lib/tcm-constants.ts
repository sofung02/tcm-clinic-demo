export const PREP_METHODS = [
  { value: "normal", label: "常規", short: "" },
  { value: "xian_jian", label: "先煎", short: "先煎" },
  { value: "hou_xia", label: "後下", short: "後下" },
  { value: "bao_jian", label: "包煎", short: "包煎" },
  { value: "ling_dun", label: "另燉", short: "另燉" },
  { value: "yang_hua", label: "烊化", short: "烊化" },
  { value: "chong_fu", label: "沖服", short: "沖服" },
  { value: "pao_fu", label: "泡服", short: "泡服" },
  { value: "dao_sui", label: "搗碎", short: "搗碎" },
  { value: "xian_jian_qu_zha", label: "先煎去渣", short: "先煎去渣" },
] as const;

export type PrepMethodValue = (typeof PREP_METHODS)[number]["value"];

export const PREP_METHOD_LABEL: Record<string, string> = Object.fromEntries(
  PREP_METHODS.map((m) => [m.value, m.label])
);

export const TONGUE_BODY_TAGS = [
  "淡紅",
  "淡白",
  "紅",
  "絳紅",
  "暗紫",
  "有瘀點",
  "胖大",
  "瘦薄",
  "邊有齒痕",
  "裂紋",
  "舌尖紅",
  "舌邊紅",
] as const;

export const TONGUE_COATING_TAGS = [
  "苔薄白",
  "苔白膩",
  "苔白厚",
  "苔薄黃",
  "苔黃膩",
  "苔黃燥",
  "少苔",
  "無苔",
  "剝苔",
  "苔潤",
  "苔乾",
] as const;

export const PULSE_TAGS = [
  "浮",
  "沉",
  "遲",
  "數",
  "弦",
  "滑",
  "細",
  "弱",
  "虛",
  "實",
  "澀",
  "濡",
  "緊",
  "洪",
  "結代",
  "尺弱",
  "關弦",
] as const;

export const SYNDROME_SUGGESTIONS = [
  "風寒束表證",
  "風熱犯表證",
  "肺氣虛證",
  "痰濕阻肺證",
  "痰熱壅肺證",
  "脾氣虛證",
  "脾虛濕盛證",
  "濕熱中阻證",
  "肝鬱氣滯證",
  "肝鬱脾虛證",
  "肝陽上亢證",
  "肝腎陰虛證",
  "心脾兩虛證",
  "心陰不足證",
  "腎陰虛證",
  "腎陽虛證",
  "氣血兩虛證",
  "氣滯血瘀證",
  "寒濕痹阻證",
  "濕熱下注證",
] as const;

export const TREATMENT_PRINCIPLE_SUGGESTIONS = [
  "辛溫解表，宣肺散寒",
  "辛涼解表，清熱利咽",
  "健脾益氣，滲濕和中",
  "疏肝解鬱，健脾養血",
  "清熱化痰，止咳平喘",
  "滋補肝腎，養陰清熱",
  "溫補腎陽，化氣行水",
  "益氣養血，寧心安神",
  "活血化瘀，行氣止痛",
  "清熱利濕，通絡止痛",
] as const;

export const DECOCTION_TEMPLATES = [
  "清水四碗浸半小時，大火煲滾轉文火煎至一碗，溫服；翻煎用清水三碗煎至八分碗。",
  "清水五碗浸半小時，先煎藥材煎三十分鐘後加入其餘藥材，文火煎至一碗；後下藥材於最後五分鐘放入。",
  "清水四碗煎至一碗，飯後溫服；每日一劑，分早晚兩次溫服。",
  "清水四碗煎至八分碗，睡前一小時溫服。",
] as const;

export const ADMINISTRATION_TEMPLATES = [
  "每日一劑，分早晚二次飯後溫服",
  "每日一劑，分早晚二次飯前溫服",
  "每日一劑，晚飯後及睡前各溫服一次",
  "兩日一劑，每日溫服一次",
] as const;

export const PAYMENT_METHODS = [
  { value: "cash", label: "現金" },
  { value: "fps", label: "轉數快 (FPS)" },
  { value: "payme", label: "PayMe" },
  { value: "octopus", label: "八達通" },
  { value: "card", label: "信用卡" },
  { value: "other", label: "其他" },
] as const;

export type PaymentMethodValue = (typeof PAYMENT_METHODS)[number]["value"];

export const PAYMENT_METHOD_LABEL: Record<string, string> = Object.fromEntries(
  PAYMENT_METHODS.map((m) => [m.value, m.label])
);

export const PREGNANCY_STATUS_LABEL: Record<string, string> = {
  none: "無",
  pregnant: "懷孕中",
  breastfeeding: "哺乳期",
};

export const HERB_CATEGORIES = [
  "解表藥",
  "清熱藥",
  "瀉下藥",
  "祛風濕藥",
  "化濕藥",
  "利水滲濕藥",
  "溫裡藥",
  "理氣藥",
  "消食藥",
  "止血藥",
  "活血化瘀藥",
  "化痰止咳平喘藥",
  "安神藥",
  "平肝息風藥",
  "開竅藥",
  "補虛藥",
  "收澀藥",
  "其他",
] as const;
