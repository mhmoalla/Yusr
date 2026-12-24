// کلمه‌هایی که با هم یک معنی می‌دهند یک «ترکیب» می‌شوند: در برنامه با هم پایین
// می‌آیند و یک معنی کامل دارند. چهار راه برای ترکیب‌شدن هست:
//   ۱. چند کلمهٔ پشت سر هم یک معنی مشترک دارند («لا يعلمون» = نمی‌دانند).
//   ۲. مضاف و مضاف‌الیه‌اند («سبيل الله» = راه خداوند).
//   ۳. حرف اضافه یا ظرف با کلمهٔ بعدش است («إلى النور» = به سوی نور).
//   ۴. در phrases.json آمده‌اند؛ معنی آن‌جا جای معنی ساخته‌شده را می‌گیرد.
import { bare } from './rules.mjs'

// اسم‌هایی که در قرآن مضاف می‌شوند. ظرف‌هایی مثل «عند، بين، بعد» در linkKind هستند.
const HEADS = new Set(
  `كل بعض يوم دون سبيل سبل رب عذاب غير أصحب خلق ءايت ءاية ءايىت قوم أهل ءالاء ربوة بني بنوا أمر ءال ابن ابنت ابني ابنتي ملك مليك علم علىم مثل وعد
  إذن خير شر أكثر رسول رسل جنت جنة ذو ذي ذا ذات ذوا ذوي ذواتا ذواتي أول أولوا أولي أولت عقبة عقبى فضل شديد كتب كتاب اسم ابتغاء حدود ذكر نار سبع سبعة متع
  سبحن سبحان حمد سوء دين أجر أولياء ولي أسطير بيوت بيت جزاء جزؤا نعمة نعمت مكان مثقال لقاء عباد عبد عبادة سواء ملة سريع رحمت رحمة امرأت ثواب خزائن
  كلمت كلمة كلم دار ستة غيب اختلف لحم ثلثة ثلث حسن بنات كيد فاطر أبوب باب صرط تنزيل خشية لعنة لعنت ألف وجه هدى إله خطوت حين طعام نصر مائة أنباء نبإ
  نبأ نبؤا عهد حرم عمل تحرير حزب رسلت رسالة قلوب قلب سنة سنت قول حديث ليلة أمول مال صيام مرضات أربعة أربع حق مثوى أرض ظلمت ملكوت زينة زهرة أرحم
  أحسن أكبر جنود مسجد مسجدا شعئر شعائر رزق كدأب دأب أنصار حرث ظن ذائقة عرض أجل لسان شهدة تقدير نبات معشر مهلك مهلكي مهلكوا ذرية ثمنية ثمني تسع تسعة
  ناقة مكر صدور نور أخذ تأويل بطون مطر مطلع مغرب مشرق أيدي أيد يد بيد حكم حذر أشد بديع مقام تصريف دعوة دعاء دعؤا عقدة دفع رءوس رأس جامع حب نساء
  هية شفا ءاناء ءاناي رضون ميرث عزم حظ شنان صيد بلغ دابر بأس مخرج مدخل أرحام ورق لباس تلقاء أعين عين إحدى أحد معجزي ثاني ثالث عدد عدة تفصيل
  غيبت معاذ أضغث روح سنبلت ضيف ثمرت أرذل عطاء إخون إخوة جانب ضعف مجمع زبر أثر ءاثر شجرة شجرت طلوع غروب إقام إيتاء مرج_ قرة قرت محي مقاليد أعداء
  عدو داعي صحف أعجاز معصيت شح أحرص أنبياء صبغة تقلب كحب حاضري حاضرة ألد إخراج كفرة كفرت تربص خطبة أكل وقود قود رأي سميع أولى ملء حج حبل غليظ
  استبدال أمهت فتيت محصنت متخذت متخذي متخذ عابري خشيت ءاذان أماني يتمى اتباع طريق بهيمة محلي أبنؤا أبناء سوءة لومة أهواء إطعام عدل كثرة مصيبة
  مفاتح مفاتيح أسرع غمرت شيطين زخرف ظهر عشر خلئف سم ميثق رجز موهن مخزي أئمة غيظ سقاية عمارة ساعة استغفار صلوت صلوة قدم مبوأ خزي بقيت طرفي
  ريح كيل رحل صواع حمل مقيم مقنعي مخلف شيع أيىم أيام جو جلود أنعم خلل جناح كشف دلوك غسق خيل كلتا جذع جذوع أخت أخو أخا أخي أبا أبي امرأ مشهد أطراف فعل
  صنعة حصب كطي طي زلزلة حرمت تقوى خراج همزت غضب عورت سنا بعض ميقت عزة رثة ورثة شرب منطق واد وادي مهلك صنع فؤاد ؤاد ماء شطي شطإ تنة فتنة مودة أوهن
  أدنى فطرت لصوت صوت أنكر ناكسوا تبرج أزوج دابة سيل أصل صال صالوا صالوا لذائقوا ذائقوا صباح سؤال تخاصم غافر مقت أسبب خزنة صعقة كاشفوا غلي مستقبل
  بطن حمية جهر إدبر إدبار قاب كبئر مقعد أقطار أقطار كهشيم جنى أمثل موقع تصلية عصم تحلة لإحدى ناشئة ثياب نكال كرام نضرة بطش سوط فك رحلة حمالة إيلف كعصف
  ايت لقاي نبإي خلفاء قبلة شفعة رئاء عاء وعاء جهد ظالمي طارد تاركي تاركوا جاعل أقصا هد هدي متم
  جد عرش قاتل ذنوب قبيل ميعاد أثقال ثقال نقض طوع بحر برد حر ملك عقر حرور قصص بشر_`
    .split(/\s+/)
    .filter((h) => !h.endsWith('_')),
)

// نام‌هایی که کسره نمی‌گیرند، و اسم‌هایی که حرکت آخرشان دیده نمی‌شود
const FIXED = new Set(
  'إسرءيل يثرب فرعون إبرهيم إبرهم موسى عيسى مريم داود يعقوب مدين ءادم عمرن جهنم ثمود يوسف مأرب سليمن هرون يحيى مكة إبليس الدنيا الموتى القربى الهدى الأولى القرى التقوى ربي'.split(' '),
)
const NOT_NOUN =
  /^([وف]?(ذلك|ذلكم|كذلك|تلك|هذه|هؤلاء|أولئك|يومئذ|حينئذ|الذي|التي|الذين|من|عن|أن|إن|بل|قل|أو|قد|إذ|إذا|هل|لم|به|بهم|بها|فيه|فيهم|عليه|عليهم|إليه|إليهم|يأت|يغن|يناد|يدع|ادخل|ائت|خذ)|يأ?يها)$/
const TANWIN = /[\u064B-\u064D\u0656\u0657\u065E]/
const letters = (s) => s.replace(/[\u0653\u06D6-\u06DE\u06E0-\u06E4\u06E8-\u06ED\u0640\s]/g, '')

const isHead = (raw) => {
  const form = bare(raw)
  const s = letters(raw)
  if (/^([وف]?[بلك]?ال|[وف]?لل)/.test(form) || TANWIN.test(s.slice(-3))) return false
  const core = form.replace(/^[وف](?=..)/, '')
  // خطاب: «يأهل الكتب»، «يبني ءادم»
  if (/^(وَ)?يَٰ/.test(s)) return /^ي(أهل|بني|أولي|معشر|نساء|أخت|ذا|صحبي)$/.test(core)
  // فعل‌هایی که بی‌اعراب شبیه اسم‌اند: خَلَقَ، عَلَّمَ، وَعَدَ، ...
  if (/^[وف]?َ?(خَلَقَ|عَلَّمَ|عَلِمَ|وَعَدَ|جَعَلَ|أَمَرَ|ذَكَرَ|عَمِلَ|نَصَرَ|كَتَبَ|رَفَعَ|أَخَذَ|دَفَعَ|بَلَغَ|مَلَكَ|فَطَرَ|ظَنَّ|مَكَرَ|فَعَلَ|ذُكِرَ|كَشَفَ|بَلَغَتِ|أَكَلَ)/.test(s)) return false
  if (/ٱخ.?تَلَفَ/.test(s)) return false // «وما اختلف الذين»، نه «اختلاف اليل»
  if (HEADS.has(form) || HEADS.has(core)) return true
  if (/^أُمّ?/.test(s.replace(/^وَ/, '')) && /^أم$/.test(core)) return true
  // حرف جرّ چسبیده: «بإذن الله»، «لرب العلمين»، «كمثل حبة»
  return /^([وف]َ?)?(ب\u0651?\u0650|[لك]\u0651?[\u064E\u0650])/.test(s) && HEADS.has(core.slice(1))
}

const isTail = (raw) => {
  const form = bare(raw)
  const s = letters(raw)
  if (NOT_NOUN.test(form) || form === 'كمثل' || /^[وف]?[بلك]\u0650/.test(s) || /^فَ/.test(s)) return false
  if (/^و/.test(form) && !/^(وجه|ولد|وعد|وكيل|وعاء|واد$)/.test(form)) return false
  if (FIXED.has(form) || /^(ذي|واد|زوجين)$/.test(form)) return true
  if (/^ي/.test(form)) return /^(يوم|يأجوج|يونس|يد)/.test(form) && /[\u0650\u064D\u0656]/.test(s.slice(-4))
  return (
    /\u0650\u0651?[\u06E6\u06E7]?$|[\u064D\u0656]\u0651?$/.test(s) ||
    (/^ٱل/.test(s) && /ينَ$|يۡنِ$/.test(s)) ||
    /\u0650\u0651?(كَ|كُمۡ?|كُمُ|هِۦ?|هِمۡ?|هِمُ|هَا|نَا|هِمَا|كُمَا|هِنَّ|كُنَّ)$/.test(s)
  )
}

// صفت‌هایی که با موصوفشان یک اصطلاح‌اند: «الحياة الدنيا»، «اليوم الآخر»
const isTerm = (a, b) =>
  (/لحيوة$/.test(a) && b === 'الدنيا') ||
  (/ليوم$/.test(a) && b === 'الأخر') ||
  (/لدار$/.test(a) && b === 'الأخرة') ||
  (/صرطا?$/.test(a) && /^(ال)?مستقيما?$/.test(b))

/** آیا این کلمه باید با کلمهٔ بعدش خوانده شود؟ prep حرف اضافه، zarf ظرف، this اسم اشاره */
const linkKind = (raw) => {
  const form = bare(raw)
  const s = letters(raw)
  if (/^[وف]?ل?من$/.test(form)) return /^([وف]َ|لَ)?م\u0651?ِ/.test(s) ? 'prep' : null
  if (/^(([وف]?ل?|أ)(في|إلى|على)|[وف]?عن)$/.test(form)) return 'prep'
  if (/^[وف]?(قبل|بعد)$/.test(form)) return /[\u064E\u0650]$/.test(s) ? 'zarf' : null
  if (/^[وف]?ل?(حتى|مع|عند|بين|تحت|فوق|حول|خلف|وراء|راء|لدى|لدا|لدن|دون)$/.test(form) && !TANWIN.test(s)) return 'zarf'
  if (/^[وف]?[بلك]?(هذا|هذه|ذلك|تلك|تلكما|هؤلاء)$/.test(form)) return 'this'
  return null
}
// ترکیبی که خودش هنوز ناتمام است: «من بعد (= بعد از) + ما»، «من كل (= از هر) + ...»
const openKind = (raw, fa) => {
  const form = bare(raw)
  if (TANWIN.test(letters(raw).slice(-3))) return null // «كلٌّ من عند الله»
  if (/^(كل|أي)$/.test(form) && /(هر|همه)$/.test(fa)) return 'all'
  if (form === 'يدي' || (/^[وف]?(قبل|بعد|دون)$/.test(form) && /از$/.test(fa))) return 'zarf'
  return null
}
const linksTo = (kind, head, raw) => {
  const form = bare(raw)
  if (kind === 'all') return isTail(raw) || /^(ما|من)$/.test(form)
  if (kind === 'prep') return !/^(أن|إن|أنما|لا|لم|إذا?|كيف|أين|متى|أنى|حتى)$/.test(form)
  if (kind === 'this') return /^ال/.test(form) && isTail(raw)
  if (/(قبل|بعد)$/.test(head) && /^(أن|ما)$/.test(form)) return true
  return isTail(raw) || /^(ذلك|ذلكم|هذا|هذه|الذين|الذي|التي|هؤلاء)$/.test(form)
}

// «ما لكم من إله»، «وما من دابة»، «فهل من مدكر»: این «من» فقط نفی را محکم می‌کند.
const NONE_BEFORE =
  /(^| )([وف]?(ما|هل)|وإن|إن)$|(^| )[وف]?(ما|هل) (ل(ه|ها|هم|كم|ك|نا|ي)|عليك|عليكم)( به| بهم| بذلك| منهم)?( (من|في) (دون )?\S+)*$/
const isNone = (before, raw) =>
  NONE_BEFORE.test(before) && (/[\u064D\u0656]\u0651?$/.test(letters(raw)) || /^(أولياء|شركاء|شفعاء)$/.test(bare(raw)))
const noneGloss = (b) => {
  const [, text, note = ''] = /^([^(]*?)(\s*\(.*)?$/.exec(b.replace(/^هیچ /, ''))
  const one = text.split('، ')[0].replace(/^(یاور|سرپرست|شریک|شفیع|دوست)ان$/, '$1')
  const end = /ی$/.test(one) ? '' : /ه$/.test(one) && !SOUNDED_H.test(one) ? '\u200cای' : /[او]$/.test(one) ? 'یی' : 'ی'
  return `هیچ ${one}${end}${note}`
}

/** معنی حرف اضافه یا ظرف به‌اضافهٔ کلمهٔ بعد */
function linkGloss(kind, a, b, headForm, tailForm) {
  const and = /^(و|پس) (?=\S)/.exec(a)?.[0] ?? ''
  a = a.replace(/در ?باره( ی)?$/, 'درباره').replace('سَر', 'سر')
  if (/(قبل|بعد)$/.test(headForm) && /^(أن|ما)$/.test(tailForm)) return `${a.replace(/ از$/, '')} از آنکه`
  if (kind === 'this') return joinGloss(a.replace(/(این|آن)[\s\u200c]?ها$/, '$1'), b)
  if (/من$/.test(headForm) && /از$/.test(a)) {
    // «من بعد موتها»: بعد از مرگش، نه «از بعد از مرگش»
    if (/^(قبل|پیش|بعد|پس) از /.test(b)) return and + b
    if (/^(قبل|بعد)شان$/.test(b)) return and + b.replace('شان', ' از آنان')
    if (/^(قبل|بعد) (?!از$)/.test(b)) return and + b.replace(' ', ' از ')
    if (b === 'بعد') return `${and}بعد از آن`
    if (/^غیر (?!از )/.test(b)) return and + b.replace(/^غیر /, 'غیر از ')
  }
  const last = a.split(' ').pop()
  if (b.startsWith(last + ' ')) return a.slice(0, -last.length) + b
  if (kind === 'zarf' && /(قبل|پیش|بعد|برتر|فروتر|فراتر|بیشتر|بلند\u200c?تر)$/.test(a) && !/(عند|لدى)$/.test(headForm)) a += ' از'
  return joinGloss(a, b)
}

const NUMBER = /(^|\s)(دو|سه|چهار|پنج|شش|هفت|هشت|نه|نُه|ده|صد|هزار)$/
// «ه» آخر این‌ها خوانده می‌شود، پس «ٔ» نمی‌گیرند.
const SOUNDED_H = /(اه|گروه|کوه|شکوه|اندوه|انبوه|شبیه|علیه|توجیه|تنبیه|وجه|(^|\s)(نه|نُه|به|که|سه|ده|چه|ته))$/

/** معنی دو جزء را به فارسیِ روان به هم می‌چسباند؛ توضیح‌های داخل پرانتز آخر می‌آیند. */
export function joinGloss(a, b, headForm, tailForm) {
  const notes = []
  const strip = (s) =>
    s
      .replace(/\s*\(([^)]*)\)$/, (m, n, at) => (at ? (notes.push(m.trim()), '') : m))
      .replace(/^\(([^)]+)\) /, '$1 ')
  let head = strip(a).split('، ')[0]
  let tail = strip(b)
  const every = tailForm && /^[وف]?[بلك]?كل$/.test(headForm)
  const definite = /^ال/.test(tailForm) || /(هم|كم|ها|نا)$/.test(tailForm)

  if (every) head = head.replace(/(همهٔ?|هر)$/, definite ? 'همه' : 'هر')
  if (/^[وف]?بغير$/.test(headForm)) head = head.replace(/به غیر$/, 'بدون')
  if (/^(خداوند|خدا|پروردگار)/.test(tail)) head = head.replace(/ خدا$/, '')

  // فارسی بعد از عدد اسم را مفرد می‌آورد: «هفت آسمان»
  if (NUMBER.test(head)) tail = tail.replace(/^(\S+?)\u200c?ها(ی|یی)?(?=\s|$)/, '$1').replace(/^هزاران/, 'هزار')
  else if (/(^|\s)(ترس|ترسیدن|پیروی|بخشی|بعضی|برخی)$/.test(head) && !/^از /.test(head)) head += ' از'
  else if (/ا$/.test(head) && !/(^|\s)(تا|با)$/.test(head)) head += 'ی'
  else if (/ه$/.test(head) && !SOUNDED_H.test(head)) head += 'ٔ'
  return [`${head} ${tail}`, ...new Set(notes)].join(' ')
}

/**
 * ترکیب‌ها را پیدا می‌کند. کلمهٔ دوم به بعدِ هر ترکیب مقدار سوم 1 می‌گیرد و معنی
 * همهٔ کلمه‌های ترکیب یکی می‌شود.
 * phrases: [{ ar, fa, at?: ['سوره:آیه'], apart?: true }]؛ apart یعنی این‌ها جدا بمانند
 * و whole یعنی این معنی بعد از پیوستن حرف اضافه جایگزین شود (برای «من/في/على ... »).
 */
export function joinPhrases(surah, ayah, words, phrases) {
  const form = words.map((w) => bare(w[0]))
  const placed = (p) => {
    const want = p.ar.split(' ')
    if (p.at && !p.at.includes(`${surah}:${ayah}`)) return []
    return form.flatMap((f, i) => {
      if (want.some((x, k) => k && form[i + k] !== x)) return []
      const and = f === want[0] ? '' : f === 'و' + want[0] ? 'و ' : f === 'ف' + want[0] ? 'پس ' : null
      return and === null ? [] : [{ from: i, to: i + want.length - 1, fa: and + p.fa }]
    })
  }

  const apart = new Set(phrases.filter((p) => p.apart).flatMap((p) => placed(p).map((x) => x.to)))

  const units = []
  words.forEach((w, i) => {
    const last = units[units.length - 1]
    if (last && words[i - 1][1] === w[1] && form[i - 1] !== form[i] && !apart.has(i)) last.to = i
    else units.push({ from: i, to: i, fa: w[1] })
  })

  let joined = [units[0]]
  for (const u of units.slice(1)) {
    const last = joined[joined.length - 1]
    if (!apart.has(u.from) && ((isHead(words[u.from - 1][0]) && (isTail(words[u.from][0]) || /^(الذين|الذي)$/.test(form[u.from]))) || isTerm(form[u.from - 1], form[u.from]))) {
      last.parts = [...(last.parts ?? [{ ...last }]), { ...u }]
      last.to = u.to
    } else joined.push(u)
  }
  // معنی از آخر ساخته می‌شود: «ابتغاء (مرضات (الله))»
  for (const u of joined) if (u.parts)
    u.fa = u.parts.reduceRight((tail, head) => ({
      from: head.from,
      fa: joinGloss(head.fa, tail.fa, form[head.to], form[tail.from]),
    })).fa

  for (const p of phrases.filter((p) => !p.apart && !p.whole)) {
    for (const u of placed(p)) {
      const inside = joined.filter((x) => x.to >= u.from && x.from <= u.to)
      // اگر ترکیب بلندتری همین کلمه‌ها را دارد، فقط مدخلی با «at» آن را عوض می‌کند.
      if (inside.some((x) => x.from < u.from || x.to > u.to) && !p.at) continue
      joined = joined.filter((x) => !inside.includes(x))
      joined.push({ ...u, from: Math.min(u.from, inside[0].from), to: Math.max(u.to, inside.at(-1).to) })
      joined.sort((x, y) => x.from - y.from)
    }
  }

  // از آخر به اول، تا «من بعد ميثقه» هم یک‌تکه شود.
  for (let i = joined.length - 2; i >= 0; i--) {
    const [head, tail] = [joined[i], joined[i + 1]]
    if (apart.has(tail.from)) continue
    const kind = head.from === head.to ? linkKind(words[head.from][0]) ?? openKind(words[head.to][0], head.fa) : openKind(words[head.to][0], head.fa)
    if (!kind || !linksTo(kind, form[head.to], words[tail.from][0])) continue
    const none =
      form[head.from] === 'من' && tail.from === tail.to && isNone(form.slice(0, head.from).join(' '), words[tail.from][0])
    const fa = none ? noneGloss(tail.fa) : linkGloss(kind, head.fa, tail.fa, form[head.to], form[tail.from])
    joined.splice(i, 2, { from: head.from, to: tail.to, fa })
  }
  // معنی‌های دستیِ این ترکیب‌ها
  for (const p of phrases.filter((p) => p.whole))
    for (const u of placed(p)) for (const x of joined) if (x.from === u.from && x.to === u.to) x.fa = u.fa

  let count = 0
  for (const { from, to, fa } of joined) {
    if (to > from) count++
    for (let i = from; i <= to; i++) {
      words[i][1] = fa
      if (i > from) words[i][2] = 1
    }
  }
  return count
}
