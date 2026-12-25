import { PinyinSymbol, PinyinBlendEntry } from '../types';

export const PINYIN_SYMBOLS: PinyinSymbol[] = [
  // === 23 声母 (使用标准小学语文呼读音，确保离线发音100%地道) ===
  { symbol: 'b', group: 'initial', audioId: 'py_init_b', readChar: '玻', rhyme: '右下半圆 b b b，听广播', exampleWord: '爸爸', examplePinyin: 'bà ba', emoji: '👨', confusable: 'b/d/p/q 镜像区分：b 肚子朝右' },
  { symbol: 'p', group: 'initial', audioId: 'py_init_p', readChar: '坡', rhyme: '右上半圆 p p p，爬山坡', exampleWord: '山坡', examplePinyin: 'shān pō', emoji: '⛰️', confusable: 'b/d/p/q 镜像区分：p 脑袋朝右' },
  { symbol: 'm', group: 'initial', audioId: 'py_init_m', readChar: '摸', rhyme: '两个门洞 m m m，摸一摸', exampleWord: '妈妈', examplePinyin: 'mā ma', emoji: '👩' },
  { symbol: 'f', group: 'initial', audioId: 'py_init_f', readChar: '佛', rhyme: '一根拐棍 f f f，大佛像', exampleWord: '飞机', examplePinyin: 'fēi jī', emoji: '✈️' },
  { symbol: 'd', group: 'initial', audioId: 'py_init_d', readChar: '得', rhyme: '左下半圆 d d d，小马跑得得得', exampleWord: '大树', examplePinyin: 'dà shù', emoji: '🌳', confusable: 'b/d/p/q 镜像区分：d 肚子朝左' },
  { symbol: 't', group: 'initial', audioId: 'py_init_t', readChar: '特', rhyme: '伞柄朝下 t t t，特别棒', exampleWord: '太阳', examplePinyin: 'tài yáng', emoji: '☀️' },
  { symbol: 'n', group: 'initial', audioId: 'py_init_n', readChar: '讷', rhyme: '一个门洞 n n n，小牛叫', exampleWord: '牛奶', examplePinyin: 'niú nǎi', emoji: '🥛', confusable: 'n 和 l：n 带鼻音，l 舌边音' },
  { symbol: 'l', group: 'initial', audioId: 'py_init_l', readChar: '勒', rhyme: '一根小棍 l l l，真快乐', exampleWord: '老虎', examplePinyin: 'lǎo hǔ', emoji: '🐯', confusable: 'l 和 n：l 清亮不闷鼻' },
  { symbol: 'g', group: 'initial', audioId: 'py_init_g', readChar: '哥', rhyme: '9字加弯 g g g，小白鸽', exampleWord: '哥哥', examplePinyin: 'gē ge', emoji: '🕊️' },
  { symbol: 'k', group: 'initial', audioId: 'py_init_k', readChar: '科', rhyme: '水草蝌蚪 k k k，小蝌蚪', exampleWord: '开心', examplePinyin: 'kāi xīn', emoji: '😄' },
  { symbol: 'h', group: 'initial', audioId: 'py_init_h', readChar: '喝', rhyme: '一把椅子 h h h，喝口水', exampleWord: '花朵', examplePinyin: 'huā duǒ', emoji: '🌸' },
  { symbol: 'j', group: 'initial', audioId: 'py_init_j', readChar: '基', rhyme: '竖弯加点 j j j，小公鸡', exampleWord: '小鸡', examplePinyin: 'xiǎo jī', emoji: '🐥' },
  { symbol: 'q', group: 'initial', audioId: 'py_init_q', readChar: '欺', rhyme: '左上半圆 q q q，大气球', exampleWord: '气球', examplePinyin: 'qì qiú', emoji: '🎈', confusable: 'q 和 p：q 像数字9，脑袋朝左' },
  { symbol: 'x', group: 'initial', audioId: 'py_init_x', readChar: '希', rhyme: '一个大叉 x x x，切西瓜', exampleWord: '西瓜', examplePinyin: 'xī guā', emoji: '🍉' },
  { symbol: 'zh', group: 'initial', audioId: 'py_init_zh', readChar: '知', rhyme: '织毛衣 zh zh zh（翘舌音）', exampleWord: '竹子', examplePinyin: 'zhú zi', emoji: '🎋', confusable: '翘舌音 zh vs 平舌音 z' },
  { symbol: 'ch', group: 'initial', audioId: 'py_init_ch', readChar: '吃', rhyme: '吃苹果 ch ch ch（翘舌音）', exampleWord: '房车', examplePinyin: 'fáng chē', emoji: '🚐', confusable: '翘舌音 ch vs 平舌音 c' },
  { symbol: 'sh', group: 'initial', audioId: 'py_init_sh', readChar: '诗', rhyme: '小狮子 sh sh sh（翘舌音）', exampleWord: '书本', examplePinyin: 'shū běn', emoji: '📖', confusable: '翘舌音 sh vs 平舌音 s' },
  { symbol: 'r', group: 'initial', audioId: 'py_init_r', readChar: '日', rhyme: '一轮红日 r r r（翘舌音）', exampleWord: '日出', examplePinyin: 'rì chū', emoji: '🌅' },
  { symbol: 'z', group: 'initial', audioId: 'py_init_z', readChar: '资', rhyme: '像个2字 z z z，写汉字（平舌）', exampleWord: '自己', examplePinyin: 'zì jǐ', emoji: '✍️', confusable: '平舌音 z vs 翘舌音 zh' },
  { symbol: 'c', group: 'initial', audioId: 'py_init_c', readChar: '雌', rhyme: '半个圆圈 c c c，小刺猬（平舌）', exampleWord: '草莓', examplePinyin: 'cǎo méi', emoji: '🍓', confusable: '平舌音 c vs 翘舌音 ch' },
  { symbol: 's', group: 'initial', audioId: 'py_init_s', readChar: '思', rhyme: '蚕儿吐丝 s s s（平舌）', exampleWord: '森林', examplePinyin: 'sēn lín', emoji: '🌲', confusable: '平舌音 s vs 翘舌音 sh' },
  { symbol: 'y', group: 'initial', audioId: 'py_init_y', readChar: '衣', rhyme: '树杈形状 y y y，大衣裳', exampleWord: '月亮', examplePinyin: 'yuè liang', emoji: '🌙' },
  { symbol: 'w', group: 'initial', audioId: 'py_init_w', readChar: '乌', rhyme: '屋顶形状 w w w，小乌鸦', exampleWord: '蜗牛', examplePinyin: 'wō niú', emoji: '🐌' },

  // === 6 单韵母 ===
  { symbol: 'a', group: 'single_final', audioId: 'py_fin_a', readChar: '啊', rhyme: '张大嘴巴 a a a', exampleWord: '阿姨', examplePinyin: 'ā yí', emoji: '👩' },
  { symbol: 'o', group: 'single_final', audioId: 'py_fin_o', readChar: '喔', rhyme: '圆圆嘴巴 o o o，公鸡啼', exampleWord: '公鸡喔喔', examplePinyin: 'wō wō', emoji: '🐓' },
  { symbol: 'e', group: 'single_final', audioId: 'py_fin_e', readChar: '鹅', rhyme: '扁扁嘴巴 e e e，大白鹅', exampleWord: '白鹅', examplePinyin: 'bái é', emoji: '🦢' },
  { symbol: 'i', group: 'single_final', audioId: 'py_fin_i', readChar: '衣', rhyme: '牙齿对齐 i i i，穿新衣', exampleWord: '衣服', examplePinyin: 'yī fu', emoji: '👕' },
  { symbol: 'u', group: 'single_final', audioId: 'py_fin_u', readChar: '乌', rhyme: '嘴巴突出 u u u，小乌龟', exampleWord: '乌龟', examplePinyin: 'wū guī', emoji: '🐢' },
  { symbol: 'ü', group: 'single_final', audioId: 'py_fin_v', readChar: '迂', rhyme: '小鱼吐泡 ü ü ü（见jqx摘墨镜）', exampleWord: '小鱼', examplePinyin: 'xiǎo yú', emoji: '🐟' },

  // === 9 复韵母 ===
  { symbol: 'ai', group: 'compound_final', audioId: 'py_fin_ai', readChar: '哀', rhyme: '姐弟挨着 ai ai ai', exampleWord: '爱心', examplePinyin: 'ài xīn', emoji: '❤️' },
  { symbol: 'ei', group: 'compound_final', audioId: 'py_fin_ei', readChar: '诶', rhyme: '用力砍柴 ei ei ei', exampleWord: '水杯', examplePinyin: 'shuǐ bēi', emoji: '🥤', confusable: 'ei 和 ie：e 在前读 ei，i 在前读 ie' },
  { symbol: 'ui', group: 'compound_final', audioId: 'py_fin_ui', readChar: '威', rhyme: '戴上围巾 ui ui ui', exampleWord: '流水', examplePinyin: 'liú shuǐ', emoji: '💧', confusable: 'ui 和 iu：标调总是标在后一个字母上！' },
  { symbol: 'ao', group: 'compound_final', audioId: 'py_fin_ao', readChar: '熬', rhyme: '厚厚棉袄 ao ao ao', exampleWord: '小猫', examplePinyin: 'xiǎo māo', emoji: '🐱' },
  { symbol: 'ou', group: 'compound_final', audioId: 'py_fin_ou', readChar: '欧', rhyme: '白白莲藕 ou ou ou', exampleWord: '海鸥', examplePinyin: 'hǎi ōu', emoji: '🕊️' },
  { symbol: 'iu', group: 'compound_final', audioId: 'py_fin_iu', readChar: '优', rhyme: '游泳健将 iu iu iu', exampleWord: '皮球', examplePinyin: 'pí qiú', emoji: '⚽', confusable: 'iu 和 ui：i 在前是 iu（优）' },
  { symbol: 'ie', group: 'compound_final', audioId: 'py_fin_ie', readChar: '耶', rhyme: '一片树叶 ie ie ie', exampleWord: '树叶', examplePinyin: 'shù yè', emoji: '🍃', confusable: 'ie 和 ei：i 在前是 ie（耶）' },
  { symbol: 'üe', group: 'compound_final', audioId: 'py_fin_ve', readChar: '约', rhyme: '弯弯月亮 üe üe üe', exampleWord: '月亮', examplePinyin: 'yuè liang', emoji: '🌙' },
  { symbol: 'er', group: 'compound_final', audioId: 'py_fin_er', readChar: '儿', rhyme: '两只耳朵 er er er（特殊卷舌）', exampleWord: '耳朵', examplePinyin: 'ěr duo', emoji: '👂' },

  // === 5 前鼻韵母 ===
  { symbol: 'an', group: 'nasal_front', audioId: 'py_fin_an', readChar: '安', rhyme: '天安门 an an an（前鼻音）', exampleWord: '大山', examplePinyin: 'dà shān', emoji: '🏔️', confusable: '前鼻音 an vs 后鼻音 ang' },
  { symbol: 'en', group: 'nasal_front', audioId: 'py_fin_en', readChar: '恩', rhyme: '摁门铃 en en en（前鼻音）', exampleWord: '大门', examplePinyin: 'dà mén', emoji: '🚪', confusable: '前鼻音 en vs 后鼻音 eng' },
  { symbol: 'in', group: 'nasal_front', audioId: 'py_fin_in', readChar: '因', rhyme: '树荫下 in in in（前鼻音）', exampleWord: '树林', examplePinyin: 'shù lín', emoji: '🌲', confusable: '前鼻音 in vs 后鼻音 ing' },
  { symbol: 'un', group: 'nasal_front', audioId: 'py_fin_un', readChar: '温', rhyme: '暖温水 un un un（前鼻音）', exampleWord: '春天', examplePinyin: 'chūn tiān', emoji: '🌷' },
  { symbol: 'ün', group: 'nasal_front', audioId: 'py_fin_vn', readChar: '晕', rhyme: '白云飘 ün ün ün（前鼻音）', exampleWord: '白云', examplePinyin: 'bái yún', emoji: '☁️' },

  // === 4 后鼻韵母 ===
  { symbol: 'ang', group: 'nasal_back', audioId: 'py_fin_ang', readChar: '昂', rhyme: '羊角弯弯 ang ang ang（后鼻音）', exampleWord: '房车', examplePinyin: 'fáng chē', emoji: '🚐', confusable: '后鼻音 ang 嘴巴张大、鼻腔共鸣' },
  { symbol: 'eng', group: 'nasal_back', audioId: 'py_fin_eng', readChar: '哼', rhyme: '台灯亮 eng eng eng（后鼻音）', exampleWord: '风筝', examplePinyin: 'fēng zheng', emoji: '🪁', confusable: '后鼻音 eng vs 前鼻音 en' },
  { symbol: 'ing', group: 'nasal_back', audioId: 'py_fin_ing', readChar: '英', rhyme: '老鹰飞 ing ing ing（后鼻音）', exampleWord: '星星', examplePinyin: 'xīng xing', emoji: '⭐', confusable: '后鼻音 ing vs 前鼻音 in' },
  { symbol: 'ong', group: 'nasal_back', audioId: 'py_fin_ong', readChar: '翁', rhyme: '小闹钟 ong ong ong（后鼻音）', exampleWord: '彩虹', examplePinyin: 'cǎi hóng', emoji: '🌈' },

  // === 16 整体认读音节（直接读，不用拼！） ===
  { symbol: 'zhi', group: 'whole', audioId: 'py_wh_zhi', readChar: '知', rhyme: '整体认读不用拼：织毛衣 zhi', exampleWord: '知道', examplePinyin: 'zhī dào', emoji: '💡' },
  { symbol: 'chi', group: 'whole', audioId: 'py_wh_chi', readChar: '吃', rhyme: '整体认读不用拼：吃水果 chi', exampleWord: '吃饭', examplePinyin: 'chī fàn', emoji: '🍚' },
  { symbol: 'shi', group: 'whole', audioId: 'py_wh_shi', readChar: '诗', rhyme: '整体认读不用拼：小狮子 shi', exampleWord: '狮子', examplePinyin: 'shī zi', emoji: '🦁' },
  { symbol: 'ri', group: 'whole', audioId: 'py_wh_ri', readChar: '日', rhyme: '整体认读不用拼：红日升 ri', exampleWord: '日记', examplePinyin: 'rì jì', emoji: '📓' },
  { symbol: 'zi', group: 'whole', audioId: 'py_wh_zi', readChar: '资', rhyme: '整体认读不用拼：写汉字 zi', exampleWord: '字母', examplePinyin: 'zì mǔ', emoji: '🔤' },
  { symbol: 'ci', group: 'whole', audioId: 'py_wh_ci', readChar: '雌', rhyme: '整体认读不用拼：小刺猬 ci', exampleWord: '刺猬', examplePinyin: 'cì wei', emoji: '🦔' },
  { symbol: 'si', group: 'whole', audioId: 'py_wh_si', readChar: '思', rhyme: '整体认读不用拼：吐蚕丝 si', exampleWord: '思考', examplePinyin: 'sī kǎo', emoji: '🤔' },
  { symbol: 'yi', group: 'whole', audioId: 'py_wh_yi', readChar: '衣', rhyme: '整体认读不用拼：穿新衣 yi', exampleWord: '一朵花', examplePinyin: 'yī duǒ huā', emoji: '🌼' },
  { symbol: 'wu', group: 'whole', audioId: 'py_wh_wu', readChar: '乌', rhyme: '整体认读不用拼：小乌鸦 wu', exampleWord: '小屋', examplePinyin: 'xiǎo wū', emoji: '🏡' },
  { symbol: 'yu', group: 'whole', audioId: 'py_wh_yu', readChar: '迂', rhyme: '小鱼见大y擦眼泪：yu', exampleWord: '小鱼', examplePinyin: 'xiǎo yú', emoji: '🐠' },
  { symbol: 'ye', group: 'whole', audioId: 'py_wh_ye', readChar: '耶', rhyme: '整体认读不用拼：绿树叶 ye', exampleWord: '爷爷', examplePinyin: 'yé ye', emoji: '👴' },
  { symbol: 'yue', group: 'whole', audioId: 'py_wh_yue', readChar: '约', rhyme: '整体认读不用拼：圆月亮 yue', exampleWord: '月亮', examplePinyin: 'yuè liang', emoji: '🌕' },
  { symbol: 'yuan', group: 'whole', audioId: 'py_wh_yuan', readChar: '冤', rhyme: '整体认读不用拼：大花园 yuan', exampleWord: '公园', examplePinyin: 'gōng yuán', emoji: '🏞️' },
  { symbol: 'yin', group: 'whole', audioId: 'py_wh_yin', readChar: '因', rhyme: '整体认读不用拼：好音乐 yin', exampleWord: '音乐', examplePinyin: 'yīn yuè', emoji: '🎵' },
  { symbol: 'yun', group: 'whole', audioId: 'py_wh_yun', readChar: '晕', rhyme: '整体认读不用拼：大白云 yun', exampleWord: '白云', examplePinyin: 'bái yún', emoji: '☁️' },
  { symbol: 'ying', group: 'whole', audioId: 'py_wh_ying', readChar: '英', rhyme: '整体认读不用拼：猫头鹰 ying', exampleWord: '英雄', examplePinyin: 'yīng xióng', emoji: '🦸' },
];

// 互动拼音拼读机：精选高频两拼/三拼音节，每个都带真实汉字与四声调！
export const PINYIN_BLENDS: PinyinBlendEntry[] = [
  {
    syllable: 'ba', initial: 'b', final: 'a',
    tones: [
      { marked: 'bā', char: '八', word: '八个', emoji: '8️⃣' },
      { marked: 'bá', char: '拔', word: '拔萝卜', emoji: '🥕' },
      { marked: 'bǎ', char: '把', word: '一把伞', emoji: '☂️' },
      { marked: 'bà', char: '爸', word: '爸爸', emoji: '👨' },
    ],
  },
  {
    syllable: 'ma', initial: 'm', final: 'a',
    tones: [
      { marked: 'mā', char: '妈', word: '妈妈', emoji: '👩' },
      { marked: 'má', char: '麻', word: '芝麻', emoji: '🌰' },
      { marked: 'mǎ', char: '马', word: '小马', emoji: '🐴' },
      { marked: 'mà', char: '骂', word: '不骂人', emoji: '🤫' },
    ],
  },
  {
    syllable: 'da', initial: 'd', final: 'a',
    tones: [
      { marked: 'dā', char: '搭', word: '搭积木', emoji: '🧱' },
      { marked: 'dá', char: '答', word: '回答', emoji: '🙋' },
      { marked: 'dǎ', char: '打', word: '打鼓', emoji: '🥁' },
      { marked: 'dà', char: '大', word: '大象', emoji: '🐘' },
    ],
  },
  {
    syllable: 'ta', initial: 't', final: 'a',
    tones: [
      { marked: 'tā', char: '她', word: '她真棒', emoji: '👧' },
      null,
      { marked: 'tǎ', char: '塔', word: '宝塔', emoji: '🗼' },
      { marked: 'tà', char: '踏', word: '踏青', emoji: '🌿' },
    ],
  },
  {
    syllable: 'bo', initial: 'b', final: 'o',
    tones: [
      { marked: 'bō', char: '波', word: '波浪', emoji: '🌊' },
      { marked: 'bó', char: '伯', word: '伯伯', emoji: '👨' },
      { marked: 'bǒ', char: '跛', word: '跛脚', emoji: '🦶' },
      { marked: 'bò', char: '薄', word: '薄荷', emoji: '🌱' },
    ],
  },
  {
    syllable: 'po', initial: 'p', final: 'o',
    tones: [
      { marked: 'pō', char: '坡', word: '山坡', emoji: '⛰️' },
      { marked: 'pó', char: '婆', word: '外婆', emoji: '👵' },
      { marked: 'pǒ', char: '叵', word: '心怀叵测', emoji: '🤔' },
      { marked: 'pò', char: '破', word: '破壳', emoji: '🐣' },
    ],
  },
  {
    syllable: 'he', initial: 'h', final: 'e',
    tones: [
      { marked: 'hē', char: '喝', word: '喝水', emoji: '🥤' },
      { marked: 'hé', char: '河', word: '小河', emoji: '🏞️' },
      null,
      { marked: 'hè', char: '贺', word: '祝贺', emoji: '🎉' },
    ],
  },
  {
    syllable: 'che', initial: 'ch', final: 'e',
    tones: [
      { marked: 'chē', char: '车', word: '房车', emoji: '🚐' },
      null,
      { marked: 'chě', char: '扯', word: '拉扯', emoji: '🪢' },
      { marked: 'chè', char: '彻', word: '清澈', emoji: '💧' },
    ],
  },
  {
    syllable: 'mi', initial: 'm', final: 'i',
    tones: [
      { marked: 'mī', char: '咪', word: '小猫咪', emoji: '🐱' },
      { marked: 'mí', char: '迷', word: '迷宫', emoji: '🧩' },
      { marked: 'mǐ', char: '米', word: '米饭', emoji: '🍚' },
      { marked: 'mì', char: '蜜', word: '蜂蜜', emoji: '🍯' },
    ],
  },
  {
    syllable: 'tu', initial: 't', final: 'u',
    tones: [
      { marked: 'tū', char: '秃', word: '光秃秃', emoji: '🪵' },
      { marked: 'tú', char: '图', word: '地图', emoji: '🗺️' },
      { marked: 'tǔ', char: '土', word: '泥土', emoji: '🌱' },
      { marked: 'tù', char: '兔', word: '小兔子', emoji: '🐰' },
    ],
  },
  {
    syllable: 'shu', initial: 'sh', final: 'u',
    tones: [
      { marked: 'shū', char: '书', word: '绘本书', emoji: '📖' },
      { marked: 'shú', char: '熟', word: '苹果熟了', emoji: '🍎' },
      { marked: 'shǔ', char: '鼠', word: '小松鼠', emoji: '🐿️' },
      { marked: 'shù', char: '树', word: '大树', emoji: '🌳' },
    ],
  },
  {
    syllable: 'ju', initial: 'j', final: 'ü',
    uRuleNote: '口诀：小鱼 ü 见到 j q x，有礼貌地摘掉两点墨镜，写作 ju！',
    tones: [
      { marked: 'jū', char: '居', word: '邻居', emoji: '🏘️' },
      { marked: 'jú', char: '菊', word: '菊花', emoji: '🌼' },
      { marked: 'jǔ', char: '举', word: '举手', emoji: '🙋' },
      { marked: 'jù', char: '句', word: '句子', emoji: '💬' },
    ],
  },
  {
    syllable: 'qu', initial: 'q', final: 'ü',
    uRuleNote: '口诀：小鱼 ü 见到 j q x，摘掉两点墨镜，写作 qu！',
    tones: [
      { marked: 'qū', char: '区', word: '营区', emoji: '🏕️' },
      { marked: 'qú', char: '渠', word: '水渠', emoji: '🌊' },
      { marked: 'qǔ', char: '曲', word: '歌曲', emoji: '🎵' },
      { marked: 'qù', char: '去', word: '去旅游', emoji: '🚐' },
    ],
  },
  {
    syllable: 'xu', initial: 'x', final: 'ü',
    uRuleNote: '口诀：小鱼 ü 见到 j q x，摘掉两点墨镜，写作 xu！',
    tones: [
      { marked: 'xū', char: '须', word: '胡须', emoji: '🐱' },
      { marked: 'xú', char: '徐', word: '徐徐清风', emoji: '🍃' },
      { marked: 'xǔ', char: '许', word: '许多', emoji: '✨' },
      { marked: 'xù', char: '续', word: '继续', emoji: '▶️' },
    ],
  },
  {
    syllable: 'lv', initial: 'l', final: 'ü',
    uRuleNote: '注意：n 和 l 后面遇到 ü 不能去点，依然保留两点哦！',
    tones: [
      null,
      { marked: 'lǘ', char: '驴', word: '小毛驴', emoji: '🫏' },
      { marked: 'lǚ', char: '旅', word: '房车旅行', emoji: '🚐' },
      { marked: 'lǜ', char: '绿', word: '绿草地', emoji: '🌿' },
    ],
  },
  {
    syllable: 'hua', initial: 'h', medial: 'u', final: 'a',
    tones: [
      { marked: 'huā', char: '花', word: '花朵', emoji: '🌸' },
      { marked: 'huá', char: '滑', word: '滑滑梯', emoji: '🛝' },
      null,
      { marked: 'huà', char: '画', word: '画画', emoji: '🎨' },
    ],
  },
  {
    syllable: 'gua', initial: 'g', medial: 'u', final: 'a',
    tones: [
      { marked: 'guā', char: '瓜', word: '西瓜', emoji: '🍉' },
      null,
      { marked: 'guǎ', char: '寡', word: '少言寡语', emoji: '🤐' },
      { marked: 'guà', char: '挂', word: '挂灯笼', emoji: '🏮' },
    ],
  },
  {
    syllable: 'jia', initial: 'j', medial: 'i', final: 'a',
    tones: [
      { marked: 'jiā', char: '家', word: '温暖的家', emoji: '🏠' },
      { marked: 'jiá', char: '夹', word: '发夹', emoji: '🎀' },
      { marked: 'jiǎ', char: '甲', word: '甲虫', emoji: '🐞' },
      { marked: 'jià', char: '假', word: '放假啦', emoji: '🎉' },
    ],
  },
  {
    syllable: 'xiao', initial: 'x', medial: 'i', final: 'ao',
    tones: [
      { marked: 'xiāo', char: '消', word: '消防车', emoji: '🚒' },
      null,
      { marked: 'xiǎo', char: '小', word: '小朋友', emoji: '👧' },
      { marked: 'xiào', char: '笑', word: '哈哈笑', emoji: '😄' },
    ],
  },
  {
    syllable: 'shan', initial: 'sh', final: 'an',
    tones: [
      { marked: 'shān', char: '山', word: '大山', emoji: '⛰️' },
      null,
      { marked: 'shǎn', char: '闪', word: '亮闪闪', emoji: '✨' },
      { marked: 'shàn', char: '扇', word: '小扇子', emoji: '🪭' },
    ],
  },
  {
    syllable: 'fang', initial: 'f', final: 'ang',
    tones: [
      { marked: 'fāng', char: '方', word: '正方形', emoji: '🟦' },
      { marked: 'fáng', char: '房', word: '大房车', emoji: '🚐' },
      { marked: 'fǎng', char: '访', word: '拜访', emoji: '👋' },
      { marked: 'fàng', char: '放', word: '放风筝', emoji: '🪁' },
    ],
  },
  {
    syllable: 'xing', initial: 'x', final: 'ing',
    tones: [
      { marked: 'xīng', char: '星', word: '小星星', emoji: '⭐' },
      { marked: 'xíng', char: '行', word: '旅行', emoji: '🧳' },
      { marked: 'xǐng', char: '醒', word: '睡醒了', emoji: '☀️' },
      { marked: 'xìng', char: '幸', word: '幸福', emoji: '❤️' },
    ],
  },
  {
    syllable: 'shui', initial: 'sh', final: 'ui',
    tones: [
      null,
      { marked: 'shuí', char: '谁', word: '你是谁', emoji: '❓' },
      { marked: 'shuǐ', char: '水', word: '水果/喝水', emoji: '💧' },
      { marked: 'shuì', char: '睡', word: '睡觉觉', emoji: '😴' },
    ],
  },
  {
    syllable: 'mao', initial: 'm', final: 'ao',
    tones: [
      { marked: 'māo', char: '猫', word: '小花猫', emoji: '🐱' },
      { marked: 'máo', char: '毛', word: '毛巾', emoji: '🧣' },
      { marked: 'mǎo', char: '卯', word: '卯兔', emoji: '🐰' },
      { marked: 'mào', char: '帽', word: '太阳帽', emoji: '👒' },
    ],
  },
];

// 标调歌 & 声调动画数据
export const TONE_DEMOS = [
  { tone: 1, name: '一声（阴平）', chant: '一声平，汽车平平开', path: 'M 15 35 L 185 35', color: '#3b82f6', examples: [{ marked: 'ā', char: '啊' }, { marked: 'bā', char: '八' }, { marked: 'mā', char: '妈' }, { marked: 'chē', char: '车' }] },
  { tone: 2, name: '二声（阳平）', chant: '二声扬，汽车爬山坡', path: 'M 15 75 L 185 25', color: '#10b981', examples: [{ marked: 'á', char: '嗄' }, { marked: 'bá', char: '拔' }, { marked: 'fáng', char: '房' }, { marked: 'yú', char: '鱼' }] },
  { tone: 3, name: '三声（上声）', chant: '三声拐弯，下坡再上坡', path: 'M 15 48 L 95 82 L 185 30', color: '#f59e0b', examples: [{ marked: 'ǎ', char: '啊' }, { marked: 'mǎ', char: '马' }, { marked: 'shuǐ', char: '水' }, { marked: 'xiǎo', char: '小' }] },
  { tone: 4, name: '四声（去声）', chant: '四声降，汽车滑滑梯', path: 'M 15 22 L 185 82', color: '#ef4444', examples: [{ marked: 'à', char: '啊' }, { marked: 'bà', char: '爸' }, { marked: 'dà', char: '大' }, { marked: 'tù', char: '兔' }] },
];

export const TONE_RULE_CHANT = [
  '有 a 不放过，',
  '没 a 找 o e，',
  'i u 并列标在后，',
  '单个韵母不用说！',
];

export interface PinyinLessonDay {
  day: number;
  title: string;
  subtitle: string;
  emoji: string;
  symbols: string[]; // symbol strings matching PINYIN_SYMBOLS
  parentTip: string; // 给爸爸的1句话启蒙教法
  storyIntro: string; // 念给女儿听的趣味开场故事
  practiceBlends: string[]; // matching PINYIN_BLENDS.syllable
}

// 严格按照小学一年级部编版语文拼音启蒙顺序，为6岁零基础定制的「房车10天拼音启蒙课」
export const PINYIN_10DAY_LESSONS: PinyinLessonDay[] = [
  {
    day: 1,
    title: '第1天：单韵母三姐妹',
    subtitle: 'a · o · e（零基础第一课！）',
    emoji: '🐣',
    symbols: ['a', 'o', 'e'],
    parentTip: '零基础第一天千万别贪多！带她对着镜子练口型：a张大嘴、o圆嘴巴、e扁嘴巴，顺便玩一下声调小汽车。',
    storyIntro: '欢迎坐上拼音小火车！今天车厢里来了三位最爱唱歌的单韵母好朋友：张大嘴巴 a，圆圆嘴巴 o，白鹅唱歌 e！',
    practiceBlends: [],
  },
  {
    day: 2,
    title: '第2天：单韵母小尾巴 + 大y大w',
    subtitle: 'i · u · ü · y · w',
    emoji: '🐟',
    symbols: ['i', 'u', 'ü', 'y', 'w'],
    parentTip: '重点记住 ü 像吐泡泡的小鱼，嘴唇撮圆；大 y 是小 i 的妈妈，大 w 是小 u 的爸爸！',
    storyIntro: '第二站到了！今天认识另外三位单韵母小伙伴 i、u、ü，还有保护它们的大 y 和大 w！',
    practiceBlends: [],
  },
  {
    day: 3,
    title: '第3天：第一次学会拼读！',
    subtitle: '声母 b · p · m · f',
    emoji: '👨',
    symbols: ['b', 'p', 'm', 'f'],
    parentTip: '今天是里程碑！教她“前音轻短后音重，两音相连猛一碰”，用 b+a 拼出“爸爸 bà ba”，她会超级有成就感！',
    storyIntro: '哇！今天认识声母四兄弟 b p m f，它们能和单韵母手拉手碰撞出“爸爸、妈妈”的读音啦！',
    practiceBlends: ['ba', 'ma', 'bo', 'po', 'mi'],
  },
  {
    day: 4,
    title: '第4天：马蹄得得响',
    subtitle: '声母 d · t · n · l',
    emoji: '🐴',
    symbols: ['d', 't', 'n', 'l'],
    parentTip: '重点帮她用小拳头区分 b 和 d：左手竖大拇指像 b（右肚子），右手竖大拇指像 d（左肚子）！',
    storyIntro: '小马跑起来得得得！今天认识 d t n l，还能拼出“大象、小兔子、房车旅行”哦！',
    practiceBlends: ['da', 'ta', 'tu', 'lv'],
  },
  {
    day: 5,
    title: '第5天：三拼音节大魔法',
    subtitle: '声母 g · k · h',
    emoji: '🍉',
    symbols: ['g', 'k', 'h'],
    parentTip: '今天认识“三拼音节”（声轻、介快、韵母响）：像 g-u-ā → guā（西瓜），h-u-ā → huā（花朵）！',
    storyIntro: '白鸽 g、蝌蚪 k、喝水 h 来做客啦！它们还会和中间的小帮手 u 一起变出“西瓜”和“花朵”！',
    practiceBlends: ['he', 'hua', 'gua'],
  },
  {
    day: 6,
    title: '第6天：小鱼摘墨镜魔法！',
    subtitle: '声母 j · q · x',
    emoji: '🕶️',
    symbols: ['j', 'q', 'x'],
    parentTip: '讲个童话记住一年级必考规则：小鱼 ü 很有礼貌，一见到 j q x 就摘掉两点墨镜，写作 ju qu xu（但仍读 ü 的音）！',
    storyIntro: '小鸡 j、气球 q、西瓜 x 是最有礼貌的三位朋友！小鱼 ü 每次遇见它们，都会摘掉墨镜变成 ju、qu、xu！',
    practiceBlends: ['ju', 'qu', 'xu', 'jia', 'xiao'],
  },
  {
    day: 7,
    title: '第7天：平舌音与翘舌音',
    subtitle: 'z c s · zh ch sh r',
    emoji: '🦁',
    symbols: ['z', 'c', 's', 'zh', 'ch', 'sh', 'r'],
    parentTip: '带 h 的 zh ch sh 像戴了翘翘的小椅子，舌尖要轻轻翘起来；没 h 的 z c s 舌头平平放！',
    storyIntro: '看！z c s 搬来一把小椅子 h 坐上去，就变成了翘舌音 zh ch sh，能拼出我们的“房车 chē”和“大树 shù”！',
    practiceBlends: ['che', 'shu', 'shui'],
  },
  {
    day: 8,
    title: '第8天：双胞胎复韵母',
    subtitle: 'ai ei ui · ao ou iu · ie üe er',
    emoji: '🌈',
    symbols: ['ai', 'ei', 'ui', 'ao', 'ou', 'iu', 'ie', 'üe', 'er'],
    parentTip: '复韵母就是两个单韵母滑行连读！记住口诀：嘴巴从第一个字母滑向第二个字母（如 a 滑向 i 就是 ai）。',
    storyIntro: '单韵母好朋友们手拉手组成了双人组合！一起念顺口溜认识复韵母吧，还能拼出小猫咪 māo！',
    practiceBlends: ['mao', 'xiao', 'shui'],
  },
  {
    day: 9,
    title: '第9天：前鼻音与后鼻音',
    subtitle: 'an en in un ün · ang eng ing ong',
    emoji: '⭐',
    symbols: ['an', 'en', 'in', 'un', 'ün', 'ang', 'eng', 'ing', 'ong'],
    parentTip: '摸摸鼻子感受震动！前鼻音(-n)舌尖顶上牙龈收尾；后鼻音(-ng)多一个尾巴 g，嘴巴更大、声音更响亮！',
    storyIntro: '今天认识会哼鼻音的音乐家们！用它们可以拼出房车旅行最美的词：大山 shān、大房车 fáng、小星星 xīng！',
    practiceBlends: ['shan', 'fang', 'xing'],
  },
  {
    day: 10,
    title: '第10天：整体认读大毕业！',
    subtitle: '16 个不用拼直接读的好朋友',
    emoji: '🏆',
    symbols: ['zhi', 'chi', 'shi', 'ri', 'zi', 'ci', 'si', 'yi', 'wu', 'yu', 'ye', 'yue', 'yuan', 'yin', 'yun', 'ying'],
    parentTip: '最后一天轻松复习！整体认读音节就像好朋友粘在一起，不用拼，一眼认出来直接大声读！',
    storyIntro: '恭喜宝贝走到第10天！认识完这群不用拼就能直接读的“整体认读好朋友”，你就是拼音小博士啦！',
    practiceBlends: ['ba', 'fang', 'che', 'xing'],
  },
];

