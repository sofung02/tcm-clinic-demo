import type { PrepMethodValue } from "@/lib/tcm-constants";

export interface SeedHerb {
  name: string;
  aliases: string[];
  pinyinFull: string;
  pinyinInitials: string;
  jyutpingInitials: string;
  category: string;
  properties: string;
  drawerCode: string;
  defaultDoseFen: number; // 10 = 1錢
  maxDoseFen: number;
  defaultPrep?: PrepMethodValue;
  unitPricePerQianCents?: number;
  isPrecious?: boolean;
  preciousSurchargeCents?: number;
  preciousSurchargeMode?: "per_qian" | "per_dose";
  isSchedule1?: boolean;
  pregnancyRisk?: "none" | "caution" | "contraindicated";
  incompatibilityGroup?: string;
}

export interface SeedIncompatibility {
  herbAKey: string;
  herbBKey: string;
  type: "eighteen_incompatibles" | "nineteen_antagonisms";
  description: string;
}

export interface SeedFormula {
  name: string;
  kind: "classic" | "personal";
  category: string;
  indications: string;
  defaultDecoctionNote?: string;
  items: Array<{
    herbName: string;
    doseFen: number;
    prepMethod?: PrepMethodValue;
  }>;
}

/**
 * Helper tuple format to keep ~180 HK raw herbs readable & verifiable:
 * [name, aliases, pinyinFull, pinyinInitials, jyutpingInitials, category, properties, defaultDoseFen, maxDoseFen, opts?]
 */
type HerbTuple = [
  string,
  string[],
  string,
  string,
  string,
  string,
  string,
  number,
  number,
  Partial<
    Pick<
      SeedHerb,
      | "defaultPrep"
      | "unitPricePerQianCents"
      | "isPrecious"
      | "preciousSurchargeCents"
      | "preciousSurchargeMode"
      | "isSchedule1"
      | "pregnancyRisk"
      | "incompatibilityGroup"
    >
  >?,
];

const RAW_HERB_TUPLES: HerbTuple[] = [
  // === 解表藥 (A區) ===
  ["麻黃", ["淨麻黃", "生麻黃"], "mahuang", "mh", "mw", "解表藥", "辛微苦溫；歸肺膀胱經", 20, 30, { pregnancyRisk: "caution" }],
  ["桂枝", ["川桂枝", "嫩桂枝"], "guizhi", "gz", "gj", "解表藥", "辛甘溫；歸心肺膀胱經", 30, 50, { pregnancyRisk: "caution" }],
  ["紫蘇葉", ["蘇葉", "紫蘇"], "zisuye", "zsy", "jsy", "解表藥", "辛溫；歸肺脾經", 30, 50, { defaultPrep: "hou_xia" }],
  ["生薑", ["鮮薑"], "shengjiang", "sj", "sg", "解表藥", "辛微溫；歸肺脾胃經", 30, 50],
  ["荊芥", ["荊芥穗", "炒荊芥"], "jingjie", "jj", "gg", "解表藥", "辛微溫；歸肺肝經", 30, 50],
  ["防風", ["關防風"], "fangfeng", "ff", "ff", "解表藥", "辛甘微溫；歸膀胱肝脾經", 30, 50],
  ["羌活", ["川羌活"], "qianghuo", "qh", "kw", "解表藥", "辛苦溫；歸膀胱腎經", 30, 40],
  ["白芷", ["香白芷"], "baizhi", "bz", "bj", "解表藥", "辛溫；歸肺胃大腸經", 30, 50],
  ["細辛", ["北細辛", "遼細辛"], "xixin", "xx", "ss", "解表藥", "辛溫有小毒；歸心肺腎經", 10, 10, { isSchedule1: true, pregnancyRisk: "caution", incompatibilityGroup: "細辛" }],
  ["藁本", ["川藁本"], "gaoben", "gb", "gb", "解表藥", "辛溫；歸膀胱經", 30, 40],
  ["蒼耳子", ["炒蒼耳子"], "cangerzi", "cez", "cyj", "解表藥", "辛苦溫有小毒；歸肺經", 30, 30, { isSchedule1: true }],
  ["辛夷花", ["辛夷", "木筆花"], "xinyihua", "xyh", "syf", "解表藥", "辛溫；歸肺胃經", 30, 40, { defaultPrep: "bao_jian" }],
  ["薄荷", ["蘇薄荷"], "bohe", "bh", "bh", "解表藥", "辛涼；歸肺肝經", 20, 30, { defaultPrep: "hou_xia" }],
  ["牛蒡子", ["大力子", "惡實"], "niubangzi", "nbz", "nbj", "解表藥", "辛苦寒；歸肺胃經", 30, 50, { defaultPrep: "dao_sui" }],
  ["蟬蛻", ["蟬衣"], "chantui", "ct", "st", "解表藥", "甘寒；歸肺肝經", 20, 30],
  ["桑葉", ["冬桑葉", "霜桑葉"], "sangye", "sy", "sy", "解表藥", "甘苦寒；歸肺肝經", 30, 50],
  ["菊花", ["杭菊花", "貢菊", "白菊花"], "juhua", "jh", "gf", "解表藥", "甘苦微寒；歸肺肝經", 30, 50],
  ["柴胡", ["北柴胡", "竹葉柴胡"], "chaihu", "ch", "cw", "解表藥", "辛苦微寒；歸肝膽經", 30, 50],
  ["葛根", ["粉葛", "柴葛"], "gegen", "gg", "gg", "解表藥", "甘辛涼；歸脾胃經", 40, 80],
  ["升麻", ["北升麻"], "shengma", "sm", "sm", "解表藥", "辛微甘微寒；歸肺脾胃大腸經", 20, 30],
  ["淡豆豉", ["香豆豉", "豆豉"], "dandouchi", "ddc", "dds", "解表藥", "苦辛涼；歸肺胃經", 30, 50],
  ["蔓荊子", ["京蔓荊"], "manjingzi", "mjz", "mgj", "解表藥", "辛苦微寒；歸膀胱肝胃經", 30, 40],

  // === 清熱藥 (B區) ===
  ["生石膏", ["石膏"], "shengshigao", "ssg", "ssg", "清熱藥", "甘辛大寒；歸肺胃經", 80, 150, { defaultPrep: "xian_jian" }],
  ["知母", ["肥知母", "鹽知母"], "zhimu", "zm", "jm", "清熱藥", "苦甘寒；歸肺胃腎經", 30, 50],
  ["蘆根", ["鮮蘆根", "乾蘆根"], "lugen", "lg", "lg", "清熱藥", "甘寒；歸肺胃經", 50, 100],
  ["天花粉", ["花粉", "瓜蔞根"], "tianhuafen", "thf", "tff", "清熱藥", "甘微苦微寒；歸肺胃經", 40, 60, { pregnancyRisk: "caution", incompatibilityGroup: "天花粉" }],
  ["淡竹葉", ["竹葉"], "danzhuye", "dzy", "djy", "清熱藥", "甘淡寒；歸心胃小腸經", 30, 50],
  ["梔子", ["山梔子", "焦梔子"], "zhizi", "zz", "jj", "清熱藥", "苦寒；歸心肺三焦經", 30, 40],
  ["夏枯草", ["夏枯球"], "xiakucao", "xkc", "hfc", "清熱藥", "辛苦寒；歸肝膽經", 40, 80],
  ["決明子", ["草決明", "炒決明子"], "juemingzi", "jmz", "kmj", "清熱藥", "甘苦鹹微寒；歸肝大腸經", 40, 60],
  ["黃芩", ["枯芩", "條芩", "酒黃芩"], "huangqin", "hq", "wk", "清熱藥", "苦寒；歸肺膽脾大腸小腸經", 30, 50],
  ["黃連", ["川連", "味連", "雅連"], "huanglian", "hl", "wl", "清熱藥", "苦寒；歸心脾胃肝膽大腸經", 15, 30],
  ["黃柏", ["川黃柏", "關黃柏", "鹽黃柏"], "huangbo", "hb", "wb", "清熱藥", "苦寒；歸腎膀胱經", 30, 40],
  ["龍膽草", ["龍膽", "草龍膽"], "longdancao", "ldc", "ldc", "清熱藥", "苦寒；歸肝膽經", 20, 30],
  ["苦參", ["苦參片"], "kushen", "ks", "fs", "清熱藥", "苦寒；歸心肝胃大腸膀胱經", 30, 40, { incompatibilityGroup: "苦參" }],
  ["白鮮皮", ["北鮮皮"], "baixianpi", "bxp", "bsp", "清熱藥", "苦寒；歸脾胃膀胱經", 30, 50],
  ["金銀花", ["銀花", "雙花", "忍冬花"], "jinyinhua", "jyh", "gnf", "清熱藥", "甘寒；歸肺心胃經", 40, 60],
  ["連翹", ["青翹", "老翹"], "lianqiao", "lq", "lk", "清熱藥", "苦微寒；歸肺心小腸經", 40, 60],
  ["蒲公英", ["公英", "黃花地丁"], "pugongying", "pgy", "pgy", "清熱藥", "苦甘寒；歸肝胃經", 50, 100],
  ["紫花地丁", ["地丁"], "zihuadiding", "zhdd", "jfdd", "清熱藥", "苦辛寒；歸心肝經", 40, 80],
  ["板藍根", ["北板藍根"], "banlangen", "blg", "blg", "清熱藥", "苦寒；歸心胃經", 40, 80],
  ["大青葉", ["藍葉"], "daqingye", "dqy", "dcy", "清熱藥", "苦寒；歸心胃經", 40, 60],
  ["魚腥草", ["蕺菜"], "yuxingcao", "yxc", "ysc", "清熱藥", "辛微寒；歸肺經", 50, 100, { defaultPrep: "hou_xia" }],
  ["白花蛇舌草", ["蛇舌草"], "baihuasheshecao", "bhssc", "bfssc", "清熱藥", "微苦甘寒；歸胃大腸小腸經", 50, 100],
  ["半枝蓮", ["並頭草"], "banzhilian", "bzl", "bjl", "清熱藥", "辛微苦寒；歸肺肝腎經", 40, 80],
  ["射干", ["川射干"], "shegan", "sg", "sg", "清熱藥", "苦寒；歸肺經", 20, 30, { pregnancyRisk: "caution" }],
  ["山豆根", ["廣豆根"], "shandougen", "sdg", "sdg", "清熱藥", "苦寒有毒；歸肺胃經", 15, 20, { isSchedule1: true }],
  ["敗醬草", ["墓頭回"], "baijiangcao", "bjc", "bjc", "清熱藥", "辛苦微寒；歸胃大腸肝經", 40, 80],
  ["土茯苓", ["冷飯團"], "tufuling", "tfl", "tfl", "清熱藥", "甘淡平；歸肝胃經", 50, 100],
  ["生地黃", ["生地", "鮮生地"], "shengdihuang", "sdh", "sdw", "清熱藥", "甘苦寒；歸心肝腎經", 40, 80],
  ["玄參", ["元參", "黑參"], "xuanshen", "xs", "ys", "清熱藥", "甘苦鹹微寒；歸肺胃腎經", 40, 60, { incompatibilityGroup: "玄參" }],
  ["牡丹皮", ["丹皮", "粉丹皮"], "mudanpi", "mdp", "mdp", "清熱藥", "苦辛微寒；歸心肝腎經", 30, 50, { pregnancyRisk: "caution" }],
  ["赤芍", ["京赤芍", "川赤芍"], "chishao", "cs", "cs", "清熱藥", "苦微寒；歸肝經", 30, 50, { incompatibilityGroup: "芍藥" }],
  ["紫草", ["軟紫草", "新疆紫草"], "zicao", "zc", "jc", "清熱藥", "甘鹹寒；歸心肝經", 30, 40],
  ["青蒿", ["香青蒿"], "qinghao", "qh", "ch", "清熱藥", "苦辛寒；歸肝膽經", 30, 50, { defaultPrep: "hou_xia" }],
  ["地骨皮", ["枸杞根皮"], "digupi", "dgp", "dgp", "清熱藥", "甘寒；歸肺肝腎經", 30, 50],
  ["銀柴胡", ["寧銀柴胡"], "yinchaihu", "ych", "ncw", "清熱藥", "甘微寒；歸肝胃經", 30, 40],

  // === 瀉下藥 ===
  ["大黃", ["生大黃", "酒大黃", "錦紋大黃"], "dahuang", "dh", "dw", "瀉下藥", "苦寒；歸脾胃大腸肝心包經", 20, 40, { defaultPrep: "hou_xia", pregnancyRisk: "contraindicated" }],
  ["芒硝", ["玄明粉", "朴硝"], "mangxiao", "mx", "ms", "瀉下藥", "鹹苦寒；歸胃大腸經", 20, 30, { defaultPrep: "chong_fu", pregnancyRisk: "contraindicated", incompatibilityGroup: "芒硝" }],
  ["火麻仁", ["麻子仁", "大麻仁"], "huomaren", "hmr", "fmy", "瀉下藥", "甘平；歸脾胃大腸經", 40, 60, { defaultPrep: "dao_sui" }],
  ["郁李仁", ["李仁"], "yuliren", "ylr", "wly", "瀉下藥", "辛苦甘平；歸脾大腸小腸經", 30, 40, { pregnancyRisk: "caution" }],
  ["甘遂", ["醋甘遂"], "gansui", "gs", "gs", "瀉下藥", "苦寒有毒；歸肺腎大腸經", 3, 5, { isSchedule1: true, pregnancyRisk: "contraindicated", incompatibilityGroup: "甘遂" }],
  ["京大戟", ["大戟"], "jingdaji", "jdj", "gdg", "瀉下藥", "苦寒有毒；歸肺脾腎經", 5, 10, { isSchedule1: true, pregnancyRisk: "contraindicated", incompatibilityGroup: "大戟" }],
  ["芫花", ["醋芫花"], "yuanhua", "yh", "yf", "瀉下藥", "苦辛溫有毒；歸肺脾腎經", 5, 10, { isSchedule1: true, pregnancyRisk: "contraindicated", incompatibilityGroup: "芫花" }],

  // === 祛風濕藥 ===
  ["獨活", ["川獨活", "香獨活"], "duhuo", "dh", "dw", "祛風濕藥", "辛苦微溫；歸腎膀胱經", 30, 50],
  ["威靈仙", ["靈仙"], "weilingxian", "wlx", "wls", "祛風濕藥", "辛鹹溫；歸膀胱經", 30, 50],
  ["秦艽", ["大秦艽"], "qinjiao", "qj", "kg", "祛風濕藥", "辛微苦平；歸胃肝膽經", 30, 50],
  ["木瓜", ["宣木瓜", "皺皮木瓜"], "mugua", "mg", "mg", "祛風濕藥", "酸溫；歸肝脾經", 30, 50],
  ["桑枝", ["嫩桑枝"], "sangzhi", "sz", "sj", "祛風濕藥", "微苦平；歸肝經", 40, 80],
  ["桑寄生", ["寄生", "廣寄生"], "sangjisheng", "sjs", "sgs", "祛風濕藥", "苦甘平；歸肝腎經", 40, 80],
  ["五加皮", ["南五加皮"], "wujiapi", "wjp", "ngp", "祛風濕藥", "辛苦溫；歸肝腎經", 30, 50],
  ["豨薟草", ["肥豬菜"], "xixiancao", "xxc", "hsc", "祛風濕藥", "辛苦寒；歸肝腎經", 30, 50],
  ["海風藤", ["老藤"], "haifengteng", "hft", "hft", "祛風濕藥", "辛苦微溫；歸肝經", 30, 50],
  ["絡石藤", ["石龍藤"], "luoshiteng", "lst", "lst", "祛風濕藥", "苦微寒；歸心肝腎經", 30, 50],
  ["防己", ["粉防己", "漢防己"], "fangji", "fj", "fg", "祛風濕藥", "苦辛寒；歸膀胱肺經", 30, 40],

  // === 化濕藥 & 利水滲濕藥 (C區) ===
  ["藿香", ["廣藿香"], "huoxiang", "hx", "fh", "化濕藥", "辛微溫；歸脾胃肺經", 30, 40, { defaultPrep: "hou_xia" }],
  ["佩蘭", ["省頭草"], "peilan", "pl", "pl", "化濕藥", "辛平；歸脾胃肺經", 30, 40, { defaultPrep: "hou_xia" }],
  ["蒼朮", ["茅蒼朮", "麩炒蒼朮"], "cangzhu", "cz", "cs", "化濕藥", "辛苦溫；歸脾胃肝經", 30, 40],
  ["厚朴", ["川厚朴", "薑厚朴"], "houpo", "hp", "hp", "化濕藥", "苦辛溫；歸脾胃肺大腸經", 30, 40],
  ["砂仁", ["春砂仁", "陽春砂"], "sharen", "sr", "sy", "化濕藥", "辛溫；歸脾胃腎經", 15, 20, { defaultPrep: "hou_xia", unitPricePerQianCents: 1200 }],
  ["白豆蔻", ["豆蔻", "白蔻仁"], "baidoukou", "bdk", "bdk", "化濕藥", "辛溫；歸肺脾胃經", 15, 20, { defaultPrep: "hou_xia" }],
  ["草果", ["草果仁"], "caoguo", "cg", "cg", "化濕藥", "辛溫；歸脾胃經", 15, 25],
  ["茯苓", ["雲苓", "白茯苓", "茯苓塊"], "fuling", "fl", "fl", "利水滲濕藥", "甘淡平；歸心肺脾腎經", 40, 80],
  ["茯神", ["朱茯神"], "fushen", "fs", "fs", "利水滲濕藥", "甘淡平；歸心脾經", 40, 60],
  ["薏苡仁", ["生薏米", "炒薏米", "薏米"], "yiyiren", "yyr", "yyy", "利水滲濕藥", "甘淡涼；歸脾胃肺經", 50, 100, { pregnancyRisk: "caution" }],
  ["澤瀉", ["建澤瀉"], "zexie", "zx", "js", "利水滲濕藥", "甘淡寒；歸腎膀胱經", 30, 50],
  ["豬苓", ["野豬糞"], "zhuling", "zl", "jl", "利水滲濕藥", "甘淡平；歸腎膀胱經", 30, 50],
  ["車前子", ["鹽車前子"], "cheqianzi", "cqz", "ccj", "利水滲濕藥", "甘寒；歸肝腎肺小腸經", 30, 50, { defaultPrep: "bao_jian" }],
  ["滑石", ["飛滑石", "六一散料"], "huashi", "hs", "ws", "利水滲濕藥", "甘淡寒；歸膀胱肺胃經", 40, 60, { defaultPrep: "bao_jian", pregnancyRisk: "caution" }],
  ["通草", ["木通草"], "tongcao", "tc", "tc", "利水滲濕藥", "甘淡微寒；歸肺胃經", 15, 25],
  ["茵陳", ["綿茵陳", "茵陳蒿"], "yinchen", "yc", "yc", "利水滲濕藥", "苦辛微寒；歸脾胃肝膽經", 40, 80],
  ["金錢草", ["廣金錢草"], "jinqiancao", "jqc", "gcc", "利水滲濕藥", "甘鹹微寒；歸肝膽腎膀胱經", 50, 100],
  ["萆薢", ["粉萆薢", "綿萆薢"], "bixie", "bx", "bg", "利水滲濕藥", "苦平；歸腎胃經", 40, 60],

  // === 溫裡藥 ===
  ["製附子", ["熟附子", "黑順片", "炮附片", "附子"], "zhifuzi", "zfz", "jfj", "溫裡藥", "辛甘大熱有毒；歸心腎脾經", 20, 40, { defaultPrep: "xian_jian", isSchedule1: true, pregnancyRisk: "contraindicated", incompatibilityGroup: "烏頭" }],
  ["製川烏", ["川烏"], "zhichuanwu", "zcw", "jcw", "溫裡藥", "辛苦熱有大毒；歸心肝腎脾經", 10, 15, { defaultPrep: "xian_jian", isSchedule1: true, pregnancyRisk: "contraindicated", incompatibilityGroup: "烏頭" }],
  ["乾薑", ["均薑", "淡乾薑"], "ganjiang", "gj", "gg", "溫裡藥", "辛熱；歸脾胃腎心肺經", 20, 40, { pregnancyRisk: "caution" }],
  ["炮薑", ["黑薑"], "paojiang", "pj", "pg", "溫裡藥", "苦澀溫；歸脾肝經", 20, 30],
  ["肉桂", ["玉桂", "安南桂", "企邊桂"], "rougui", "rg", "yg", "溫裡藥", "辛甘大熱；歸腎脾心肝經", 10, 20, { defaultPrep: "hou_xia", pregnancyRisk: "caution", incompatibilityGroup: "官桂" }],
  ["吳茱萸", ["製吳茱萸", "吳萸"], "wuzhuyu", "wzy", "njy", "溫裡藥", "辛苦熱有小毒；歸肝脾胃腎經", 10, 20],
  ["小茴香", ["茴香", "鹽小茴"], "xiaohuixiang", "xhx", "swh", "溫裡藥", "辛溫；歸肝腎脾胃經", 20, 30],
  ["丁香", ["公丁香"], "dingxiang", "dx", "dh", "溫裡藥", "辛溫；歸脾胃肺腎經", 10, 15, { incompatibilityGroup: "丁香" }],
  ["高良薑", ["良薑"], "gaoliangjiang", "glj", "glg", "溫裡藥", "辛熱；歸脾胃經", 20, 30],

  // === 理氣藥 & 消食藥 ===
  ["陳皮", ["廣陳皮", "新會陳皮", "橘皮"], "chenpi", "cp", "cp", "理氣藥", "辛苦溫；歸脾肺經", 20, 40],
  ["青皮", ["醋青皮"], "qingpi", "qp", "cp", "理氣藥", "苦辛溫；歸肝膽胃經", 20, 30],
  ["枳實", ["麩炒枳實"], "zhishi", "zs", "js", "理氣藥", "苦辛酸微寒；歸脾胃經", 30, 40, { pregnancyRisk: "caution" }],
  ["枳殼", ["麩炒枳殼"], "zhiqiao", "zq", "jh", "理氣藥", "苦辛酸微寒；歸脾胃經", 30, 40, { pregnancyRisk: "caution" }],
  ["木香", ["廣木香", "雲木香"], "muxiang", "mx", "mh", "理氣藥", "辛苦溫；歸脾胃大腸三焦膽經", 20, 30, { defaultPrep: "hou_xia" }],
  ["香附", ["醋香附", "製香附"], "xiangfu", "xf", "hf", "理氣藥", "辛微苦微甘平；歸肝脾三焦經", 30, 40],
  ["烏藥", ["天台烏藥"], "wuyao", "wy", "wy", "理氣藥", "辛溫；歸肺脾腎膀胱經", 30, 40],
  ["佛手", ["廣佛手", "佛手柑"], "foshou", "fs", "fs", "理氣藥", "辛苦酸溫；歸肝脾胃肺經", 30, 40],
  ["川楝子", ["金鈴子", "炒川楝子"], "chuanlianzi", "clz", "clj", "理氣藥", "苦寒有小毒；歸肝小腸膀胱經", 20, 30],
  ["薤白", ["小根蒜"], "xiebai", "xb", "hb", "理氣藥", "辛苦溫；歸心肺胃大腸經", 30, 40],
  ["沉香", ["海南沉香", "沉香粉"], "chenxiang", "cx", "ch", "理氣藥", "辛苦微溫；歸脾胃腎經", 10, 15, { defaultPrep: "hou_xia", isPrecious: true, preciousSurchargeCents: 3000, preciousSurchargeMode: "per_qian", unitPricePerQianCents: 4500 }],
  ["山楂", ["焦山楂", "炒山楂", "仙楂"], "shanzha", "sz", "sj", "消食藥", "酸甘微溫；歸脾胃肝經", 40, 60],
  ["神曲", ["六神曲", "建神曲", "炒神曲"], "shenqu", "sq", "sk", "消食藥", "甘辛溫；歸脾胃經", 30, 50],
  ["麥芽", ["炒麥芽", "生麥芽", "焦麥芽"], "maiya", "my", "mn", "消食藥", "甘平；歸脾胃肝經", 40, 80, { pregnancyRisk: "caution" }],
  ["穀芽", ["炒穀芽", "稻芽"], "guya", "gy", "gn", "消食藥", "甘溫；歸脾胃經", 40, 80],
  ["萊菔子", ["炒萊菔子", "蘿蔔子"], "laifuzi", "lfz", "lfj", "消食藥", "辛甘平；歸肺脾胃經", 30, 40],
  ["雞內金", ["炒雞內金", "雞肫皮"], "jineijin", "jnj", "gng", "消食藥", "甘平；歸脾胃小腸膀胱經", 30, 40],

  // === 止血藥 & 活血化瘀藥 (D區) ===
  ["仙鶴草", ["龍芽草", "脫力草"], "xianhecao", "xhc", "shc", "止血藥", "苦澀平；歸心肝經", 40, 80],
  ["白茅根", ["茅根"], "baimaogen", "bmg", "bmg", "止血藥", "甘寒；歸肺胃膀胱經", 50, 100],
  ["側柏葉", ["柏葉", "炒側柏葉"], "cebaiye", "cby", "jby", "止血藥", "苦澀寒；歸肺肝大腸經", 30, 50],
  ["艾葉", ["蘄艾", "艾葉炭"], "aiye", "ay", "ny", "止血藥", "辛苦溫；歸肝脾腎經", 20, 30],
  ["三七", ["田七", "田七粉", "參三七"], "sanqi", "sq", "sc", "止血藥", "甘微苦溫；歸肝胃經", 15, 30, { defaultPrep: "chong_fu", pregnancyRisk: "caution", isPrecious: true, preciousSurchargeCents: 1500, preciousSurchargeMode: "per_qian", unitPricePerQianCents: 2500 }],
  ["茜草", ["茜草根"], "qiancao", "qc", "sc", "止血藥", "苦寒；歸肝經", 30, 40],
  ["蒲黃", ["生蒲黃", "炒蒲黃"], "puhuang", "ph", "pw", "止血藥", "甘平；歸肝心包經", 20, 30, { defaultPrep: "bao_jian", pregnancyRisk: "caution" }],
  ["川芎", ["撫芎", "茶芎"], "chuanxiong", "cx", "ck", "活血化瘀藥", "辛溫；歸肝膽心包經", 30, 50, { pregnancyRisk: "caution" }],
  ["延胡索", ["玄胡", "元胡", "醋延胡"], "yanhusuo", "yhs", "yws", "活血化瘀藥", "辛苦溫；歸肝脾經", 30, 40, { pregnancyRisk: "caution" }],
  ["鬱金", ["廣鬱金", "川鬱金"], "yujin", "yj", "wg", "活血化瘀藥", "辛苦寒；歸肝心肺經", 30, 40, { pregnancyRisk: "caution", incompatibilityGroup: "鬱金" }],
  ["薑黃", ["片薑黃"], "jianghuang", "jh", "gw", "活血化瘀藥", "辛苦溫；歸脾肝經", 30, 40, { pregnancyRisk: "caution" }],
  ["丹參", ["紫丹參"], "danshen", "ds", "ds", "活血化瘀藥", "苦微寒；歸心肝經", 40, 80, { incompatibilityGroup: "丹參" }],
  ["紅花", ["草紅花", "川紅花"], "honghua", "hh", "hf", "活血化瘀藥", "辛溫；歸心肝經", 15, 30, { pregnancyRisk: "contraindicated" }],
  ["桃仁", ["去皮桃仁", "搗桃仁"], "taoren", "tr", "ty", "活血化瘀藥", "苦甘平；歸心肝大腸經", 30, 40, { defaultPrep: "dao_sui", pregnancyRisk: "contraindicated" }],
  ["益母草", ["茺蔚"], "yimucao", "ymc", "ymc", "活血化瘀藥", "苦辛微寒；歸肝心包膀胱經", 40, 80, { pregnancyRisk: "contraindicated" }],
  ["澤蘭", ["地瓜兒苗"], "zelan", "zl", "jl", "活血化瘀藥", "苦辛微溫；歸肝脾經", 30, 50, { pregnancyRisk: "caution" }],
  ["懷牛膝", ["牛膝", "懷牛七"], "huainiuxi", "hnx", "wns", "活血化瘀藥", "苦甘酸平；歸肝腎經", 30, 50, { pregnancyRisk: "contraindicated" }],
  ["川牛膝", ["甜牛膝"], "chuanniuxi", "cnx", "cns", "活血化瘀藥", "甘微苦平；歸肝腎經", 30, 50, { pregnancyRisk: "contraindicated" }],
  ["雞血藤", ["血風藤"], "jixueteng", "jxt", "ght", "活血化瘀藥", "苦甘溫；歸肝腎經", 40, 80],
  ["五靈脂", ["醋五靈脂"], "wulingzhi", "wlz", "nlj", "活血化瘀藥", "苦鹹甘溫；歸肝經", 20, 30, { defaultPrep: "bao_jian", pregnancyRisk: "caution", incompatibilityGroup: "五靈脂" }],
  ["三棱", ["醋三棱"], "sanleng", "sl", "sl", "活血化瘀藥", "辛苦平；歸肝脾經", 20, 30, { pregnancyRisk: "contraindicated" }],
  ["莪朮", ["醋莪朮", "蓬莪朮"], "ezhu", "ez", "ns", "活血化瘀藥", "辛苦溫；歸肝脾經", 20, 30, { pregnancyRisk: "contraindicated" }],
  ["乳香", ["醋乳香", "製乳香"], "ruxiang", "rx", "yh", "活血化瘀藥", "辛苦溫；歸心肝脾經", 15, 25, { pregnancyRisk: "caution" }],
  ["沒藥", ["醋沒藥", "製沒藥"], "moyao", "my", "my", "活血化瘀藥", "辛苦平；歸心肝脾經", 15, 25, { pregnancyRisk: "caution" }],

  // === 化痰止咳平喘藥 ===
  ["法半夏", ["法夏", "製半夏"], "fabanxia", "fbx", "fbh", "化痰止咳平喘藥", "辛溫；歸脾胃肺經", 30, 40, { pregnancyRisk: "caution", incompatibilityGroup: "半夏" }],
  ["薑半夏", ["薑夏"], "jiangbanxia", "jbx", "gbh", "化痰止咳平喘藥", "辛溫；歸脾胃肺經", 30, 40, { pregnancyRisk: "caution", incompatibilityGroup: "半夏" }],
  ["生半夏", ["水半夏"], "shengbanxia", "sbx", "sbh", "化痰止咳平喘藥", "辛溫有毒；歸脾胃肺經", 15, 25, { isSchedule1: true, pregnancyRisk: "contraindicated", incompatibilityGroup: "半夏" }],
  ["製南星", ["膽南星", "製天南星"], "zhinanxing", "znx", "jns", "化痰止咳平喘藥", "苦微辛溫；歸肺肝脾經", 15, 25, { pregnancyRisk: "contraindicated" }],
  ["桔梗", ["苦桔梗", "玉桔梗"], "jiegeng", "jg", "gg", "化痰止咳平喘藥", "苦辛平；歸肺經", 30, 40],
  ["川貝母", ["川貝", "松貝", "青貝"], "chuanbeimu", "cbm", "cbm", "化痰止咳平喘藥", "苦甘微寒；歸肺心經", 20, 30, { isPrecious: true, preciousSurchargeCents: 2500, preciousSurchargeMode: "per_qian", unitPricePerQianCents: 4000, incompatibilityGroup: "貝母" }],
  ["浙貝母", ["浙貝", "象貝"], "zhebeimu", "zbm", "jbm", "化痰止咳平喘藥", "苦寒；歸肺心經", 30, 40, { incompatibilityGroup: "貝母" }],
  ["瓜蔞皮", ["全瓜蔞", "栝樓皮"], "gualoupi", "glp", "glp", "化痰止咳平喘藥", "甘寒；歸肺胃大腸經", 30, 50, { incompatibilityGroup: "瓜蔞" }],
  ["瓜蔞仁", ["炒蔞仁"], "gualouren", "glr", "gly", "化痰止咳平喘藥", "甘寒；歸肺胃大腸經", 30, 50, { defaultPrep: "dao_sui", incompatibilityGroup: "瓜蔞" }],
  ["竹茹", ["淡竹茹", "薑竹茹"], "zhuru", "zr", "jy", "化痰止咳平喘藥", "甘微寒；歸肺胃心膽經", 30, 40],
  ["前胡", ["白花前胡"], "qianhu", "qh", "cw", "化痰止咳平喘藥", "苦辛微寒；歸肺經", 30, 40],
  ["海藻", ["大葉海藻"], "haizao", "hz", "hj", "化痰止咳平喘藥", "苦鹹寒；歸肝胃腎經", 30, 40, { incompatibilityGroup: "海藻" }],
  ["昆布", ["海帶"], "kunbu", "kb", "kb", "化痰止咳平喘藥", "鹹寒；歸肝胃腎經", 30, 40],
  ["苦杏仁", ["北杏", "北杏仁", "光杏仁"], "kuxingren", "kxr", "fhy", "化痰止咳平喘藥", "苦微溫有小毒；歸肺大腸經", 30, 40, { defaultPrep: "dao_sui", isSchedule1: true }],
  ["甜杏仁", ["南杏", "南杏仁"], "tianxingren", "txr", "thy", "化痰止咳平喘藥", "甘平；歸肺大腸經", 30, 50],
  ["紫蘇子", ["蘇子", "炒蘇子"], "zisuzi", "zsz", "jsj", "化痰止咳平喘藥", "辛溫；歸肺經", 30, 40, { defaultPrep: "bao_jian" }],
  ["百部", ["蜜百部", "炙百部"], "baibu", "bb", "bb", "化痰止咳平喘藥", "甘苦微溫；歸肺經", 30, 40],
  ["紫菀", ["蜜紫菀"], "ziwan", "zw", "jy", "化痰止咳平喘藥", "辛苦甘微溫；歸肺經", 30, 40],
  ["款冬花", ["冬花", "炙冬花"], "kuandonghua", "kdh", "fdf", "化痰止咳平喘藥", "辛微苦溫；歸肺經", 30, 40],
  ["枇杷葉", ["蜜枇杷葉", "炙枇杷葉"], "pipaye", "ppy", "ppy", "化痰止咳平喘藥", "苦微寒；歸肺胃經", 30, 50, { defaultPrep: "bao_jian" }],
  ["桑白皮", ["蜜桑白皮", "桑皮"], "sangbaipi", "sbp", "sbp", "化痰止咳平喘藥", "甘寒；歸肺經", 30, 50],
  ["葶藶子", ["炒葶藶子"], "tinglizi", "tlz", "tlj", "化痰止咳平喘藥", "辛苦大寒；歸肺膀胱經", 20, 30, { defaultPrep: "bao_jian" }],
  ["白果", ["銀杏", "炒白果"], "baiguo", "bg", "bg", "化痰止咳平喘藥", "甘苦澀平有小毒；歸肺腎經", 20, 30, { defaultPrep: "dao_sui" }],

  // === 安神藥 & 平肝息風藥 & 開竅藥 (E區) ===
  ["酸棗仁", ["炒酸棗仁", "棗仁"], "suanzaoren", "szr", "sjy", "安神藥", "甘酸平；歸肝膽心經", 40, 80, { defaultPrep: "dao_sui", unitPricePerQianCents: 1800 }],
  ["柏子仁", ["柏子"], "baiziren", "bzr", "bjy", "安神藥", "甘平；歸心腎大腸經", 30, 50],
  ["遠志", ["製遠志", "甘草遠志"], "yuanzhi", "yz", "yj", "安神藥", "苦辛溫；歸心腎肺經", 20, 30],
  ["合歡皮", ["夜合皮"], "hehuanpi", "hhp", "hfp", "安神藥", "甘平；歸心肝肺經", 40, 60],
  ["夜交藤", ["首烏藤"], "yejiaoteng", "yjt", "ygt", "安神藥", "甘平；歸心肝經", 40, 80],
  ["龍骨", ["生龍骨", "煅龍骨"], "longgu", "lg", "lg", "安神藥", "甘澀平；歸心肝腎經", 50, 100, { defaultPrep: "xian_jian" }],
  ["牡蠣", ["生牡蠣", "煅牡蠣"], "muli", "ml", "ml", "安神藥", "鹹微寒；歸肝膽腎經", 50, 100, { defaultPrep: "xian_jian" }],
  ["石決明", ["生石決明", "千里光"], "shijueming", "sjm", "skm", "平肝息風藥", "鹹寒；歸肝經", 50, 100, { defaultPrep: "xian_jian" }],
  ["珍珠母", ["真珠母"], "zhenzhumu", "zzm", "jjm", "平肝息風藥", "鹹寒；歸肝心經", 50, 100, { defaultPrep: "xian_jian" }],
  ["鉤藤", ["雙鉤藤"], "gouteng", "gt", "nt", "平肝息風藥", "甘涼；歸肝心包經", 30, 50, { defaultPrep: "hou_xia" }],
  ["天麻", ["明天麻", "冬麻"], "tianma", "tm", "tm", "平肝息風藥", "甘平；歸肝經", 30, 40, { unitPricePerQianCents: 1200 }],
  ["蒺藜", ["白蒺藜", "刺蒺藜"], "jili", "jl", "jl", "平肝息風藥", "辛苦微溫；歸肝經", 30, 40],
  ["僵蠶", ["炒僵蠶", "白僵蠶"], "jiangcan", "jc", "gc", "平肝息風藥", "鹹辛平；歸肝肺胃經", 30, 40],
  ["地龍", ["廣地龍"], "dilong", "dl", "dl", "平肝息風藥", "鹹寒；歸肝脾膀胱經", 30, 40],
  ["石菖蒲", ["九節菖蒲", "菖蒲"], "shichangpu", "scp", "scp", "開竅藥", "辛苦溫；歸心胃經", 20, 30],

  // === 補虛藥 (F區) ===
  ["人參", ["生曬參", "白參", "紅參", "吉林參"], "renshen", "rs", "ys", "補虛藥", "甘微苦微溫；歸脾肺心腎經", 20, 30, { defaultPrep: "ling_dun", isPrecious: true, preciousSurchargeCents: 2500, preciousSurchargeMode: "per_qian", unitPricePerQianCents: 3800, incompatibilityGroup: "人參" }],
  ["西洋參", ["花旗參", "洋參"], "xiyangshen", "xys", "sys", "補虛藥", "甘微苦涼；歸心肺腎經", 20, 30, { defaultPrep: "ling_dun", isPrecious: true, preciousSurchargeCents: 2000, preciousSurchargeMode: "per_qian", unitPricePerQianCents: 3200, incompatibilityGroup: "人參" }],
  ["黨參", ["紋黨參", "潞黨參", "正黨參"], "dangshen", "ds", "ds", "補虛藥", "甘平；歸脾肺經", 40, 80, { incompatibilityGroup: "黨參" }],
  ["太子參", ["孩兒參"], "taizishen", "tzs", "tjs", "補虛藥", "甘微苦平；歸脾肺經", 40, 80],
  ["黃芪", ["北芪", "炙黃芪", "生黃芪", "綿芪"], "huangqi", "hq", "wk", "補虛藥", "甘微溫；歸肺脾經", 40, 100],
  ["白朮", ["炒白朮", "生白朮", "於朮"], "baizhu", "bz", "bs", "補虛藥", "苦甘溫；歸脾胃經", 30, 50],
  ["山藥", ["淮山", "懷山藥", "炒山藥"], "shanyao", "sy", "sy", "補虛藥", "甘平；歸脾肺腎經", 40, 80],
  ["白扁豆", ["炒扁豆", "扁豆"], "baibiandou", "bbd", "bbd", "補虛藥", "甘微溫；歸脾胃經", 40, 60],
  ["甘草", ["生甘草", "國老"], "gancao", "gc", "gc", "補虛藥", "甘平；歸心肺脾胃經", 15, 30, { incompatibilityGroup: "甘草" }],
  ["炙甘草", ["蜜炙甘草", "炙草"], "zhigancao", "zgc", "jgc", "補虛藥", "甘溫；歸心肺脾胃經", 20, 40, { incompatibilityGroup: "甘草" }],
  ["大棗", ["紅棗", "南棗", "黑棗"], "dazao", "dz", "dj", "補虛藥", "甘溫；歸脾胃心經", 40, 80],
  ["熟地黃", ["熟地", "九蒸熟地"], "shudihuang", "sdh", "sdw", "補虛藥", "甘微溫；歸肝腎經", 40, 80],
  ["當歸", ["全當歸", "當歸身", "當歸尾", "酒當歸"], "danggui", "dg", "dg", "補虛藥", "甘辛溫；歸肝心脾經", 30, 50],
  ["白芍", ["炒白芍", "杭白芍", "酒白芍"], "baishao", "bs", "bs", "補虛藥", "苦酸微寒；歸肝脾經", 30, 60, { incompatibilityGroup: "芍藥" }],
  ["阿膠", ["東阿阿膠", "阿膠珠"], "ejiao", "ej", "ag", "補虛藥", "甘平；歸肺肝腎經", 20, 30, { defaultPrep: "yang_hua", isPrecious: true, preciousSurchargeCents: 2000, preciousSurchargeMode: "per_qian", unitPricePerQianCents: 3500 }],
  ["何首烏", ["製首烏", "製何首烏"], "heshouwu", "hsw", "hsw", "補虛藥", "苦甘澀微溫；歸肝腎經", 30, 50],
  ["龍眼肉", ["元肉", "桂圓肉"], "longyanrou", "lyr", "lny", "補虛藥", "甘溫；歸心脾經", 30, 50],
  ["北沙參", ["沙參"], "beishashen", "bss", "bss", "補虛藥", "甘微苦微寒；歸肺胃經", 40, 60, { incompatibilityGroup: "沙參" }],
  ["南沙參", ["泡沙參"], "nanshashen", "nss", "nss", "補虛藥", "甘微寒；歸肺胃經", 40, 60, { incompatibilityGroup: "沙參" }],
  ["麥冬", ["麥門冬", "川麥冬", "杭麥冬"], "maidong", "md", "md", "補虛藥", "甘微苦微寒；歸心肺胃經", 30, 50],
  ["天冬", ["天門冬"], "tiandong", "td", "td", "補虛藥", "甘苦寒；歸肺腎經", 30, 50],
  ["玉竹", ["海玉竹", "湘玉竹"], "yuzhu", "yz", "yj", "補虛藥", "甘微寒；歸肺胃經", 40, 60],
  ["石斛", ["鐵皮石斛", "霍山石斛", "金釵石斛"], "shihu", "sh", "sf", "補虛藥", "甘微寒；歸胃腎經", 30, 50, { defaultPrep: "xian_jian", isPrecious: true, preciousSurchargeCents: 1800, preciousSurchargeMode: "per_qian", unitPricePerQianCents: 2800 }],
  ["百合", ["蘭州百合", "龍牙百合"], "baihe", "bh", "bh", "補虛藥", "甘寒；歸心肺經", 40, 60],
  ["枸杞子", ["杞子", "寧夏杞子", "貢杞"], "gouqizi", "gqz", "ggj", "補虛藥", "甘平；歸肝腎經", 30, 50],
  ["女貞子", ["酒女貞子"], "nvzhenzi", "nzz", "njj", "補虛藥", "甘苦涼；歸肝腎經", 30, 50],
  ["墨旱蓮", ["旱蓮草"], "mohanlian", "mhl", "mhl", "補虛藥", "甘酸寒；歸肝腎經", 30, 50],
  ["龜甲", ["醋龜板", "龜板"], "guijia", "gj", "gg", "補虛藥", "鹹甘微寒；歸肝腎心經", 40, 60, { defaultPrep: "xian_jian" }],
  ["鱉甲", ["醋鱉甲"], "biejia", "bj", "bg", "補虛藥", "鹹微寒；歸肝腎經", 40, 60, { defaultPrep: "xian_jian" }],
  ["鹿茸", ["梅花鹿茸", "鹿茸片"], "lurong", "lr", "ly", "補虛藥", "甘鹹溫；歸腎肝經", 5, 10, { defaultPrep: "chong_fu", isPrecious: true, preciousSurchargeCents: 5000, preciousSurchargeMode: "per_qian", unitPricePerQianCents: 8000 }],
  ["巴戟天", ["巴戟", "鹽巴戟"], "bajitian", "bjt", "bgt", "補虛藥", "甘辛微溫；歸腎肝經", 30, 50],
  ["淫羊藿", ["仙靈脾"], "yinyanghuo", "yyh", "yyf", "補虛藥", "辛甘溫；歸肝腎經", 30, 40],
  ["杜仲", ["鹽杜仲", "炒杜仲"], "duzhong", "dz", "dj", "補虛藥", "甘溫；歸肝腎經", 30, 50],
  ["續斷", ["川斷", "川續斷"], "xuduan", "xd", "jd", "補虛藥", "苦辛微溫；歸肝腎經", 30, 50],
  ["骨碎補", ["猴薑", "燙骨碎補"], "gusuibu", "gsb", "gsb", "補虛藥", "苦溫；歸肝腎經", 30, 50],
  ["補骨脂", ["破故紙", "鹽補骨脂"], "buguzhi", "bgz", "bgj", "補虛藥", "辛苦溫；歸腎脾經", 30, 40],
  ["益智仁", ["鹽益智仁"], "yizhiren", "yzr", "yjy", "補虛藥", "辛溫；歸脾腎經", 30, 40],
  ["菟絲子", ["鹽菟絲子"], "tusizi", "tsz", "tsj", "補虛藥", "辛甘平；歸肝腎脾經", 30, 50, { defaultPrep: "bao_jian" }],
  ["肉蓯蓉", ["酒蓯蓉", "大芸"], "roucongrong", "rcr", "ycy", "補虛藥", "甘鹹溫；歸腎大腸經", 30, 50],
  ["鎖陽", ["不老藥"], "suoyang", "sy", "sy", "補虛藥", "甘溫；歸肝腎大腸經", 30, 40],
  ["冬蟲夏草", ["蟲草"], "dongchongxiacao", "dcxc", "dchc", "補虛藥", "甘平；歸肺腎經", 5, 15, { defaultPrep: "ling_dun", isPrecious: true, preciousSurchargeCents: 15000, preciousSurchargeMode: "per_qian", unitPricePerQianCents: 20000 }],

  // === 收澀藥 & 其他常用 ===
  ["五味子", ["北五味子", "醋五味子"], "wuweizi", "wwz", "nmj", "收澀藥", "酸甘溫；歸肺心腎經", 15, 30],
  ["烏梅", ["烏梅肉"], "wumei", "wm", "wm", "收澀藥", "酸澀平；歸肝脾肺大腸經", 20, 40],
  ["山茱萸", ["棗皮", "萸肉", "酒萸肉"], "shanzhuyu", "szy", "sjy", "收澀藥", "酸澀微溫；歸肝腎經", 30, 50],
  ["覆盆子", ["覆盆"], "fupenzi", "fpz", "fpj", "收澀藥", "甘酸溫；歸肝腎膀胱經", 30, 40],
  ["桑螵蛸", ["螵蛸"], "sangpiaoxiao", "spx", "sps", "收澀藥", "甘鹹平；歸肝腎經", 20, 30],
  ["金櫻子", ["糖罐子"], "jinyingzi", "jyz", "gyj", "收澀藥", "酸甘澀平；歸腎膀胱大腸經", 30, 40],
  ["蓮子", ["湘蓮子", "蓮肉"], "lianzi", "lz", "lj", "收澀藥", "甘澀平；歸脾腎心經", 40, 60],
  ["芡實", ["茨實", "雞頭米"], "qianshi", "qs", "hs", "收澀藥", "甘澀平；歸脾腎經", 40, 60],
  ["浮小麥", ["淮小麥"], "fuxiaomai", "fxm", "fsm", "收澀藥", "甘涼；歸心經", 50, 100],
  ["麻黃根", ["麻根"], "mahuanggen", "mhg", "mwg", "收澀藥", "甘平；歸心肺經", 20, 30],
  ["赤石脂", ["煅赤石脂"], "chishizhi", "csz", "csj", "收澀藥", "甘酸澀溫；歸大腸胃經", 30, 50, { defaultPrep: "bao_jian", incompatibilityGroup: "赤石脂" }],
  ["海螵蛸", ["烏賊骨"], "haipiaoxiao", "hpx", "hps", "收澀藥", "鹹澀溫；歸脾腎經", 30, 50],
  ["白蘞", ["白蘞片"], "bailian", "bl", "bl", "清熱藥", "苦微寒；歸心胃經", 20, 30, { incompatibilityGroup: "白蘞" }],
  ["白及", ["白芨"], "baiji", "bj", "bg", "止血藥", "苦甘澀微寒；歸肺肝胃經", 20, 30, { incompatibilityGroup: "白及" }],
  ["藜蘆", ["山蔥"], "lilu", "ll", "ll", "其他", "辛苦寒有毒；歸肺胃肝經", 3, 5, { isSchedule1: true, pregnancyRisk: "contraindicated", incompatibilityGroup: "藜蘆" }],
];

const DRAWER_ZONES = ["A", "B", "C", "D", "E", "F", "G", "H"];

export const SEED_HERBS: SeedHerb[] = RAW_HERB_TUPLES.map((tuple, idx) => {
  const [
    name,
    aliases,
    pinyinFull,
    pinyinInitials,
    jyutpingInitials,
    category,
    properties,
    defaultDoseFen,
    maxDoseFen,
    opts = {},
  ] = tuple;

  const zone = DRAWER_ZONES[Math.floor(idx / 30) % DRAWER_ZONES.length];
  const slot = String((idx % 30) + 1).padStart(2, "0");

  return {
    name,
    aliases,
    pinyinFull,
    pinyinInitials,
    jyutpingInitials,
    category,
    properties,
    drawerCode: `${zone}-${slot}`,
    defaultDoseFen,
    maxDoseFen,
    defaultPrep: opts.defaultPrep ?? "normal",
    unitPricePerQianCents: opts.unitPricePerQianCents ?? 600,
    isPrecious: opts.isPrecious ?? false,
    preciousSurchargeCents: opts.preciousSurchargeCents ?? 0,
    preciousSurchargeMode: opts.preciousSurchargeMode ?? "per_qian",
    isSchedule1: opts.isSchedule1 ?? false,
    pregnancyRisk: opts.pregnancyRisk ?? "none",
    incompatibilityGroup: opts.incompatibilityGroup ?? "",
  };
});

/**
 * 完整十八反與十九畏配伍規則
 */
export const SEED_INCOMPATIBILITIES: SeedIncompatibility[] = [
  // === 十八反 ===
  { herbAKey: "甘草", herbBKey: "甘遂", type: "eighteen_incompatibles", description: "本草明言十八反：甘草反甘遂，同用可能產生毒性或劇烈不良反應。" },
  { herbAKey: "甘草", herbBKey: "大戟", type: "eighteen_incompatibles", description: "本草明言十八反：甘草反大戟，同用可能產生毒性或劇烈不良反應。" },
  { herbAKey: "甘草", herbBKey: "海藻", type: "eighteen_incompatibles", description: "本草明言十八反：甘草反海藻，傳統屬相反配伍禁忌。" },
  { herbAKey: "甘草", herbBKey: "芫花", type: "eighteen_incompatibles", description: "本草明言十八反：甘草反芫花，同用可能產生毒性或劇烈不良反應。" },

  { herbAKey: "烏頭", herbBKey: "半夏", type: "eighteen_incompatibles", description: "本草明言十八反：半蔞貝蘞及攻烏（烏頭/附子反半夏）。" },
  { herbAKey: "烏頭", herbBKey: "瓜蔞", type: "eighteen_incompatibles", description: "本草明言十八反：半蔞貝蘞及攻烏（烏頭/附子反瓜蔞）。" },
  { herbAKey: "烏頭", herbBKey: "天花粉", type: "eighteen_incompatibles", description: "本草明言十八反：天花粉為瓜蔞根，傳統與烏頭/附子屬相反配伍。" },
  { herbAKey: "烏頭", herbBKey: "貝母", type: "eighteen_incompatibles", description: "本草明言十八反：半蔞貝蘞及攻烏（烏頭/附子反貝母）。" },
  { herbAKey: "烏頭", herbBKey: "白蘞", type: "eighteen_incompatibles", description: "本草明言十八反：半蔞貝蘞及攻烏（烏頭/附子反白蘞）。" },
  { herbAKey: "烏頭", herbBKey: "白及", type: "eighteen_incompatibles", description: "本草明言十八反：半蔞貝蘞及攻烏（烏頭/附子反白及）。" },

  { herbAKey: "藜蘆", herbBKey: "人參", type: "eighteen_incompatibles", description: "本草明言十八反：諸參辛芍叛藜蘆（藜蘆反人參/西洋參）。" },
  { herbAKey: "藜蘆", herbBKey: "黨參", type: "eighteen_incompatibles", description: "本草明言十八反：諸參辛芍叛藜蘆（藜蘆反黨參）。" },
  { herbAKey: "藜蘆", herbBKey: "沙參", type: "eighteen_incompatibles", description: "本草明言十八反：諸參辛芍叛藜蘆（藜蘆反沙參）。" },
  { herbAKey: "藜蘆", herbBKey: "丹參", type: "eighteen_incompatibles", description: "本草明言十八反：諸參辛芍叛藜蘆（藜蘆反丹參）。" },
  { herbAKey: "藜蘆", herbBKey: "玄參", type: "eighteen_incompatibles", description: "本草明言十八反：諸參辛芍叛藜蘆（藜蘆反玄參）。" },
  { herbAKey: "藜蘆", herbBKey: "苦參", type: "eighteen_incompatibles", description: "本草明言十八反：諸參辛芍叛藜蘆（藜蘆反苦參）。" },
  { herbAKey: "藜蘆", herbBKey: "細辛", type: "eighteen_incompatibles", description: "本草明言十八反：諸參辛芍叛藜蘆（藜蘆反細辛）。" },
  { herbAKey: "藜蘆", herbBKey: "芍藥", type: "eighteen_incompatibles", description: "本草明言十八反：諸參辛芍叛藜蘆（藜蘆反白芍/赤芍）。" },

  // === 十九畏 ===
  { herbAKey: "丁香", herbBKey: "鬱金", type: "nineteen_antagonisms", description: "十九畏：丁香莫與鬱金見，屬相畏配伍，同用宜慎。" },
  { herbAKey: "人參", herbBKey: "五靈脂", type: "nineteen_antagonisms", description: "十九畏：人參最怕五靈脂，屬相畏配伍，可能降低補益效力。" },
  { herbAKey: "黨參", herbBKey: "五靈脂", type: "nineteen_antagonisms", description: "十九畏：參類畏五靈脂，傳統配伍宜慎。" },
  { herbAKey: "官桂", herbBKey: "赤石脂", type: "nineteen_antagonisms", description: "十九畏：官桂（肉桂）善能調冷氣，若逢石脂便相欺。" },
  { herbAKey: "芒硝", herbBKey: "三棱", type: "nineteen_antagonisms", description: "十九畏：朴硝（芒硝）與京三棱相畏，同用宜慎。" },
];

/**
 * 30 首香港中醫臨床常用經方與時方
 */
export const SEED_FORMULAS: SeedFormula[] = [
  {
    name: "桂枝湯",
    kind: "classic",
    category: "解表劑",
    indications: "外感風寒表虛證：發熱頭痛、汗出惡風、脈浮緩",
    items: [
      { herbName: "桂枝", doseFen: 30 },
      { herbName: "白芍", doseFen: 30 },
      { herbName: "炙甘草", doseFen: 20 },
      { herbName: "生薑", doseFen: 30 },
      { herbName: "大棗", doseFen: 40 },
    ],
  },
  {
    name: "麻黃湯",
    kind: "classic",
    category: "解表劑",
    indications: "外感風寒表實證：惡寒發熱、頭身疼痛、無汗而喘、脈浮緊",
    items: [
      { herbName: "麻黃", doseFen: 20 },
      { herbName: "桂枝", doseFen: 20 },
      { herbName: "苦杏仁", doseFen: 30, prepMethod: "dao_sui" },
      { herbName: "炙甘草", doseFen: 15 },
    ],
  },
  {
    name: "銀翹散",
    kind: "classic",
    category: "解表劑",
    indications: "溫病初起、風熱表證：發熱微惡風寒、咽痛口渴、咳嗽",
    items: [
      { herbName: "金銀花", doseFen: 40 },
      { herbName: "連翹", doseFen: 40 },
      { herbName: "桔梗", doseFen: 30 },
      { herbName: "薄荷", doseFen: 20, prepMethod: "hou_xia" },
      { herbName: "淡竹葉", doseFen: 20 },
      { herbName: "甘草", doseFen: 15 },
      { herbName: "荊芥", doseFen: 25 },
      { herbName: "淡豆豉", doseFen: 30 },
      { herbName: "牛蒡子", doseFen: 30, prepMethod: "dao_sui" },
      { herbName: "蘆根", doseFen: 50 },
    ],
  },
  {
    name: "桑菊飲",
    kind: "classic",
    category: "解表劑",
    indications: "風溫初起、風熱犯肺：咳嗽、身熱不甚、口微渴",
    items: [
      { herbName: "桑葉", doseFen: 30 },
      { herbName: "菊花", doseFen: 30 },
      { herbName: "苦杏仁", doseFen: 30, prepMethod: "dao_sui" },
      { herbName: "連翹", doseFen: 30 },
      { herbName: "薄荷", doseFen: 15, prepMethod: "hou_xia" },
      { herbName: "桔梗", doseFen: 30 },
      { herbName: "甘草", doseFen: 15 },
      { herbName: "蘆根", doseFen: 40 },
    ],
  },
  {
    name: "小柴胡湯",
    kind: "classic",
    category: "和解劑",
    indications: "少陽病：往來寒熱、胸脅苦滿、默默不欲飲食、口苦咽乾目眩",
    items: [
      { herbName: "柴胡", doseFen: 40 },
      { herbName: "黃芩", doseFen: 30 },
      { herbName: "法半夏", doseFen: 30 },
      { herbName: "黨參", doseFen: 30 },
      { herbName: "炙甘草", doseFen: 20 },
      { herbName: "生薑", doseFen: 30 },
      { herbName: "大棗", doseFen: 40 },
    ],
  },
  {
    name: "逍遙散",
    kind: "classic",
    category: "和解劑",
    indications: "肝鬱血虛脾弱證：兩脅作痛、頭痛目眩、神疲食少、月經不調",
    items: [
      { herbName: "柴胡", doseFen: 30 },
      { herbName: "當歸", doseFen: 30 },
      { herbName: "白芍", doseFen: 30 },
      { herbName: "白朮", doseFen: 30 },
      { herbName: "茯苓", doseFen: 40 },
      { herbName: "炙甘草", doseFen: 15 },
      { herbName: "薄荷", doseFen: 15, prepMethod: "hou_xia" },
      { herbName: "生薑", doseFen: 20 },
    ],
  },
  {
    name: "加味逍遙散",
    kind: "classic",
    category: "和解劑",
    indications: "肝鬱脾虛化火證：煩躁易怒、口乾口苦、潮熱盜汗、經行先期",
    items: [
      { herbName: "柴胡", doseFen: 30 },
      { herbName: "當歸", doseFen: 30 },
      { herbName: "白芍", doseFen: 30 },
      { herbName: "白朮", doseFen: 30 },
      { herbName: "茯苓", doseFen: 40 },
      { herbName: "牡丹皮", doseFen: 30 },
      { herbName: "梔子", doseFen: 30 },
      { herbName: "炙甘草", doseFen: 15 },
    ],
  },
  {
    name: "四逆散",
    kind: "classic",
    category: "和解劑",
    indications: "陽鬱厥逆、肝脾不和：手足不溫、胸脅脘腹疼痛、脈弦",
    items: [
      { herbName: "柴胡", doseFen: 30 },
      { herbName: "白芍", doseFen: 30 },
      { herbName: "枳實", doseFen: 30 },
      { herbName: "炙甘草", doseFen: 20 },
    ],
  },
  {
    name: "半夏瀉心湯",
    kind: "classic",
    category: "和解劑",
    indications: "寒熱錯雜痞證：心下痞滿而不痛、乾嘔或嘔吐、腸鳴下利",
    items: [
      { herbName: "法半夏", doseFen: 30 },
      { herbName: "黃芩", doseFen: 30 },
      { herbName: "黃連", doseFen: 15 },
      { herbName: "乾薑", doseFen: 20 },
      { herbName: "黨參", doseFen: 30 },
      { herbName: "炙甘草", doseFen: 20 },
      { herbName: "大棗", doseFen: 40 },
    ],
  },
  {
    name: "四君子湯",
    kind: "classic",
    category: "補益劑",
    indications: "脾胃氣虛證：面色萎白、語聲低微、氣短乏力、食少便溏",
    items: [
      { herbName: "黨參", doseFen: 40 },
      { herbName: "白朮", doseFen: 30 },
      { herbName: "茯苓", doseFen: 40 },
      { herbName: "炙甘草", doseFen: 20 },
    ],
  },
  {
    name: "六君子湯",
    kind: "classic",
    category: "補益劑",
    indications: "脾胃氣虛兼痰濕證：食少便溏、胸脘痞悶、嘔惡痰多",
    items: [
      { herbName: "黨參", doseFen: 40 },
      { herbName: "白朮", doseFen: 30 },
      { herbName: "茯苓", doseFen: 40 },
      { herbName: "陳皮", doseFen: 20 },
      { herbName: "法半夏", doseFen: 30 },
      { herbName: "炙甘草", doseFen: 15 },
    ],
  },
  {
    name: "香砂六君子湯",
    kind: "classic",
    category: "補益劑",
    indications: "脾虛氣滯痰濕證：脘腹脹痛、噯氣食少、噁心便溏",
    items: [
      { herbName: "黨參", doseFen: 40 },
      { herbName: "白朮", doseFen: 30 },
      { herbName: "茯苓", doseFen: 40 },
      { herbName: "陳皮", doseFen: 20 },
      { herbName: "法半夏", doseFen: 30 },
      { herbName: "木香", doseFen: 20, prepMethod: "hou_xia" },
      { herbName: "砂仁", doseFen: 15, prepMethod: "hou_xia" },
      { herbName: "炙甘草", doseFen: 15 },
    ],
  },
  {
    name: "參苓白朮散",
    kind: "classic",
    category: "補益劑",
    indications: "脾虛濕盛證：飲食不化、胸脘痞悶、腸鳴泄瀉、四肢乏力",
    items: [
      { herbName: "黨參", doseFen: 40 },
      { herbName: "白朮", doseFen: 30 },
      { herbName: "茯苓", doseFen: 40 },
      { herbName: "山藥", doseFen: 40 },
      { herbName: "白扁豆", doseFen: 40 },
      { herbName: "薏苡仁", doseFen: 50 },
      { herbName: "蓮子", doseFen: 40 },
      { herbName: "砂仁", doseFen: 15, prepMethod: "hou_xia" },
      { herbName: "桔梗", doseFen: 20 },
      { herbName: "炙甘草", doseFen: 15 },
    ],
  },
  {
    name: "補中益氣湯",
    kind: "classic",
    category: "補益劑",
    indications: "脾胃氣虛、中氣下陷：少氣懶言、體倦肢軟、久瀉脫肛、氣虛發熱",
    items: [
      { herbName: "黃芪", doseFen: 50 },
      { herbName: "黨參", doseFen: 40 },
      { herbName: "白朮", doseFen: 30 },
      { herbName: "當歸", doseFen: 30 },
      { herbName: "陳皮", doseFen: 20 },
      { herbName: "升麻", doseFen: 15 },
      { herbName: "柴胡", doseFen: 15 },
      { herbName: "炙甘草", doseFen: 20 },
    ],
  },
  {
    name: "玉屏風散",
    kind: "classic",
    category: "補益劑",
    indications: "表虛自汗、易感風邪：汗出惡風、面色㿠白、鼻敏感反覆",
    items: [
      { herbName: "黃芪", doseFen: 50 },
      { herbName: "白朮", doseFen: 30 },
      { herbName: "防風", doseFen: 30 },
    ],
  },
  {
    name: "四物湯",
    kind: "classic",
    category: "補益劑",
    indications: "營血虛滯證：頭暈目眩、心悸失眠、面色無華、月經不調",
    items: [
      { herbName: "熟地黃", doseFen: 40 },
      { herbName: "當歸", doseFen: 30 },
      { herbName: "白芍", doseFen: 30 },
      { herbName: "川芎", doseFen: 25 },
    ],
  },
  {
    name: "八珍湯",
    kind: "classic",
    category: "補益劑",
    indications: "氣血兩虛證：面色蒼白或萎黃、頭暈耳眩、四肢倦怠、心悸怔忡",
    items: [
      { herbName: "黨參", doseFen: 40 },
      { herbName: "白朮", doseFen: 30 },
      { herbName: "茯苓", doseFen: 40 },
      { herbName: "炙甘草", doseFen: 15 },
      { herbName: "熟地黃", doseFen: 40 },
      { herbName: "當歸", doseFen: 30 },
      { herbName: "白芍", doseFen: 30 },
      { herbName: "川芎", doseFen: 20 },
    ],
  },
  {
    name: "歸脾湯",
    kind: "classic",
    category: "補益劑",
    indications: "心脾氣血兩虛：心悸怔忡、健忘失眠、食少體倦、脾不統血",
    items: [
      { herbName: "黃芪", doseFen: 40 },
      { herbName: "黨參", doseFen: 40 },
      { herbName: "白朮", doseFen: 30 },
      { herbName: "茯神", doseFen: 40 },
      { herbName: "酸棗仁", doseFen: 40, prepMethod: "dao_sui" },
      { herbName: "龍眼肉", doseFen: 30 },
      { herbName: "當歸", doseFen: 30 },
      { herbName: "遠志", doseFen: 20 },
      { herbName: "木香", doseFen: 15, prepMethod: "hou_xia" },
      { herbName: "炙甘草", doseFen: 15 },
    ],
  },
  {
    name: "六味地黃湯",
    kind: "classic",
    category: "補益劑",
    indications: "腎陰精不足證：腰膝酸軟、頭暈目眩、耳鳴耳聾、骨蒸潮熱",
    items: [
      { herbName: "熟地黃", doseFen: 50 },
      { herbName: "山茱萸", doseFen: 30 },
      { herbName: "山藥", doseFen: 40 },
      { herbName: "澤瀉", doseFen: 30 },
      { herbName: "牡丹皮", doseFen: 30 },
      { herbName: "茯苓", doseFen: 30 },
    ],
  },
  {
    name: "知柏地黃湯",
    kind: "classic",
    category: "補益劑",
    indications: "陰虛火旺證：骨蒸潮熱、虛煩盜汗、腰脊酸痛、口乾咽燥",
    items: [
      { herbName: "熟地黃", doseFen: 50 },
      { herbName: "山茱萸", doseFen: 30 },
      { herbName: "山藥", doseFen: 40 },
      { herbName: "澤瀉", doseFen: 30 },
      { herbName: "牡丹皮", doseFen: 30 },
      { herbName: "茯苓", doseFen: 30 },
      { herbName: "知母", doseFen: 30 },
      { herbName: "黃柏", doseFen: 30 },
    ],
  },
  {
    name: "沙參麥冬湯",
    kind: "classic",
    category: "治燥劑",
    indications: "燥傷肺胃陰分：咽乾口渴、乾咳痰少、舌紅少苔",
    items: [
      { herbName: "北沙參", doseFen: 40 },
      { herbName: "麥冬", doseFen: 40 },
      { herbName: "玉竹", doseFen: 40 },
      { herbName: "天花粉", doseFen: 30 },
      { herbName: "桑葉", doseFen: 30 },
      { herbName: "白扁豆", doseFen: 30 },
      { herbName: "甘草", doseFen: 15 },
    ],
  },
  {
    name: "二陳湯",
    kind: "classic",
    category: "祛痰劑",
    indications: "濕痰證：咳嗽痰多、色白易咯、胸膈痞悶、噁心嘔吐",
    items: [
      { herbName: "法半夏", doseFen: 30 },
      { herbName: "陳皮", doseFen: 30 },
      { herbName: "茯苓", doseFen: 40 },
      { herbName: "炙甘草", doseFen: 15 },
      { herbName: "生薑", doseFen: 20 },
    ],
  },
  {
    name: "溫膽湯",
    kind: "classic",
    category: "祛痰劑",
    indications: "膽鬱痰擾證：膽怯易驚、頭眩心悸、心煩不眠、苔白膩",
    items: [
      { herbName: "法半夏", doseFen: 30 },
      { herbName: "竹茹", doseFen: 30 },
      { herbName: "枳實", doseFen: 30 },
      { herbName: "陳皮", doseFen: 25 },
      { herbName: "茯苓", doseFen: 40 },
      { herbName: "炙甘草", doseFen: 15 },
    ],
  },
  {
    name: "平胃散",
    kind: "classic",
    category: "祛濕劑",
    indications: "濕滯脾胃證：脘腹脹滿、不思飲食、口淡無味、肢體沉重",
    items: [
      { herbName: "蒼朮", doseFen: 30 },
      { herbName: "厚朴", doseFen: 30 },
      { herbName: "陳皮", doseFen: 25 },
      { herbName: "炙甘草", doseFen: 15 },
    ],
  },
  {
    name: "藿香正氣湯",
    kind: "classic",
    category: "祛濕劑",
    indications: "外感風寒、內傷濕滯：惡寒發熱、胸膈滿悶、脘腹疼痛、嘔吐泄瀉",
    items: [
      { herbName: "藿香", doseFen: 30, prepMethod: "hou_xia" },
      { herbName: "紫蘇葉", doseFen: 25, prepMethod: "hou_xia" },
      { herbName: "白芷", doseFen: 25 },
      { herbName: "厚朴", doseFen: 30 },
      { herbName: "陳皮", doseFen: 20 },
      { herbName: "法半夏", doseFen: 30 },
      { herbName: "白朮", doseFen: 30 },
      { herbName: "茯苓", doseFen: 40 },
      { herbName: "桔梗", doseFen: 20 },
      { herbName: "炙甘草", doseFen: 15 },
    ],
  },
  {
    name: "血府逐瘀湯",
    kind: "classic",
    category: "理血劑",
    indications: "胸中血瘀證：胸痛頭痛、日久不愈、痛如針刺、內熱瞀悶、失眠多夢",
    items: [
      { herbName: "桃仁", doseFen: 30, prepMethod: "dao_sui" },
      { herbName: "紅花", doseFen: 20 },
      { herbName: "當歸", doseFen: 30 },
      { herbName: "生地黃", doseFen: 30 },
      { herbName: "川芎", doseFen: 25 },
      { herbName: "赤芍", doseFen: 30 },
      { herbName: "懷牛膝", doseFen: 30 },
      { herbName: "桔梗", doseFen: 20 },
      { herbName: "柴胡", doseFen: 20 },
      { herbName: "枳殼", doseFen: 25 },
      { herbName: "甘草", doseFen: 15 },
    ],
  },
  {
    name: "酸棗仁湯",
    kind: "classic",
    category: "安神劑",
    indications: "肝血不足、虛熱內擾：虛煩不得眠、心悸盜汗、頭目眩暈、咽乾口燥",
    items: [
      { herbName: "酸棗仁", doseFen: 50, prepMethod: "dao_sui" },
      { herbName: "甘草", doseFen: 15 },
      { herbName: "知母", doseFen: 30 },
      { herbName: "茯苓", doseFen: 40 },
      { herbName: "川芎", doseFen: 20 },
    ],
  },
  {
    name: "天麻鉤藤飲",
    kind: "classic",
    category: "治風劑",
    indications: "肝陽偏亢、肝風上擾：頭痛眩暈、耳鳴眼花、失眠多夢",
    items: [
      { herbName: "天麻", doseFen: 30 },
      { herbName: "鉤藤", doseFen: 40, prepMethod: "hou_xia" },
      { herbName: "石決明", doseFen: 60, prepMethod: "xian_jian" },
      { herbName: "梔子", doseFen: 30 },
      { herbName: "黃芩", doseFen: 30 },
      { herbName: "川牛膝", doseFen: 30 },
      { herbName: "杜仲", doseFen: 30 },
      { herbName: "益母草", doseFen: 30 },
      { herbName: "桑寄生", doseFen: 40 },
      { herbName: "夜交藤", doseFen: 40 },
      { herbName: "茯神", doseFen: 40 },
    ],
  },
  {
    name: "川芎茶調散",
    kind: "classic",
    category: "治風劑",
    indications: "外感風邪頭痛：偏正頭痛、或巔頂作痛、惡寒發熱、鼻塞",
    items: [
      { herbName: "川芎", doseFen: 30 },
      { herbName: "荊芥", doseFen: 30 },
      { herbName: "白芷", doseFen: 30 },
      { herbName: "羌活", doseFen: 25 },
      { herbName: "防風", doseFen: 30 },
      { herbName: "細辛", doseFen: 10 },
      { herbName: "薄荷", doseFen: 25, prepMethod: "hou_xia" },
      { herbName: "甘草", doseFen: 15 },
    ],
  },
  {
    name: "獨活寄生湯",
    kind: "classic",
    category: "祛濕劑",
    indications: "痹證日久、肝腎兩虛氣血不足：腰膝疼痛、肢節屈伸不利、畏寒喜溫",
    items: [
      { herbName: "獨活", doseFen: 30 },
      { herbName: "桑寄生", doseFen: 50 },
      { herbName: "杜仲", doseFen: 30 },
      { herbName: "懷牛膝", doseFen: 30 },
      { herbName: "細辛", doseFen: 10 },
      { herbName: "秦艽", doseFen: 30 },
      { herbName: "茯苓", doseFen: 40 },
      { herbName: "肉桂", doseFen: 10, prepMethod: "hou_xia" },
      { herbName: "防風", doseFen: 30 },
      { herbName: "川芎", doseFen: 25 },
      { herbName: "黨參", doseFen: 30 },
      { herbName: "甘草", doseFen: 15 },
      { herbName: "當歸", doseFen: 30 },
      { herbName: "白芍", doseFen: 30 },
      { herbName: "熟地黃", doseFen: 40 },
    ],
  },
];
