/**
 * SoulSketch — 生肖配对引擎
 * 三合、六合、相冲、相刑 + 性格特质 + 五行分析
 */
(function (root, factory) {
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = factory();
  } else {
    root.ChineseZodiac = factory();
  }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  /* ═══════════════════════════════════════════════════════════════════
     生肖数据
     ═══════════════════════════════════════════════════════════════════ */
  const ZODIAC_CN = {
    Rat:    { name: '鼠', emoji: '🐀', element: '水', yinYang: '阳', years: [2020,2008,1996,1984,1972] },
    Ox:     { name: '牛', emoji: '🐂', element: '土', yinYang: '阴', years: [2021,2009,1997,1985,1973] },
    Tiger:  { name: '虎', emoji: '🐅', element: '木', yinYang: '阳', years: [2022,2010,1998,1986,1974] },
    Rabbit: { name: '兔', emoji: '🐇', element: '木', yinYang: '阴', years: [2023,2011,1999,1987,1975] },
    Dragon: { name: '龙', emoji: '🐉', element: '土', yinYang: '阳', years: [2024,2012,2000,1988,1976] },
    Snake:  { name: '蛇', emoji: '🐍', element: '火', yinYang: '阴', years: [2025,2013,2001,1989,1977] },
    Horse:  { name: '马', emoji: '🐴', element: '火', yinYang: '阳', years: [2026,2014,2002,1990,1978] },
    Goat:   { name: '羊', emoji: '🐐', element: '土', yinYang: '阴', years: [2027,2015,2003,1991,1979] },
    Monkey: { name: '猴', emoji: '🐒', element: '金', yinYang: '阳', years: [2028,2016,2004,1992,1980] },
    Rooster:{ name: '鸡', emoji: '🐓', element: '金', yinYang: '阴', years: [2029,2017,2005,1993,1981] },
    Dog:    { name: '狗', emoji: '🐕', element: '土', yinYang: '阳', years: [2030,2018,2006,1994,1982] },
    Pig:    { name: '猪', emoji: '🐖', element: '水', yinYang: '阴', years: [2031,2019,2007,1995,1983] },
  };

  // 按年份查找生肖
  const YEAR_MAP = {};
  Object.entries(ZODIAC_CN).forEach(([key, z]) => {
    z.years.forEach(y => { YEAR_MAP[y] = key; });
  });

  /* ═══════════════════════════════════════════════════════════════════
     关系定义
     ═══════════════════════════════════════════════════════════════════ */

  // 三合局（每组三个生肖，最强贵人组合）
  const SAN_HE = [
    ['Rat',  'Dragon', 'Monkey'],  // 申子辰 水局
    ['Ox',   'Snake',  'Rooster'], // 巳酉丑 金局
    ['Tiger', 'Horse', 'Dog'],     // 寅午戌 火局
    ['Rabbit','Goat',  'Pig'],     // 亥卯未 木局
  ];

  // 六合（两两配对，天作之合）
  const LIU_HE = {
    Rat:    'Ox',
    Ox:     'Rat',
    Tiger:  'Pig',
    Pig:    'Tiger',
    Rabbit: 'Dog',
    Dog:    'Rabbit',
    Dragon: 'Rooster',
    Rooster:'Dragon',
    Snake:  'Monkey',
    Monkey: 'Snake',
    Horse:  'Goat',
    Goat:   'Horse',
  };

  // 六冲（对冲，矛盾最大）
  const LIU_CHONG = {
    Rat:    'Horse',
    Horse:  'Rat',
    Ox:     'Goat',
    Goat:   'Ox',
    Tiger:  'Monkey',
    Monkey: 'Tiger',
    Rabbit: 'Rooster',
    Rooster:'Rabbit',
    Dragon: 'Dog',
    Dog:    'Dragon',
    Snake:  'Pig',
    Pig:    'Snake',
  };

  // 相害
  const XIANG_HAI = {
    Rat:    'Goat',
    Goat:   'Rat',
    Ox:     'Horse',
    Horse:  'Ox',
    Tiger:  'Snake',
    Snake:  'Tiger',
    Rabbit: 'Dragon',
    Dragon: 'Rabbit',
    Monkey: 'Pig',
    Pig:    'Monkey',
    Rooster:'Dog',
    Dog:    'Rooster',
  };

  /* ═══════════════════════════════════════════════════════════════════
     五行相生相克
     ═══════════════════════════════════════════════════════════════════ */
  const WU_XING_SHENG = { // 相生
    '木': '火', '火': '土', '土': '金', '金': '水', '水': '木',
  };
  const WU_XING_KE = { // 相克
    '木': '土', '土': '水', '水': '火', '火': '金', '金': '木',
  };

  /* ═══════════════════════════════════════════════════════════════════
     性格特质池
     ═══════════════════════════════════════════════════════════════════ */
  const TRAITS = {
    Rat:    ['机智灵敏','善于社交','精明能干','适应力强','直觉敏锐'],
    Ox:     ['踏实稳重','勤劳务实','意志坚定','忠诚可靠','有耐心'],
    Tiger:  ['勇敢自信','热情洋溢','有领导力','慷慨大方','行动力强'],
    Rabbit: ['温柔善良','心思细腻','善于交际','品味高雅','机敏灵活'],
    Dragon: ['气场强大','充满活力','志向远大','天赋异禀','自信果敢'],
    Snake:  ['智慧深邃','优雅从容','洞察力强','神秘迷人','有谋略'],
    Horse:  ['自由奔放','热情开朗','行动迅速','乐观积极','独立自主'],
    Goat:   ['温顺体贴','富有同情心','艺术气质','善解人意','追求和谐'],
    Monkey: ['聪明伶俐','幽默风趣','多才多艺','好奇心强','善于变通'],
    Rooster:['精明干练','注重细节','有条不紊','自信坦率','勤奋努力'],
    Dog:    ['忠诚正直','有正义感','值得信赖','务实可靠','保护欲强'],
    Pig:    ['真诚坦率','心地善良','慷慨大方','乐观豁达','享受生活'],
  };

  /* ═══════════════════════════════════════════════════════════════════
     解读文案池
     ═══════════════════════════════════════════════════════════════════ */
  const READING_POOL = {
    sanHe: {
      openers: [
        '{a}与{b}，是命中注定的三合贵人。你们的组合如同天作之合，彼此互补，携手共进。',
        '三合之缘，{a}{b}天生一对。你们之间有一种无需言语的默契，仿佛前世就已相识。',
        '{a}与{b}的三合关系，是十二生肖中最珍贵的缘分之一。你们在一起，万事皆顺。',
      ],
      middles: [
        '{a}的{a_trait}与{b}的{b_trait}完美融合。在你们的关系中，{a}提供方向和动力，{b}提供稳定和支持。这种互补让你们成为彼此最坚实的后盾。',
        '从五行来看，你们同属一个三合局，气场高度协调。{a}的{a_trait}遇上{b}的{b_trait}，会产生1+1>2的化学反应。无论在事业还是感情上，你们都是最佳拍档。',
      ],
      closers: [
        '珍惜这份三合之缘。在人生的旅途中，能遇到一个与你命理如此契合的人，是莫大的幸运。',
        '三合之缘难得，愿你们互相珍惜。当你们并肩前行时，连命运都会为你们让路。',
      ],
    },
    liuHe: {
      openers: [
        '{a}与{b}，是天造地设的六合之配！在所有生肖组合中，你们是最般配的一对。',
        '六合缘分，{a}{b}天生绝配。你们之间有一种天然的吸引力，让人感叹缘分的神奇。',
        '{a}遇{b}，如鱼得水。六合关系是生肖配对中最高级别的和谐，你们的相遇绝非偶然。',
      ],
      middles: [
        '{a}的{a_trait}与{b}的{b_trait}相得益彰。你们在一起时，总能让对方感到被理解和接纳。这种深层次的认同感，是其他人很难给予的。',
        '在五行关系中，你们的能量完美互补。{a}的特质恰好弥补{b}的不足，而{b}的优势正好补全{a}的短板。这种天衣无缝的配合，让你们的关系历久弥新。',
      ],
      closers: [
        '六合之缘，百年难遇。愿你们用一生去经营这份命中注定的美好。',
        '天生一对不是说说而已。你们的六合缘分，是老天给你们最好的礼物。',
      ],
    },
    neutral: {
      openers: [
        '{a}与{b}，虽然不是传统意义上的天作之合，但恰恰因为不同，你们的关系充满了成长的空间。',
        '{a}{b}的组合，是需要用心经营的缘分。没有注定的完美，只有两个人的共同努力。',
        '{a}和{b}在一起，像是一场有趣的冒险。你们来自不同的世界，但正是这种差异让彼此着迷。',
      ],
      middles: [
        '{a}的{a_trait}与{b}的{b_trait}看似不同，但如果能互相理解，这种差异反而会成为你们关系中最有趣的部分。学会欣赏彼此的不同，是你们关系的功课。',
        '从五行来看，{a}属{a_el}，{b}属{b_el}，虽然不属于最佳组合，但也没有明显冲突。关键在于沟通和包容——只要愿意倾听对方，你们就能找到和谐的频率。',
      ],
      closers: [
        '最好的关系不是没有差异，而是在差异中找到平衡。愿你们成为彼此成长路上最好的伙伴。',
        '缘分不在于天定，而在于人为。用心经营，普通组合也能成为神仙眷侣。',
      ],
    },
    liuChong: {
      openers: [
        '{a}与{b}，是六冲之配——这听起来吓人，但别急着下结论。相冲不代表不合适，而是意味着强烈的化学反应。',
        '{a}{b}相冲，是十二生肖中最具张力的组合之一。你们在一起，要么火花四射，要么摩擦不断。',
        '六冲之缘，{a}与{b}的组合注定不平凡。你们之间的关系像过山车——刺激，但需要勇气。',
      ],
      middles: [
        '{a}的{a_trait}与{b}的{b_trait}经常发生碰撞。但正是这种碰撞，让你们都能从对方身上看到自己缺少的东西。相冲的两个人如果能学会包容，反而会成为最了解彼此的人。',
        '五行上，{a}属{a_el}，{b}属{b_el}，存在相克关系。但这不意味着注定失败——相克也能相成。关键是找到平衡点，让对立变成互补。',
      ],
      closers: [
        '相冲之缘需要更多的耐心和智慧。如果你们能做到，这段关系将比任何"天作之合"都更深刻。',
        '最激烈的碰撞，往往锻造最坚固的连接。不怕冲突，怕的是不愿改变。',
      ],
    },
  };

  /* ═══════════════════════════════════════════════════════════════════
     核心函数
     ═══════════════════════════════════════════════════════════════════ */

  function hashStr(s) {
    let h = 0;
    for (let i = 0; i < s.length; i++) h = ((h << 5) - h + s.charCodeAt(i)) | 0;
    return Math.abs(h);
  }
  function seededRand(seed) {
    let s = seed || 1;
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  }
  function pick(arr, seed) { return arr[seed % arr.length]; }

  /**
   * 根据年份获取生肖
   */
  function getZodiacByYear(year) {
    // 生肖以农历年计算，简化版：以立春为界（约2月4日）
    // 这里简化处理，直接用公历年份
    // 鼠年: 2020, 2008, 1996... (year % 12 == 4 → Rat)
    const zodiacOrder = ['Monkey','Rooster','Dog','Pig','Rat','Ox','Tiger','Rabbit','Dragon','Snake','Horse','Goat'];
    return zodiacOrder[year % 12];
  }

  /**
   * 判断两个生肖的关系
   */
  function getRelation(a, b) {
    if (a === b) return { type: 'same', level: 3, label: '同肖' };

    // 三合
    for (const group of SAN_HE) {
      if (group.includes(a) && group.includes(b)) {
        return { type: 'sanHe', level: 5, label: '三合', group };
      }
    }

    // 六合
    if (LIU_HE[a] === b) {
      return { type: 'liuHe', level: 5, label: '六合' };
    }

    // 六冲
    if (LIU_CHONG[a] === b) {
      return { type: 'liuChong', level: 1, label: '六冲' };
    }

    // 相害
    if (XIANG_HAI[a] === b) {
      return { type: 'xiangHai', level: 2, label: '相害' };
    }

    return { type: 'neutral', level: 3, label: '普通' };
  }

  /**
   * 计算兼容性分数 (0-100)
   */
  function calcCompatibility(a, b) {
    const rel = getRelation(a, b);
    const baseScores = {
      sanHe: 92, liuHe: 95, same: 78, neutral: 65, xiangHai: 48, liuChong: 38,
    };
    let score = baseScores[rel.type] || 65;

    // 五行加减分
    const elA = ZODIAC_CN[a]?.element;
    const elB = ZODIAC_CN[b]?.element;
    if (WU_XING_SHENG[elA] === elB || WU_XING_SHENG[elB] === elA) {
      score = Math.min(score + 5, 98); // 相生加分
    } else if (WU_XING_KE[elA] === elB || WU_XING_KE[elB] === elA) {
      score = Math.max(score - 5, 30); // 相克减分
    }

    // 微调随机
    score += Math.floor((seededRand(hashStr(a + b)) - 0.5) * 6);
    return Math.max(30, Math.min(98, score));
  }

  /**
   * 生成配对解读
   */
  function generateReading(a, b, priority) {
    const seed = hashStr(a + b + (priority || ''));
    const rel = getRelation(a, b);
    const aInfo = ZODIAC_CN[a];
    const bInfo = ZODIAC_CN[b];

    // 选择文案池
    let pool;
    if (rel.type === 'sanHe') pool = READING_POOL.sanHe;
    else if (rel.type === 'liuHe') pool = READING_POOL.liuHe;
    else if (rel.type === 'liuChong') pool = READING_POOL.liuChong;
    else pool = READING_POOL.neutral;

    const aTrait = pick(TRAITS[a], seed);
    const bTrait = pick(TRAITS[b], seed + 1);

    function fill(tpl) {
      return tpl
        .replace(/\{a\}/g, aInfo.name)
        .replace(/\{b\}/g, bInfo.name)
        .replace(/\{a_trait\}/g, aTrait)
        .replace(/\{b_trait\}/g, bTrait)
        .replace(/\{a_el\}/g, aInfo.element)
        .replace(/\{b_el\}/g, bInfo.element);
    }

    const opener = fill(pick(pool.openers, seed));
    const middle = fill(pick(pool.middles, seed + 1));
    const closer = fill(pick(pool.closers, seed + 2));

    return [opener, middle, closer].join('\n\n');
  }

  /**
   * 生成特质列表
   */
  function generateTraits(a, b) {
    const seed = hashStr(a + b);
    const pool = [...new Set([...(TRAITS[a] || []), ...(TRAITS[b] || [])])];
    // Shuffle
    const shuffled = pool.slice();
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(seededRand(seed + i) * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return shuffled.slice(0, 5);
  }

  /**
   * 生成恋爱建议
   */
  function generateAdvice(a, b) {
    const rel = getRelation(a, b);
    const elA = ZODIAC_CN[a]?.element;
    const elB = ZODIAC_CN[b]?.element;

    const advices = {
      sanHe: [
        `${ZODIAC_CN[a].name}与${ZODIAC_CN[b].name}三合之缘，信任彼此是你们关系的基石。不要因为太顺利就忽视了经营。`,
        `三合贵人难得，珍惜之余也要保持新鲜感。偶尔的小惊喜能让你们的感情更上一层楼。`,
      ],
      liuHe: [
        `六合天配的你们，沟通是锦上添花的关键。即使再默契，也要把感受说出来。`,
        `${ZODIAC_CN[a].name}${ZODIAC_CN[b].name}六合之缘，记住：最好的关系也需要仪式感。定期约会，保持浪漫。`,
      ],
      liuChong: [
        `相冲不代表不合适，而是需要更多耐心。吵架时先冷静三分钟，再开口说话。`,
        `${ZODIAC_CN[a].name}与${ZODIAC_CN[b].name}相冲之缘，学会在冲突中看到对方的需求，而不是只看到对错。`,
        `相冲的组合最需要"换位思考"这四个字。你站在TA的角度想一想，很多矛盾就不存在了。`,
      ],
      neutral: [
        `${ZODIAC_CN[a].name}和${ZODIAC_CN[b].name}的组合，关键是"求同存异"。找到你们共同的兴趣，差异就不再是问题。`,
        `普通组合也能甜蜜满分——重点是多沟通、多包容、多制造共同回忆。`,
      ],
      xiangHai: [
        `${ZODIAC_CN[a].name}与${ZODIAC_CN[b].name}相害之缘，容易在小事上产生误会。大事化小、小事化了，是你们相处的秘诀。`,
      ],
      same: [
        `${ZODIAC_CN[a].name}与${ZODIAC_CN[b].name}同肖之缘，你们太像了——既是优势也是挑战。注意给彼此足够的独立空间。`,
      ],
    };

    const pool = advices[rel.type] || advices.neutral;
    return pool[Math.floor(Math.random() * pool.length)];
  }

  /**
   * 完整配对分析
   * @param {string} userZodiac - 用户生肖英文 key
   * @param {string} soulZodiac - 伴侣生肖英文 key
   * @param {string} [priority] - 优先级
   * @returns {object}
   */
  function analyze(userZodiac, soulZodiac, priority) {
    const a = userZodiac;
    const b = soulZodiac;
    const rel = getRelation(a, b);
    const score = calcCompatibility(a, b);
    const reading = generateReading(a, b, priority);
    const traits = generateTraits(a, b);
    const advice = generateAdvice(a, b);
    const aInfo = ZODIAC_CN[a];
    const bInfo = ZODIAC_CN[b];

    return {
      compatibility: score,
      reading,
      traits,
      advice,
      relation: rel,
      user: { key: a, name: aInfo.name, emoji: aInfo.emoji, element: aInfo.element },
      soulmate: { key: b, name: bInfo.name, emoji: bInfo.emoji, element: bInfo.element },
      wuxing: {
        sheng: WU_XING_SHENG[aInfo.element] === bInfo.element || WU_XING_SHENG[bInfo.element] === aInfo.element,
        ke: WU_XING_KE[aInfo.element] === bInfo.element || WU_XING_KE[bInfo.element] === aInfo.element,
      },
    };
  }

  /* ═══════════════════════════════════════════════════════════════════
     公开 API
     ═══════════════════════════════════════════════════════════════════ */
  return {
    ZODIAC_CN,
    getZodiacByYear,
    getRelation,
    calcCompatibility,
    analyze,
    generateTraits,
    generateAdvice,
    SAN_HE,
    LIU_HE,
    LIU_CHONG,
  };
});
