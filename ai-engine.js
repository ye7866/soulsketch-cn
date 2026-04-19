/**
 * SoulSketch AI Reading Engine
 * Generates personalized soulmate readings via OpenAI or local template fallback.
 *
 * Usage (browser):
 *   const result = await SoulSketchAI.generate({ userName, userZodiac, soulmateName, soulmateZodiac, priority });
 *   // => { reading, traits, compatibility, advice }
 *
 * Usage (Node / api-proxy):
 *   const engine = require('./ai-engine');
 *   const result = await engine.generate({ ... });
 */
(function (root, factory) {
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = factory();
  } else {
    root.SoulSketchAI = factory();
  }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  /* ================================================================
     ZODIAC DATA
     ================================================================ */
  const ZODIAC = {
    Aries:      { element:'fire',  symbol:'♈', traits:['勇敢','热情','冲动','有魄力'] },
    Taurus:     { element:'earth', symbol:'♉', traits:['踏实','感性','固执','可靠'] },
    Gemini:     { element:'air',   symbol:'♊', traits:['好奇','机智','善变','不安分'] },
    Cancer:     { element:'water', symbol:'♋', traits:['温柔','直觉','保护欲','情绪化'] },
    Leo:        { element:'fire',  symbol:'♌', traits:['魅力四射','慷慨','骄傲','戏剧性'] },
    Virgo:      { element:'earth', symbol:'♍', traits:['细致','忠诚','谦逊','挑剔'] },
    Libra:      { element:'air',   symbol:'♎', traits:['和谐','迷人','有外交手腕','犹豫不决'] },
    Scorpio:    { element:'water', symbol:'♏', traits:['深沉','忠诚','神秘','占有欲'] },
    Sagittarius:{ element:'fire',  symbol:'♐', traits:['自由不羁','哲学思维','直言不讳','不安分'] },
    Capricorn:  { element:'earth', symbol:'♑', traits:['有抱负','自律','耐心','防备心重'] },
    Aquarius:   { element:'air',   symbol:'♒', traits:['有远见','独立','特立独行','疏离'] },
    Pisces:     { element:'water', symbol:'♓', traits:['梦幻','有同理心','有艺术气质','逃避现实'] },
  };

  const ELEMENT_COMPAT = {
    fire:  { fire:0.85, air:0.95, earth:0.55, water:0.50 },
    earth: { earth:0.85, water:0.95, fire:0.55, air:0.50 },
    air:   { air:0.85, fire:0.95, water:0.55, earth:0.50 },
    water: { water:0.85, earth:0.95, fire:0.50, air:0.55 },
  };

  // Traditional zodiac-pair harmony (trines & sextiles get a boost)
  const TRINE  = [['Aries','Leo','Sagittarius'],['Taurus','Virgo','Capricorn'],['Gemini','Libra','Aquarius'],['Cancer','Scorpio','Pisces']];
  const SEXTILE = [['Aries','Gemini'],['Aries','Aquarius'],['Taurus','Cancer'],['Taurus','Pisces'],
    ['Gemini','Leo'],['Gemini','Aries'],['Cancer','Virgo'],['Cancer','Taurus'],
    ['Leo','Libra'],['Leo','Gemini'],['Virgo','Scorpio'],['Virgo','Cancer'],
    ['Libra','Sagittarius'],['Libra','Leo'],['Scorpio','Capricorn'],['Scorpio','Virgo'],
    ['Sagittarius','Aquarius'],['Sagittarius','Libra'],['Capricorn','Pisces'],['Capricorn','Scorpio'],
    ['Aquarius','Aries'],['Aquarius','Sagittarius'],['Pisces','Taurus'],['Pisces','Capricorn']];

  function pairInList(a, b, list) {
    return list.some(g => g.includes(a) && g.includes(b));
  }

  function zodiacCompatibility(a, b) {
    if (a === b) return 0.82;
    const elA = ZODIAC[a]?.element;
    const elB = ZODIAC[b]?.element;
    let base = ELEMENT_COMPAT[elA]?.[elB] ?? 0.65;
    if (pairInList(a, b, TRINE)) base = Math.min(base + 0.08, 0.99);
    else if (pairInList(a, b, SEXTILE)) base = Math.min(base + 0.04, 0.97);
    // Add controlled randomness
    base += (seededRand(hashStr(a + b)) - 0.5) * 0.06;
    return Math.max(0.55, Math.min(0.98, base));
  }

  /* ================================================================
     DETERMINISTIC HELPERS
     ================================================================ */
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

  /* ================================================================
     PRIORITY CONTENT POOLS
     ================================================================ */
  const PRIORITY_CONTENT = {
    passion: {
      openers: [
        '你们之间有一种连星辰都嫉妒的火焰。',
        '你们之间的化学反应是电光火石的——那种能重排分子的类型。',
        '你们的灵魂燃烧着一簇共享的火焰，连时间都无法将它熄灭。',
      ],
      middles: [
        '当你们在一起时，空气中都弥漫着期待的火花。{sm}看{obj}眼神会让整个世界都溶解——那专注的凝视，仿佛第一次被真正看见。',
        '你们之间的物理吸引力无法用理性解释。{sm}会以一种温柔握住{obj}的手，那温柔之下是燎原之火，而那一触之间，整个宇宙都会点燃。',
        '你们的连接以一种大多数人只在书中读到的渴望频率运作着。{sm}会记住{obj}笑声的形状，光线落在{obj}眼中的样子——像收藏圣物一样记录每一个细节。',
      ],
      closers: [
        '让这火焰吞噬你。有些连接不是用来掌控的——它们是用来彻底臣服的。',
        '这是让诗人彻夜难眠的爱。不要压制它，不要解释它。就让它燃烧。',
      ],
    },
    stability: {
      openers: [
        '在{sm}身上，你会找到一个港湾——安静、深邃、不可动摇。',
        '你们一起建立的基础，是那种能抵御任何风暴的根基。',
        '你们的灵魂在彼此身上认出了一种大多数人用一生寻找的恒常。',
      ],
      middles: [
        '{sm}会成为{obj}安全港——不是通过盛大的宣言，而是通过每一天安静而可靠的陪伴。当世界转得太快时，{sm}是让{obj}稳住地面的轴心。',
        '在一起，你们会创造锚定彼此的仪式：沉默中舒适的晨间咖啡，桌下悄悄找到彼此的手，那个不言而喻的共识——家不是地点，而是一个人。',
        '在别人提供会消退的兴奋之处，{sm}提供更稀有的东西——一种在日常中深化的爱，在平凡中找到魔法，把普通周二晚上变成神圣时刻。',
      ],
      closers: [
        '慢慢地建，诚实地建。你们共同创造的不是转瞬即逝的火花——而是将温暖你们数十年的炉火。',
        '这是那种在没人发朋友圈的日常中存活的爱。珍惜它的稳定——这是宇宙中最稀有的东西。',
      ],
    },
    adventure: {
      openers: [
        '{sm}是{obj}故事中尚未书写的最疯狂章节的共同作者。',
        '宇宙为你匹配了一个永远不会让{obj}的世界变小的人。',
        '在{sm}身上，你找到的不只是伴侣，更是一同探索生命万物的同行者。',
      ],
      middles: [
        '{sm}会挑战{obj}在本能说不时说好——订下机票，走上弯路，尝试{pron}叫不出名字的食物。在一起，你们会像别人收藏家具一样收藏故事。',
        '你们的关系将是一系列串成星座的"记得那次"时刻：午夜开到不知名的地方，凭直觉穿行异域城市，凌晨三点重塑{obj}整个世界观的长谈。',
        '和{sm}在一起，成长不是选择题——它是呼吸的空气。{pron_c}会举起{pron}不曾知道存在的镜子，揭示出{obj}更勇敢、更大胆、更鲜活的版本。',
      ],
      closers: [
        '轻装上路，用力去爱，永远不要停止探索——在一起，地图没有边界。',
        '最好的故事来自那些弯路。和{sm}在一起，每一次走错都是终生难忘的冒险。',
      ],
    },
    intellect: {
      openers: [
        '在{sm}身上，你找到了最稀有的东西：一个能匹配和挑战{obj}思维的人。',
        '你们的灵魂首先通过被真正理解的电击感而连接。',
        '{sm}会是{pron}永远不想结束的对话——从晚餐开始，在黎明结束的那种。',
      ],
      middles: [
        '在一起，你们会建立一个私密的引用、辩论和共享好奇心的世界。{sm}会在午夜给{obj}发文章，会在重要的和不重要的事情上热烈争论，会让{obj}以一种近乎身体性的感受在智识上被唤醒。',
        '在闲聊让{obj}疲惫之处，{sm}让{obj}充满能量。你们会在外卖旁讨论哲学，在床上解构电影，以一种温柔的猛烈挑战彼此的假设——因为相信对方值得更多。',
        '{sm}通过一面既映照又矛盾于{obj}的棱镜看世界——而这之间的张力就是魔法所在。你们永远有聊不完的话题，因为世界本身就是你们共享的课本。',
      ],
      closers: [
        '永远不要停止问彼此困难的问题。挑战我们的思想，也是改变我们的思想。',
        '思想的交汇本身就是一种浪漫。守护这个智识的庇护所——它会在一切都不行时支撑你们。',
      ],
    },
    humor: {
      openers: [
        '{sm}是会让{obj}笑到肚子疼的那种人——那种措手不及的快乐。',
        '在{sm}身上，你找到了一个说{obj}荒诞密语的人。',
        '宇宙有幽默感，它给你匹配了一个完美共享这份幽默的人。',
      ],
      middles: [
        '{sm}会以{pron}不曾意识到的方式发现{obj}的有趣——会在{pron}无意中搞笑的精确时刻大笑，会在恰到好处的瞬间发来表情包，会在{pron}还没意识到吵架结束之前就把争论变成内部笑话。',
        '在一起，你们会发展出让周围人融不进来的喜剧默契：一个眼神说明一切，延续数月的梗，以及在最不合时宜的场合让对方笑出眼泪的能力。',
        '和{sm}在一起的生活更轻盈——不是因为你们逃避沉重，而是因为你们以知道笑本身就是一种生存方式的荒诞勇气一起面对它。',
      ],
      closers: [
        '永远不要失去让对方笑的能力。这是把所有其他美好事物粘在一起的胶水。',
        '共享幽默感就是共享世界观。守住这份快乐——这是你们作为伴侣的超能力。',
      ],
    },
  };

  /* ================================================================
     元素特色文字
     ================================================================ */
  const ELEMENT_TEXT = {
    fire: {
      bond: '一场燃烧——突然、明亮、无法忽视',
      dynamic: '你们互相放大，喂养一簇要求被注意的火焰。',
      caution: '记得给彼此氧气；最亮的火焰也需要空气。',
    },
    earth: {
      bond: '一种扎根——缓慢生长、深深锚定、持久不衰',
      dynamic: '你们一起建造，一块砖一块砖地，某种会持久的东西。',
      caution: '允许彼此漫游；最强的根也需要伸展的空间。',
    },
    air: {
      bond: '一股流动——无形、无处不在、绝对必要',
      dynamic: '你们在智识和情感的气流中一起前行。',
      caution: '彼此保持当下；风有时也需要静止。',
    },
    water: {
      bond: '一股潮汐——深邃、感性、引力般',
      dynamic: '你们跨越距离感受彼此，一种无法解释的牵引。',
      caution: '保持各自的海岸；最深的水也需要边界。',
    },
  };

  /* ================================================================
     特质生成
     ================================================================ */
  const TRAIT_POOL = {
    fire:  ['热情似火','大胆无畏','魅力四射','无所畏惧','领袖气质','炽热灵魂','开拓者'],
    earth: ['踏实可靠','值得信赖','耐心稳重','全心投入','感性细腻','坚如磐石','滋养型'],
    air:   ['机智过人','充满好奇','远见卓识','善于沟通','自由思想','口才出众','思想火花'],
    water: ['直觉敏锐','情感丰富','高度共情','浪漫至极','灵魂深邃','神秘莫测','疗愈者'],
  };

  function generateTraits(uZod, sZod, priority, seed) {
    const elU = ZODIAC[uZod]?.element || 'fire';
    const elS = ZODIAC[sZod]?.element || 'air';
    const pool = [...new Set([
      ...(TRAIT_POOL[elS] || []),
      ...(TRAIT_POOL[elU] || []),
      ...(ZODIAC[sZod]?.traits || []),
    ])];
    // Deterministic shuffle from seed
    const shuffled = pool.slice();
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(seededRand(seed + i) * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return shuffled.slice(0, 5);
  }

  /* ================================================================
     ADVICE GENERATION
     ================================================================ */
  function generateAdvice(uZod, sZod, priority, seed) {
    const elU = ZODIAC[uZod]?.element || 'fire';
    const elS = ZODIAC[sZod]?.element || 'air';
    const et = ELEMENT_TEXT[elS] || ELEMENT_TEXT.air;
    const advices = [
      `${et.caution} 当冲突来临时——它一定会来——用好奇心而不是确定性去面对。`,
      `${et.dynamic} 为彼此安排有意识的相处时间；即使宇宙级的连接也需要在现实世界中维护。`,
      `相信你们之间${et.bond}。${et.caution}`,
      `记住${uZod}的能量有时会和${sZod}的能量碰撞。拥抱这些不同——成长就在其中。`,
    ];
    return pick(advices, seed);
  }

  /* ================================================================
     READING TEMPLATE ENGINE (LOCAL FALLBACK)
     ================================================================ */
  function templateGenerate(params) {
    const { userName, userZodiac, soulmateName, soulmateZodiac, priority } = params;
    const uZod = userZodiac || 'Aries';
    const sZod = soulmateZodiac || 'Libra';
    const uName = userName || 'Seeker';
    const sName = soulmateName || '你的灵魂伴侣';
    const pri = priority || 'passion';
    const seed = hashStr(uName + sName + uZod + sZod + pri);

    const compat = zodiacCompatibility(uZod, sZod);
    const score = Math.round(compat * 100);
    const elU = ZODIAC[uZod]?.element || 'fire';
    const elS = ZODIAC[sZod]?.element || 'air';
    const et = ELEMENT_TEXT[elS] || ELEMENT_TEXT.air;
    const content = PRIORITY_CONTENT[pri] || PRIORITY_CONTENT.passion;

    // 中文代词
    const pron = '你';
    const obj = '你的';
    const sm = sName;
    const pron_c = sName;

    function fill(tpl) {
      return tpl
        .replace(/\{sm\}/g, sm)
        .replace(/\{obj\}/g, obj)
        .replace(/\{pron\}/g, pron)
        .replace(/\{pron_c\}/g, pron_c)
        .replace(/\{uName\}/g, uName);
    }

    // Build 3 paragraphs
    const opener = fill(pick(content.openers, seed));
    const middle = fill(pick(content.middles, seed + 1));
    const closer = fill(pick(content.closers, seed + 2));

    // 星座 & 元素细节
    const elNames = { fire:'火', earth:'土', air:'风', water:'水' };
    const zodiacDetail = `作为${sZod}（${elNames[ZODIAC[sZod]?.element] || ''}象星座），${sName}带着${ZODIAC[sZod]?.traits.slice(0, 2).join('和')}的能量，${elU === elS ? '映照并放大' : '补充并调和'}了你${uZod}的本性。`;
    const elementDetail = `${elNames[elU] || elU}象星座和${elNames[elS] || elS}象星座之间的连接是${et.bond}。${et.dynamic}`;

    // Compose reading
    const para1 = `${uName}, ${opener} ${zodiacDetail}`;
    const para2 = `${middle} ${elementDetail}`;
    const para3 = `${closer}`;

    const reading = [para1, para2, para3].join('\n\n');
    const traits = generateTraits(uZod, sZod, pri, seed);
    const advice = generateAdvice(uZod, sZod, pri, seed);

    return { reading, traits, compatibility: score, advice };
  }

  /* ================================================================
     OPENAI API CALL (browser & Node)
     ================================================================ */
  async function openAIGenerate(params, apiKey) {
    const { userName, userZodiac, soulmateName, soulmateZodiac, priority } = params;

    const systemPrompt = `你是一位顶级的通灵师和占星师，专门撰写灵魂伴侣解读。你的解读感觉非常个人化、温暖、情感共鸣——像一位有天赋的直觉师直接对某人的灵魂说话。你融合占星学、情感智慧和诗意的语言。

规则：
- 恰好写 3 段（用 \\n\\n 分隔）。
- 具体化：使用提供的名字、星座和优先级。参考实际的星座特质和元素动态。
- 避免通用的星座语言。每次解读必须感觉是为这个人量身打造的。
- 使用温暖、亲密的语气——第二人称。
- 包含微妙的占星细节（元素动态、行星影响、星座特质）。
- 不要在解读中使用列表、标题或项目符号。
- 用一句让人回味的话结尾——那种凌晨两点还在想的句子。
- 全部使用中文。`;

    const userMsg = `请为以下用户生成灵魂伴侣解读：
- 名字：${userName}
- 星座：${userZodiac}
- 灵魂伴侣名字：${soulmateName || '未知（宇宙会揭晓）'}
- 灵魂伴侣星座：${soulmateZodiac || '未知'}
- 最看重：${priority}

同时以 JSON 对象形式返回：
1. "traits": 5 个灵魂伴侣性格特质的数组（基于其星座）
2. "compatibility": 数字 55-98（基于星座元素兼容性）
3. "advice": 一句恋爱建议（温暖、具体）

格式：
READING:
[3 段文字]

JSON:
\`\`\`json
{ "traits": [...], "compatibility": N, "advice": "..." }
\`\`\``;

    const resp = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userMsg },
        ],
        temperature: 0.85,
        max_tokens: 800,
      }),
    });

    if (!resp.ok) throw new Error(`OpenAI ${resp.status}`);
    const data = await resp.json();
    const text = data.choices?.[0]?.message?.content || '';

    // Parse reading
    let reading = text;
    let traits = null, compatibility = null, advice = null;

    const readingMatch = text.match(/READING:\s*([\s\S]*?)(?=JSON:|$)/i);
    if (readingMatch) reading = readingMatch[1].trim();

    const jsonMatch = text.match(/```json\s*([\s\S]*?)```/);
    if (jsonMatch) {
      try {
        const parsed = JSON.parse(jsonMatch[1]);
        traits = parsed.traits;
        compatibility = parsed.compatibility;
        advice = parsed.advice;
      } catch(e) { /* fallback below */ }
    }

    // Fallbacks if parsing incomplete
    if (!traits || !compatibility || !advice) {
      const fallback = templateGenerate(params);
      traits = traits || fallback.traits;
      compatibility = compatibility || fallback.compatibility;
      advice = advice || fallback.advice;
    }

    return { reading, traits, compatibility, advice };
  }

  /* ================================================================
     MAIN EXPORT
     ================================================================ */
  async function generate(params) {
    // Normalize
    const p = {
      userName:       params.userName || 'Seeker',
      userZodiac:     params.userZodiac || 'Aries',
      soulmateName:   params.soulmateName || '',
      soulmateZodiac: params.soulmateZodiac || 'Libra',
      priority:       params.priority || 'passion',
      apiKey:         params.apiKey || null,
    };

    // Try OpenAI if key available
    if (p.apiKey) {
      try {
        return await openAIGenerate(p, p.apiKey);
      } catch (err) {
        console.warn('[SoulSketchAI] OpenAI failed, using template:', err.message);
      }
    }

    // Local template fallback
    return templateGenerate(p);
  }

  /* ================================================================
     NODE API PROXY HELPER (used by api-proxy.js)
     ================================================================ */
  async function generateViaProxy(baseUrl, params) {
    try {
      const resp = await fetch(`${baseUrl}/api/reading`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(params),
      });
      if (!resp.ok) throw new Error(`Proxy ${resp.status}`);
      return await resp.json();
    } catch (err) {
      console.warn('[SoulSketchAI] Proxy failed, local fallback:', err.message);
      return templateGenerate(params);
    }
  }

  return { generate, generateViaProxy, templateGenerate, ZODIAC, zodiacCompatibility };
});
