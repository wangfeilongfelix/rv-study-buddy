import { LetterItem } from '../types';

export const LETTERS: LetterItem[] = [
  { upper: 'A', lower: 'a', namePron: '/eɪ/', phonics: '/æ/', phonicsTip: '张大嘴巴发 哎~（apple）', word: 'apple', wordCn: '苹果', emoji: '🍎', strokeTip: '大写A：左斜、右斜、中间一横；小写a：半圆加小竖钩' },
  { upper: 'B', lower: 'b', namePron: '/biː/', phonics: '/b/', phonicsTip: '双唇紧闭爆破 啵（bear）', word: 'bear', wordCn: '小熊', emoji: '🐻', confusable: 'b 和 d：b 的大肚子朝右边（先竖再右半圆）', strokeTip: '大写B：一竖加两个右半圆；小写b：高高一竖，右下圆肚子' },
  { upper: 'C', lower: 'c', namePron: '/siː/', phonics: '/k/', phonicsTip: '轻吐气流 咳（cat）', word: 'cat', wordCn: '小猫', emoji: '🐱', strokeTip: '像弯弯的月亮，从右上向左下画大半圆' },
  { upper: 'D', lower: 'd', namePron: '/diː/', phonics: '/d/', phonicsTip: '舌尖轻弹 得（dog）', word: 'dog', wordCn: '小狗', emoji: '🐶', confusable: 'd 和 b：d 的肚子朝左边（先左半圆再高高一竖）', strokeTip: '大写D：一竖加大右半圆；小写d：先画左半圆，再从上画一竖' },
  { upper: 'E', lower: 'e', namePron: '/iː/', phonics: '/e/', phonicsTip: '微笑露齿 诶（egg）', word: 'egg', wordCn: '鸡蛋', emoji: '🥚', strokeTip: '大写E：一竖三横；小写e：中间一横连着画半圆' },
  { upper: 'F', lower: 'f', namePron: '/ef/', phonics: '/f/', phonicsTip: '上牙轻咬下唇 夫（fish）', word: 'fish', wordCn: '小鱼', emoji: '🐟', strokeTip: '大写F：一竖两横；小写f：像拐杖，先弯钩竖下再一短横' },
  { upper: 'G', lower: 'g', namePron: '/dʒiː/', phonics: '/ɡ/', phonicsTip: '喉咙轻震 哥（goat）', word: 'goat', wordCn: '山羊', emoji: '🐐', confusable: 'g 和 q：g 下面有弯弯的小钩钩，像小尾巴', strokeTip: '大写G：画C再往里收一横；小写g：圆圆小脸加向下弯钩' },
  { upper: 'H', lower: 'h', namePron: '/eɪtʃ/', phonics: '/h/', phonicsTip: '哈气保暖 呵（hat）', word: 'hat', wordCn: '帽子', emoji: '🧢', confusable: 'h 和 n：h 有一条高高的烟囱，n 矮矮的', strokeTip: '大写H：两竖中间一横；小写h：高高一竖，右下小拱门' },
  { upper: 'I', lower: 'i', namePron: '/aɪ/', phonics: '/ɪ/', phonicsTip: '短促微张 衣（igloo）', word: 'ice', wordCn: '冰块', emoji: '🧊', confusable: '大写I 和小写l：I 上下可以戴小帽子，l 是一根光秃秃的棍子', strokeTip: '大写I：中间一竖上下横；小写i：短竖头上一点' },
  { upper: 'J', lower: 'j', namePron: '/dʒeɪ/', phonics: '/dʒ/', phonicsTip: '咧嘴轻读 鸡（jam）', word: 'jam', wordCn: '果酱', emoji: '🍓', strokeTip: '大写J：像雨伞柄；小写j：向下伸出弯钩，头顶一点' },
  { upper: 'K', lower: 'k', namePron: '/keɪ/', phonics: '/k/', phonicsTip: '清脆吐气 咳（kite）', word: 'kite', wordCn: '风筝', emoji: '🪁', strokeTip: '大写K：一竖加大张口斜线；小写k：高竖加中格小斜角' },
  { upper: 'L', lower: 'l', namePron: '/el/', phonics: '/l/', phonicsTip: '舌尖顶上牙龈 乐（lion）', word: 'lion', wordCn: '狮子', emoji: '🦁', strokeTip: '大写L：竖折一笔或竖加横；小写l：一根直直高高的小木棒' },
  { upper: 'M', lower: 'm', namePron: '/em/', phonics: '/m/', phonicsTip: '闭唇哼鸣 嗯~（moon）', word: 'moon', wordCn: '月亮', emoji: '🌙', confusable: 'M 和 W：M 是两座尖山峰，W 是倒过来的小波浪', strokeTip: '大写M：竖、斜下、斜上、竖；小写m：一短竖加两道小拱门' },
  { upper: 'N', lower: 'n', namePron: '/en/', phonics: '/n/', phonicsTip: '舌尖顶上腭 呢（nest）', word: 'nest', wordCn: '鸟窝', emoji: '🪺', confusable: 'n 和 u：n 像小门洞开口朝下，u 像小茶杯开口朝上', strokeTip: '大写N：竖、右斜下、竖；小写n：一短竖加一道小拱门' },
  { upper: 'O', lower: 'o', namePron: '/oʊ/', phonics: '/ɒ/', phonicsTip: '嘴巴圆圆 哦（orange）', word: 'orange', wordCn: '橙子', emoji: '🍊', strokeTip: '从顶部逆时针画一个饱满的圆圈' },
  { upper: 'P', lower: 'p', namePron: '/piː/', phonics: '/p/', phonicsTip: '轻吹纸片 泼（pig）', word: 'pig', wordCn: '小猪', emoji: '🐷', confusable: 'p 和 q：p 的小脑袋朝右边，竖向下伸到下格', strokeTip: '大写P：一竖加上右半圆；小写p：向下伸的长竖加右上圆圈' },
  { upper: 'Q', lower: 'q', namePron: '/kjuː/', phonics: '/kw/', phonicsTip: '圆唇快读 阔（queen）', word: 'queen', wordCn: '女王', emoji: '👑', confusable: 'q 和 p：q 的圆脸朝左边，像数字 9！', strokeTip: '大写Q：画O再加右下小斜尾；小写q：先左半圆再直竖向下' },
  { upper: 'R', lower: 'r', namePron: '/ɑːr/', phonics: '/r/', phonicsTip: '舌尖卷起 弱（rabbit）', word: 'rabbit', wordCn: '小兔子', emoji: '🐰', strokeTip: '大写R：写P再伸出一条斜腿；小写r：短竖加右上小豆芽弯' },
  { upper: 'S', lower: 's', namePron: '/es/', phonics: '/s/', phonicsTip: '像小蛇吐信 丝~（sun）', word: 'sun', wordCn: '太阳', emoji: '☀️', strokeTip: '从右上弯向左再弯向右，像扭动的小蛇' },
  { upper: 'T', lower: 't', namePron: '/tiː/', phonics: '/t/', phonicsTip: '舌尖轻爆 特（tiger）', word: 'tiger', wordCn: '老虎', emoji: '🐯', strokeTip: '大写T：先横再中竖；小写t：竖弯钩加短横' },
  { upper: 'U', lower: 'u', namePron: '/juː/', phonics: '/ʌ/', phonicsTip: '自然放松 阿（umbrella）', word: 'umbrella', wordCn: '雨伞', emoji: '☂️', confusable: 'u 和 v：u 底部圆圆像茶杯，v 底部尖尖像剪刀', strokeTip: '大写U：圆底大茶杯；小写u：圆底小茶杯加右侧小竖腿' },
  { upper: 'V', lower: 'v', namePron: '/viː/', phonics: '/v/', phonicsTip: '上牙轻咬下唇震动 呜（van）', word: 'van', wordCn: '房车/面包车', emoji: '🚐', strokeTip: '左斜下、右斜上，底部尖尖的胜利手势' },
  { upper: 'W', lower: 'w', namePron: '/ˈdʌbəl.juː/', phonics: '/w/', phonicsTip: '圆唇滑出 喔（water）', word: 'water', wordCn: '水', emoji: '💧', strokeTip: '两个 V 手拉手，下上、下上' },
  { upper: 'X', lower: 'x', namePron: '/eks/', phonics: '/ks/', phonicsTip: '快读 克丝（fox）', word: 'fox', wordCn: '狐狸', emoji: '🦊', strokeTip: '左上到右下斜线，再右上到左下交叉' },
  { upper: 'Y', lower: 'y', namePron: '/waɪ/', phonics: '/j/', phonicsTip: '像微笑读 耶（yellow）', word: 'yellow', wordCn: '黄色', emoji: '🌟', strokeTip: '大写Y：小V加一竖腿；小写y：斜短线加长斜尾伸到下格' },
  { upper: 'Z', lower: 'z', namePron: '/ziː/', phonics: '/z/', phonicsTip: '蜜蜂嗡嗡 滋~（zebra）', word: 'zebra', wordCn: '斑马', emoji: '🦓', strokeTip: '横、左斜下、再一横，像闪电一样' },
];

export const CONFUSABLE_LETTER_GROUPS = [
  { id: 'bdpq', title: '镜像四兄弟 b d p q', letters: ['b', 'd', 'p', 'q'], tip: 'b右肚子，d左肚子；p右脑袋，q像数字9！' },
  { id: 'mnu', title: '拱门与茶杯 m n u h', letters: ['m', 'n', 'u', 'h'], tip: 'm两扇门，n一扇门，h高烟囱，u是小茶杯' },
  { id: 'uvwy', title: '尖尖与波浪 u v w y', letters: ['u', 'v', 'w', 'y'], tip: 'u圆底，v尖底，w双尖底，y有长尾巴' },
  { id: 'iljt', title: '瘦高个兄弟 i l j t f', letters: ['i', 'l', 'j', 't', 'f'], tip: 'i和j戴小圆帽，f和t有小横杠，l光秃秃' },
];
