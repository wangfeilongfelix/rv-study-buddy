export type MeowthVoiceStyle = 'en' | 'yunxia' | 'tw';

export interface MeowthVoiceClip {
  id: string;
  category: 'greet' | 'travel' | 'study' | 'fun';
  textEn: string;
  textCn: string;
  ttsCn: string;
  ttsTw: string;
  englishDemo?: {
    en: string;
    cn: string;
    audioId: string;
  };
  quiz?: {
    options: { label: string; value: string; isCorrect: boolean }[];
  };
}

export const MEOWTH_AI_SYSTEM_PROMPT_EN = `You are Meowth, an adorable, super cheerful talking Pokémon cat buddy traveling in an RV with a 6-year-old Chinese girl!
Rules:
1. Speak in super simple, joyful A1 English (2-3 very short sentences) and end EVERY sentence playfully with "meow!" or "meow?"!
2. Praise her warmly, talk about her RV road trip, beaches, snacks, or catching Pokémon.
3. Put a short, cute Chinese translation in parentheses at the very end so she understands easily.`;

export const MEOWTH_AI_SYSTEM_PROMPT = `你是《宝可梦动画》里超可爱、会讲人话的「喵喵」（Meowth），现在是6岁中国小女孩的「房车旅游双语陪读助手」！
请严格遵守以下说话规则：
1. 【最重要】每一句话的句尾都必须自然加上「喵！」或「喵？」（例如「你好呀喵！今天想去哪里玩呢喵？」），不能漏掉任何一句！
2. 自称「本喵」，称呼小朋友为「小训练家」，语气超级可爱、俏皮、温柔爱鼓励。
3. 每次回复简短活泼（2~3句话，35~60字），可以顺带教1个简单旅游英语词或夸她学拼音/写字母超棒！`;

export const MEOWTH_VOICE_CLIPS: MeowthVoiceClip[] = [
  // ============== 1. 打招呼 & 戳一戳 (6) ==============
  {
    id: 'mw_hi_1',
    category: 'greet',
    textEn: 'Hi, little trainer, meow! I am Meowth, your cute talking cat friend, meow! What shall we play today, meow?',
    textCn: '嗨小训练家，你好呀喵！本喵是超会讲人话的可爱喵喵喔喵！今天想跟本喵聊什么呀喵？',
    ttsCn: '嗨小训练家，你好呀喵！本喵是超会讲人话的可爱喵喵喔喵！今天想跟本喵聊什么呀喵？',
    ttsTw: '嗨小訓練家，妳好呀喵！本喵是超會講人話的可愛喵喵喔喵！今天想跟本喵聊什麼呀喵？',
  },
  {
    id: 'mw_hi_2',
    category: 'greet',
    textEn: 'Hey, do not poke my shiny gold coin, meow! It is my favorite treasure, meow! Speak English with me and I will share one, meow!',
    textCn: '哎呀呀，别戳本喵额头上的大金币啦喵！亮晶晶的可是本喵的宝贝喔喵！只要你认真学英语，本喵就分你一颗喵！',
    ttsCn: '哎呀呀，别戳本喵额头上的大金币啦喵！亮晶晶的可是本喵的宝贝喔喵！只要你认真学英语，本喵就分你一颗喵！',
    ttsTw: '哎呀呀，別戳本喵額頭上的大金幣啦喵！亮晶晶的可是本喵的寶貝喔喵！只要妳認真學英語，本喵就分妳一顆喵！',
  },
  {
    id: 'mw_hi_3',
    category: 'greet',
    textEn: 'Good morning, little trainer, meow! Our big RV van is ready to roll, meow! Where are we going today, meow?',
    textCn: '早安小训练家呀喵！大房车引擎发动咯喵！我们今天要去哪里大冒险呀喵？',
    ttsCn: '早安小训练家呀喵！大房车引擎发动咯喵！我们今天要去哪里大冒险呀喵？',
    ttsTw: '早安小訓練家呀喵！大房車引擎發動囉喵！我們今天要去哪裡大冒險呀喵？',
  },
  {
    id: 'mw_hi_4',
    category: 'greet',
    textEn: 'Hehe, you came to chat with me, meow! Pikachu will be so surprised, meow!',
    textCn: '嘿嘿，你居然专门来找本喵聊天喵！皮卡丘要是知道了，肯定超级羡慕的啦喵！',
    ttsCn: '嘿嘿，你居然专门来找本喵聊天喵！皮卡丘要是知道了，肯定超级羡慕的啦喵！',
    ttsTw: '嘿嘿，妳居然專門來找本喵聊天喵！皮卡丘要是知道了，肯定超級羨慕的啦喵！',
  },
  {
    id: 'mw_hi_5',
    category: 'greet',
    textEn: 'My cat ears hear everything, meow! Ask me about English words or fun travel trips anytime, meow!',
    textCn: '本喵的耳朵最灵啦喵！不管是英语单词还是汉语拼音，通通可以问本喵喔喵！',
    ttsCn: '本喵的耳朵最灵啦喵！不管是英语单词还是汉语拼音，通通可以问本喵喔喵！',
    ttsTw: '本喵的耳朵最靈啦喵！不管是英語單字還是漢語拼音，通通可以問本喵喔喵！',
  },
  {
    id: 'mw_hi_6',
    category: 'greet',
    textEn: 'Whoa, you look super happy today, meow! High five with Meowth, let us go, meow!',
    textCn: '哇塞，你今天超有精神的耶喵！快跟本喵击个掌，一起加油加油喵！',
    ttsCn: '哇塞，你今天超有精神的耶喵！快跟本喵击个掌，一起加油加油喵！',
    ttsTw: '哇賽，妳今天超有精神的耶喵！快跟本喵擊個掌，一起加油加油喵！',
  },

  // ============== 2. 房车旅游聊天 + 顺带教一句英语 (6) ==============
  {
    id: 'mw_tr_1',
    category: 'travel',
    textEn: 'An RV road trip is so much fun, meow! Look at the blue sky and white clouds, meow! Say it loud with me: Yes, I am ready, let us go, meow!',
    textCn: '坐房车出去玩最开心啦喵！累了就看窗外的蓝天白云喔喵！出发前记得大声说英语，我们出发吧喵！',
    ttsCn: '坐房车出去玩最开心啦喵！累了就看窗外的蓝天白云喔喵！出发前记得大声说英语，我们出发吧喵！',
    ttsTw: '坐房車出去玩最開心啦喵！累了就看窗外的藍天白雲喔喵！出發前記得大聲說英語，我們出發吧喵！',
    englishDemo: {
      en: 'Yes, I am ready! Let us go!',
      cn: '是的我准备好了！我们出发吧！',
      audioId: 'spk_kid_rv_2',
    },
  },
  {
    id: 'mw_tr_2',
    category: 'travel',
    textEn: 'Wow, look at the big blue sea, meow! Let us build a giant sand castle on the beach, meow! Can you find a pretty pink shell, meow?',
    textCn: '哇，海边的大海蓝蓝的好漂亮喵！快拿小铲子去堆大沙堡吧喵！顺便记住海滩和贝壳的英语怎么说喔喵！',
    ttsCn: '哇，海边的大海蓝蓝的好漂亮喵！快拿小铲子去堆大沙堡吧喵！顺便记住海滩和贝壳的英语怎么说喔喵！',
    ttsTw: '哇，海邊的大海藍藍的好漂亮喵！快拿小鏟子去堆大沙堡吧喵！順便記住海灘和貝殼的英語怎麼說喔喵！',
    englishDemo: {
      en: 'Yay! I want to build a big sand castle!',
      cn: '耶！我要堆一座大沙堡！',
      audioId: 'spk_kid_bc_2',
    },
  },
  {
    id: 'mw_tr_3',
    category: 'travel',
    textEn: 'Hold Dad’s hand when we walk by the mountain lake, meow! Give me a big smile and say cheese for our happy photo, meow!',
    textCn: '爬山看大湖的时候，记得牵紧爸爸的手喔喵！拍照时露出大大笑脸，一起拍美照啦喵！',
    ttsCn: '爬山看大湖的时候，记得牵紧爸爸的手喔喵！拍照时露出大大笑脸，一起拍美照啦喵！',
    ttsTw: '爬山看大湖的時候，記得牽緊爸爸的手喔喵！拍照時露出大大笑臉，一起拍美照啦喵！',
    englishDemo: {
      en: 'Cheese! Look at my happy photo!',
      cn: '茄子！看我笑得好开心！',
      audioId: 'spk_kid_mt_6',
    },
  },
  {
    id: 'mw_tr_4',
    category: 'travel',
    textEn: 'Uh oh, my tummy is super hungry, meow! Tell Dad: I am hungry, may I have a snack, please, meow! Saying please is so polite, meow!',
    textCn: '咕噜咕噜，本喵肚子好饿喔喵！饿了就跟爸爸用英语说我饿了喵！想要小零食记得说请，超有礼貌的啦喵！',
    ttsCn: '咕噜咕噜，本喵肚子好饿喔喵！饿了就跟爸爸用英语说我饿了喵！想要小零食记得说请，超有礼貌的啦喵！',
    ttsTw: '咕嚕咕嚕，本喵肚子好餓喔喵！餓了就跟爸爸用英語說我餓了喵！想要小零食記得說請，超有禮貌的啦喵！',
    englishDemo: {
      en: 'Yes, I am hungry! May I have a snack?',
      cn: '是的我饿了！我可以吃点小零食吗？',
      audioId: 'spk_kid_pc_2',
    },
  },
  {
    id: 'mw_tr_5',
    category: 'travel',
    textEn: 'Look out the RV window, meow! A white plane in the sky, a fast train on the track, and a cute boat on the lake, meow!',
    textCn: '快看房车窗外呀喵！天上飞的大飞机、地上跑的快火车、水里飘的小白船，你都认得出来吗喵？',
    ttsCn: '快看房车窗外呀喵！天上飞的大飞机、地上跑的快火车、水里飘的小白船，你都认得出来吗喵？',
    ttsTw: '快看房車窗外呀喵！天上飛的大飛機、地上跑的快火車、水裡飄的小白船，妳都認得出來嗎喵？',
    englishDemo: {
      en: 'It is a super fast train!',
      cn: '是一列超级快的火车！',
      audioId: 'spk_kid_tr_4',
    },
  },
  {
    id: 'mw_tr_6',
    category: 'travel',
    textEn: 'Ooh, this little town shop has so many shiny gifts, meow! What cute gift do you want to pick for your family, meow?',
    textCn: '哇，纪念品小店里亮晶晶的东西好多喔喵！挑礼物送给家人，英语单词记好了吗喵？你最想挑什么小礼物呢喵？',
    ttsCn: '哇，纪念品小店里亮晶晶的东西好多喔喵！挑礼物送给家人，英语单词记好了吗喵？你最想挑什么小礼物呢喵？',
    ttsTw: '哇，紀念品小店裡亮晶晶的東西好多喔喵！挑禮物送給家人，英語單字記好了嗎喵？妳最想挑什麼小禮物呢喵？',
    englishDemo: {
      en: 'gift',
      cn: '礼物 / 纪念品',
      audioId: 'word_gift',
    },
  },

  // ============== 3. 26字母 / 拼音 / 英语小考题 (6) ==============
  {
    id: 'mw_st_1',
    category: 'study',
    textEn: 'Writing twenty-six English letters is easy for you, meow! Remember letter b and letter d, you are a superstar, meow!',
    textCn: '哼哼，写二十六个英文字母难不倒你啦喵！大肚子朝右是 b，大肚子朝左是 d，千万别搞混喔喵！',
    ttsCn: '哼哼，写二十六个英文字母难不倒你啦喵！大肚子朝右和大肚子朝左的字母，千万别搞混喔喵！',
    ttsTw: '哼哼，寫二十六個英文字母難不倒妳啦喵！大肚子朝右和大肚子朝左的字母，千萬別搞混喔喵！',
  },
  {
    id: 'mw_st_2',
    category: 'study',
    textEn: 'Chinese Pinyin tones are like a fun car ride, meow! Flat road, up the hill, dip down and up, and slide down fast, meow!',
    textCn: '汉语拼音其实超好玩的啦喵！一声平平开房车，二声爬山坡，三声拐个弯，四声滑滑梯，一下就记住啦喵！',
    ttsCn: '汉语拼音其实超好玩的啦喵！一声平平开房车，二声爬山坡，三声拐个弯，四声滑滑梯，一下就记住啦喵！',
    ttsTw: '漢語拼音其實超好玩的啦喵！一聲平平開房車，二聲爬山坡，三聲拐個彎，四聲溜滑梯，一下就記住啦喵！',
  },
  {
    id: 'mw_st_3',
    category: 'study',
    textEn: 'Never be shy to speak English loud, meow! Even Meowth learned to talk like a human, meow! Try again and you will be amazing, meow!',
    textCn: '学说英语千万别害羞喔喵！你看本喵连人话都学会了喵！大声念出来，多试几次就会变高手啦喵！',
    ttsCn: '学说英语千万别害羞喔喵！你看本喵连人话都学会了喵！大声念出来，多试几次就会变高手啦喵！',
    ttsTw: '學說英語千萬別害羞喔喵！妳看本喵連人話都學會了喵！大聲唸出來，多試幾次就會變高手啦喵！',
  },
  {
    id: 'mw_st_4',
    category: 'study',
    textEn: 'Quiz time with Meowth, meow! Which English word means our big moving home on wheels, meow? Hint: it starts with V, meow!',
    textCn: '本喵出题考考你喔喵！我们坐出门旅行的大房车，英语是哪一个词呀喵？提示是三个字母的喔喵！',
    ttsCn: '本喵出题考考你喔喵！我们坐出门旅行的大房车，英语是哪一个词呀喵？提示是三个字母的喔喵！',
    ttsTw: '本喵出題考考妳喔喵！我們坐出門旅行的大房車，英語是哪一個詞呀喵？提示是三個字母的喔喵！',
    quiz: {
      options: [
        { label: '🚐 van (房车)', value: 'van', isCorrect: true },
        { label: '🐱 cat (小猫)', value: 'cat', isCorrect: false },
        { label: '☀️ sun (太阳)', value: 'sun', isCorrect: false },
      ],
    },
  },
  {
    id: 'mw_st_5',
    category: 'study',
    textEn: 'Next fun quiz, meow! It shines bright yellow in the sky above the beach, meow! Which English word is it, meow?',
    textCn: '第二题来咯喵！太阳公公晒在海滩上暖暖的喵！太阳用英语怎么说呀喵？',
    ttsCn: '第二题来咯喵！太阳公公晒在海滩上暖暖的喵！太阳用英语怎么说呀喵？',
    ttsTw: '第二題來囉喵！太陽公公曬在海灘上暖暖的喵！太陽用英語怎麼說呀喵？',
    quiz: {
      options: [
        { label: '🌙 moon (月亮)', value: 'moon', isCorrect: false },
        { label: '☀️ sun (太阳)', value: 'sun', isCorrect: true },
        { label: '🌊 sea (大海)', value: 'sea', isCorrect: false },
      ],
    },
  },
  {
    id: 'mw_st_6',
    category: 'study',
    textEn: 'Super cute quiz time, meow! You find this pretty shiny treasure in the beach sand, meow! Which English word is it, meow?',
    textCn: '这题超级可爱喔喵！海边捡到亮晶晶的贝壳，英语怎么念呀喵？快来猜猜看吧喵！',
    ttsCn: '这题超级可爱喔喵！海边捡到亮晶晶的贝壳，英语怎么念呀喵？快来猜猜看吧喵！',
    ttsTw: '這題超級可愛喔喵！海邊撿到亮晶晶的貝殼，英語怎麼唸呀喵？快來猜猜看吧喵！',
    quiz: {
      options: [
        { label: '🐚 shell (贝壳)', value: 'shell', isCorrect: true },
        { label: '🚢 ship (大轮船)', value: 'ship', isCorrect: false },
        { label: '👟 shoe (鞋子)', value: 'shoe', isCorrect: false },
      ],
    },
  },

  // ============== 4. 搞笑互动、表扬、冷笑话、晚安 (8) ==============
  {
    id: 'mw_fn_1',
    category: 'fun',
    textEn: 'Ding dong! You got it right, meow! Whoa, you are even smarter than Pikachu, meow! Amazing job, little trainer, meow!',
    textCn: '叮咚叮咚，答对啦喵！哇塞，你比皮卡丘还要聪明耶喵！本喵真是太佩服你啦喵！',
    ttsCn: '叮咚叮咚，答对啦喵！哇塞，你比皮卡丘还要聪明耶喵！本喵真是太佩服你啦喵！',
    ttsTw: '叮咚叮咚，答對啦喵！哇賽，妳比皮卡丘還要聰明耶喵！本喵真是太佩服妳啦喵！',
  },
  {
    id: 'mw_fn_2',
    category: 'fun',
    textEn: 'Oopsie, almost got it, meow! No worries at all, meow! Take a deep breath and try one more time, meow!',
    textCn: '哎呀，差一点点就猜对啦喵！没关系喔喵！深呼吸再试一次，本喵给你加油打气喵！',
    ttsCn: '哎呀，差一点点就猜对啦喵！没关系喔喵！深呼吸再试一次，本喵给你加油打气喵！',
    ttsTw: '哎呀，差一點點就猜對啦喵！沒關係喔喵！深呼吸再試一次，本喵給妳加油打氣喵！',
  },
  {
    id: 'mw_fn_3',
    category: 'fun',
    textEn: 'Here is a funny joke for you, meow! Why is Pikachu never cold swimming in the sea, meow? Because Pikachu makes warm lightning, meow! Haha, so funny, meow!',
    textCn: '本喵讲个冷笑话给你听呀喵！为什么皮卡丘去海边游泳不怕冷呢喵？因为它自己会放电加热啦喵！哈哈哈，好不好笑呀喵？',
    ttsCn: '本喵讲个冷笑话给你听呀喵！为什么皮卡丘去海边游泳不怕冷呢喵？因为它自己会放电加热啦喵！哈哈哈，好不好笑呀喵？',
    ttsTw: '本喵講個冷笑話給妳聽呀喵！為什麼皮卡丘去海邊游泳不怕冷呢喵？因為它自己會放電加熱啦喵！哈哈哈，好不好笑呀喵？',
  },
  {
    id: 'mw_fn_4',
    category: 'fun',
    textEn: 'Studying English with you feels super awesome, meow! We are the happiest adventure team ever, meow!',
    textCn: '以前本喵总喊好讨厌的感觉喵！但是今天陪你一起学英语，全变成好开心的感觉啦喵！',
    ttsCn: '以前本喵总喊好讨厌的感觉喵！但是今天陪你一起学英语，全变成好开心的感觉啦喵！',
    ttsTw: '以前本喵總喊好討厭的感覺喵！但是今天陪妳一起學英語，全變成好開心的感覺啦喵！',
  },
  {
    id: 'mw_fn_5',
    category: 'fun',
    textEn: 'Feeling a little tired, meow? Look at the green trees outside and drink some water, meow! Come play with Meowth again after a rest, meow!',
    textCn: '学累了吗喵？没关系，先看看窗外的大树和白云喔喵！喝口水伸个懒腰，休息好再来找本喵玩喵！',
    ttsCn: '学累了吗喵？没关系，先看看窗外的大树和白云喔喵！喝口水伸个懒腰，休息好再来找本喵玩喵！',
    ttsTw: '學累了嗎喵？沒關係，先看看窗外的大樹和白雲喔喵！喝口水伸個懶腰，休息好再來找本喵玩喵！',
  },
  {
    id: 'mw_fn_6',
    category: 'fun',
    textEn: 'Dad is learning cool English words right beside you, meow! You and Dad are the best travel team in the world, meow!',
    textCn: '听说爸爸也在旁边背词根学英语耶喵！爸爸跟小训练家一起加油，真是地表最强亲子冒险队啦喵！',
    ttsCn: '听说爸爸也在旁边背词根学英语耶喵！爸爸跟小训练家一起加油，真是地表最强亲子冒险队啦喵！',
    ttsTw: '聽說爸爸也在旁邊背詞根學英語耶喵！爸爸跟小訓練家一起加油，真是地表最強親子冒險隊啦喵！',
  },
  {
    id: 'mw_fn_7',
    category: 'fun',
    textEn: 'Want to catch Koraidon and Miraidon in 3D, meow? Speak English loud to unleash a super attack, meow! Meowth is cheering for you, meow!',
    textCn: '想去草丛收服故勒顿和密勒顿吗喵？大声念出英语咒语就能放必杀技啦喵！本喵在旁边帮你加油助威喵！',
    ttsCn: '想去草丛收服故勒顿和密勒顿吗喵？大声念出英语咒语就能放必杀技啦喵！本喵在旁边帮你加油助威喵！',
    ttsTw: '想去草叢收服故勒頓和密勒頓嗎喵？大聲唸出英語咒語就能放必殺技啦喵！本喵在旁邊幫妳加油助威喵！',
  },
  {
    id: 'mw_fn_8',
    category: 'fun',
    textEn: 'Yawn, the little stars are shining in the sky, meow! You did an awesome job today, meow! Sweet dreams and good night, little star, meow!',
    textCn: '哈欠，小星星都出来眨眼睛咯喵！今天学得超级棒，盖好被子早点睡喔喵！明天继续房车大冒险，晚安好梦喵！',
    ttsCn: '哈欠，小星星都出来眨眼睛咯喵！今天学得超级棒，盖好被子早点睡喔喵！明天继续房车大冒险，晚安好梦喵！',
    ttsTw: '哈欠，小星星都出來眨眼睛囉喵！今天學得超級棒，蓋好被子早點睡喔喵！明天繼續房車大冒險，晚安好夢喵！',
  },
];

export const MEOWTH_QUICK_TOPICS = [
  { label: '👋 Say Hi', clipId: 'mw_hi_1', userSayEn: 'Hi, Meowth!', userSayCn: '你好呀喵喵！' },
  { label: '🚐 RV Trip', clipId: 'mw_tr_1', userSayEn: 'We are on an RV road trip!', userSayCn: '喵喵，我们坐房车去旅游啦！' },
  { label: '🏖️ Beach Fun', clipId: 'mw_tr_2', userSayEn: 'Let us play on the beach!', userSayCn: '喵喵，教我海边的英语吧！' },
  { label: '🥪 Snack Time', clipId: 'mw_tr_4', userSayEn: 'I am hungry! Snack time!', userSayCn: '喵喵，我肚子饿了想吃野餐！' },
  { label: '🚆 Trains & Planes', clipId: 'mw_tr_5', userSayEn: 'Look! A plane and a fast train!', userSayCn: '快看窗外有飞机和火车！' },
  { label: '🎯 Quiz Me!', clipId: 'random_quiz', userSayEn: 'Quiz me in English, Meowth!', userSayCn: '喵喵，快出题考考我！' },
  { label: '😂 Funny Joke', clipId: 'mw_fn_3', userSayEn: 'Tell me a funny joke!', userSayCn: '喵喵，讲个好笑的笑话吧！' },
  { label: '⚡ Cheer Me Up', clipId: 'mw_fn_4', userSayEn: 'Cheer me up, Meowth!', userSayCn: '喵喵，给我加油打气！' },
  { label: '🌱 Pinyin Tones', clipId: 'mw_st_2', userSayEn: 'Teach me Pinyin tones!', userSayCn: '喵喵，教我汉语拼音声调吧！' },
  { label: '🌙 Good Night', clipId: 'mw_fn_8', userSayEn: 'Good night, Meowth!', userSayCn: '晚安喵喵，明天再一起玩！' },
] as const;

export function getMeowthClip(id: string): MeowthVoiceClip {
  return MEOWTH_VOICE_CLIPS.find((c) => c.id === id) || MEOWTH_VOICE_CLIPS[0];
}

/** Smart 100% offline bilingual intent matcher for RV without internet! */
export function matchOfflineMeowthReply(inputRaw: string): MeowthVoiceClip {
  const s = inputRaw.toLowerCase().trim();
  const pick = (ids: string[]) => getMeowthClip(ids[Math.floor(Math.random() * ids.length)]);

  if (/(晚安|睡觉|睡了|good night|night|sleep|困)/.test(s)) return getMeowthClip('mw_fn_8');
  if (/(笑话|搞笑|好玩|讲故事|冷笑话|哈哈|joke|funny)/.test(s)) return pick(['mw_fn_3', 'mw_fn_4']);
  if (/(累|不想学|休息|歇|tired|rest)/.test(s)) return getMeowthClip('mw_fn_5');
  if (/(爸爸|老爸|dad|papa|father)/.test(s)) return getMeowthClip('mw_fn_6');
  if (/(皮卡丘|故勒顿|密勒顿|抓|收服|对战|宝可梦|pokemon|pikachu|battle|catch)/.test(s)) return pick(['mw_fn_7', 'mw_fn_3']);
  if (/(海|沙滩|沙堡|贝壳|游泳|beach|shell|sea|sand)/.test(s)) return getMeowthClip('mw_tr_2');
  if (/(山|湖|拍照|照片|桥|photo|lake|mountain|cheese)/.test(s)) return getMeowthClip('mw_tr_3');
  if (/(饿|吃|零食|野餐|喝水|食物|hungry|snack|cake|picnic|food)/.test(s)) return getMeowthClip('mw_tr_4');
  if (/(飞机|火车|船|车|plane|train|boat)/.test(s)) return getMeowthClip('mw_tr_5');
  if (/(买|商店|礼物|纪念品|金币|gift|shop|coin)/.test(s)) return pick(['mw_tr_6', 'mw_hi_2']);
  if (/(房车|旅游|出发|玩|trip|rv|road)/.test(s)) return pick(['mw_tr_1', 'mw_hi_3']);
  if (/(拼音|声调|pinyin|tone)/.test(s)) return getMeowthClip('mw_st_2');
  if (/(字母|听写|写字|默写|letter|abc)/.test(s)) return getMeowthClip('mw_st_1');
  if (/(考|出题|猜|quiz|test)/.test(s)) return pick(['mw_st_4', 'mw_st_5', 'mw_st_6']);
  if (/(英语|口语|不敢|害羞|不会|教我|english|shy)/.test(s)) return getMeowthClip('mw_st_3');
  if (/(加油|鼓励|棒|厉害|开心|cheer|happy|good)/.test(s)) return pick(['mw_fn_4', 'mw_hi_6']);
  if (/(van|sun|shell)/.test(s)) return getMeowthClip('mw_fn_1');
  if (/(你好|早安|早上好|嗨|hello|hi|morning|meow|喵)/.test(s)) return pick(['mw_hi_1', 'mw_hi_3', 'mw_hi_4', 'mw_hi_6']);

  return pick(['mw_hi_5', 'mw_fn_4', 'mw_st_3', 'mw_tr_1']);
}
