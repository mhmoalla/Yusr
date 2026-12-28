import { useLayoutEffect } from 'react'
import { loadQuranFont } from './quran'
import { themes } from './themes'
import './guide.css'

const topics = [
  ['find', 'جست‌وجو', 'M16 10a6 6 0 1 1-12 0 6 6 0 1 1 12 0m-2 5 6 6'],
  ['move', 'ورق زدن', 'M4 12h16m-5-5 5 5-5 5M9 7l-5 5 5 5'],
  ['meaning', 'معنی آیه', 'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14'],
  ['note', 'تفسیر', 'M4 4h16v13H9l-5 4zm4 5h8m-8 4h4'],
  ['context', 'سیر آیه‌ها', 'M9 6h11M9 12h11M9 18h11M4 6h.1M4 12h.1M4 18h.1'],
  ['sound', 'صدا و نمایش', 'M3 9h4l5-4v14l-5-4H3zM15 9q3 3 0 6m3-9q6 6 0 12'],
] as const
/** بخش‌های راهنما؛ topics فهرست بالای آن است. */
export type GuideTopic = (typeof topics)[number][0] | 'topics'

type Motion = 'tap' | 'up' | 'down' | 'right' | 'left'
function Gesture({ motion, label }: { motion: Motion; label: string }) {
  const turn = { tap: 0, right: 0, left: 180, up: -90, down: 90 }[motion]
  return (
    <div className="gesture">
      <svg viewBox="0 0 110 86" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        {/* فلشِ رو به پایین کنار دست است، وگرنه خود دست آن را می‌پوشاند. */}
        <g transform={`${motion === 'down' ? 'translate(-20 2) ' : ''}rotate(${turn} 55 38)`}>
          {motion === 'tap' ? <circle cx="55" cy="38" r="13" opacity=".5" /> :
            <path d="M37 38h38m-9-9 9 9-9 9" strokeDasharray="3 4 3 4 3 4 30" />}
        </g>
        <g transform={motion === 'right' ? 'translate(-23 0)' : motion === 'left' ? 'translate(23 0)' : motion === 'up' ? 'translate(0 11)' : motion === 'down' ? 'translate(6 -8)' : ''}>
          <circle cx="55" cy="38" r="7" stroke="none" fill="currentColor" opacity=".2" />
          <path fill="var(--bg)" d="M52 56V39a3 3 0 0 1 6 0v12q5-4 7 1 5-2 6 2 6-1 6 5v5q0 7-5 10H55L44 61q-3-7 4-5l4 4z"/>
        </g>
      </svg>
      <span>{label}</span>
    </div>
  )
}

/** فقط بالا و پایین می‌رود؛ scrollIntoView گاهی صفحه را به پهلو هم جابه‌جا می‌کرد. */
function goTo(id: string, behavior: ScrollBehavior) {
  const target = document.getElementById(id)
  if (!target) return
  target.focus({ preventScroll: true })
  const top = target.getBoundingClientRect().top + scrollY - parseFloat(getComputedStyle(target).scrollMarginTop)
  scrollTo({ top, behavior })
}

/** topic: بخشی که راهنما از همان‌جا باز می‌شود */
export function Guide({ topic, onClose }: { topic?: string; onClose: () => void }) {
  useLayoutEffect(() => {
    window.scrollTo(0, 0)
    if (topic) goTo(topic, 'instant')
    loadQuranFont().catch(() => {})
  }, [topic])
  const jump = (id: string) => goTo(id, matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth')
  return (
    <main className="guide">
      <header>
        <button type="button" onClick={onClose} aria-label="بازگشت">
          <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 5 7 7-7 7" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"/></svg>
        </button>
        <h1>راهنمای یُسر</h1>
      </header>
      <nav id="topics" tabIndex={-1} aria-label="فهرست راهنما">
        {topics.map(([id, title, path]) => (
          <button type="button" key={id} onClick={() => jump(id)}>
            <svg viewBox="0 0 24 24" width="23" height="23" stroke="currentColor" strokeWidth="1.7" fill="none" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={path} /></svg>
            {title}
          </button>
        ))}
      </nav>
      <section id="find" tabIndex={-1}>
        <h2>چطور آیه‌ای را پیدا کنم؟</h2>
        <p>در کادر جست‌وجو بنویس و روی نتیجه بزن. برای رفتن به یک صفحه، عدد را بنویس و کلید جست‌وجو را بزن.</p>
        <dl>
          <dt>۴۲</dt><dd>اول صفحهٔ ۴۲، بقره ۲۵۳</dd>
          <dt>سوره ۲</dt><dd>سورهٔ بقره</dd>
          <dt>بقره ۲۵۵</dt><dd>آیت‌الکرسی، مثل <bdi dir="ltr">۲:۲۵۵</bdi></dd>
          <dt>جزء ۳۰</dt><dd>اول جزء سی‌ام</dd>
          <dt>ایاک نعبد</dt><dd>عبارت عربی، حتی بدون اعراب</dd>
          <dt>غیبت</dt><dd>آیه‌های مهم آن موضوع؛ «والدین»، «هدف زندگی» و «حضرت یوسف» هم همین‌طور</dd>
          <dt>زیتون</dt><dd>جست‌وجو در معنی آیه‌ها، بخش‌های سوره و پرسش‌ها</dd>
        </dl>
        <small>شماره‌ها مطابق مصحف ۶۰۴ صفحه‌ای مدینه به خط عثمان‌طه است. چیدمان روی گوشی با اندازهٔ صفحه تنظیم می‌شود.</small>
      </section>
      <section id="move" tabIndex={-1}>
        <h2>ورق زدن و ادامهٔ خواندن</h2>
        <div className="guide-demo"><Gesture motion="tap" label="لمس سمت راست، قبلی" /><Gesture motion="tap" label="لمس سمت چپ، بعدی" /></div>
        <p>جای خالیِ سمت چپ را لمس کن تا صفحهٔ بعد بیاید و سمت راست را تا صفحهٔ قبل. لمس وسط ورق نمی‌زند. می‌توانی صفحه را هم بکشی: به راست برای بعدی و به چپ برای قبلی. اگر معنی یا توضیحی باز باشد، لمس اول آن را می‌بندد.</p>
        <p>آیه‌های کوتاه کنار هم در یک صفحه می‌آیند. «…» یعنی آیه ادامه دارد. برای رفتن به آیه‌ای دیگر، نام سوره در بالای صفحه را بزن و شمارهٔ آیه را وارد کن. عدد پایین صفحه، شمارهٔ صفحهٔ همین آیه در مصحف مدینه است.</p>
        <p>سوره که تمام شد، باز هم ورق بزن: اول نام و مشخصات سورهٔ بعد می‌آید و بعد آیهٔ اولش.</p>
        <p>با ورق زدن، جای خواندنت ذخیره می‌شود. دفعهٔ بعد از «ادامهٔ خواندن» زیر جست‌وجو وارد شو. سه جای آخر می‌ماند؛ آن را به راست بکش تا جای قبلی بیاید.</p>
        <p>برای نگه داشتن یک آیه، نام سوره در بالای صفحه را بزن و «نشان کردن» را انتخاب کن. شمارهٔ آیه رنگی می‌شود و در منوی صفحهٔ اول، در «نشان‌شده»، می‌ماند. همان‌جا می‌توانی زیر آیه یک یادداشت کوتاه برای خودت بنویسی. برای برداشتن نشان، همان کار را دوباره انجام بده.</p>
      </section>
      <section id="meaning" tabIndex={-1}>
        <h2>معنی کلمه یا کل آیه</h2>
        <div className="guide-demo"><Gesture motion="tap" label="لمس کلمه" /><Gesture motion="down" label="جای خالی را پایین بکش" /></div>
        <p>روی کلمه بزن تا معنی‌اش را ببینی. گاهی چند کلمه با هم یک معنی دارند. با لمس دوباره، معنی بسته می‌شود.</p>
        <p>همراه معنی بعضی کلمه‌ها، ریشه و نکتهٔ صرف و نحوشان هم پایین آیه می‌آید.</p>
        <p>برای خواندن معنی روان، جای خالی را پایین بکش. اگر چند آیه در صفحه باشد، معنی همه با شماره می‌آید. برای معنی فقط یک آیه، نشان پایان همان آیه را پایین بکش. اگر متن بلند باشد، می‌توانی آن را بالا و پایین ببری.</p>
      </section>
      <section id="note" tabIndex={-1}>
        <h2>تفسیر و شأن نزول</h2>
        <div className="guide-demo">
          <div className="guide-phrase"><span lang="ar">أَنۡعَمۡتَ عَلَيۡهِمۡ</span><i className="dot-explain" /></div>
          <Gesture motion="up" label="عبارت را بالا بکش" />
        </div>
        <p><i className="dot-explain" /> نقطهٔ آبی یعنی توضیح دارد.</p>
        <p><i className="dot-nozul" /> نقطهٔ نارنجی یعنی ماجرای نزول آیه را می‌توانی بخوانی.</p>
        <p><i className="dot-chart" /> نقطهٔ بنفش یعنی عبارت در نمودار یک موضوع است، مثل صبر، توکل یا قیامت. بالا بکش و مثلاً «نمودار صبر» را بزن. بخش‌ها با لمس باز و بسته می‌شوند و از هر آیه می‌توانی به جایش در قرآن بروی. نمودار با یک انگشت جابه‌جا و با دو انگشت بزرگ و کوچک می‌شود.</p>
        <p>بیشتر بالا بکش تا توضیح با نشانی کتاب تمام‌صفحه شود. برای برگشت، پایین بکش یا اطراف متن را لمس کن.</p>
        <p>زیر بعضی توضیح‌ها «آیهٔ مرتبط» هست. مثلاً در حمد، آیهٔ ۷، «أَنْعَمْتَ عَلَيْهِمْ» را بالا بکش. با لمس «آیهٔ مرتبط» می‌بینی چه کسانی نعمت گرفته‌اند. برای برگشت به آیه، اطراف متن را لمس کن یا پایین بکش. «بازگشت به تفسیر» هم توضیح را دوباره می‌آورد.</p>
      </section>
      <section id="context" tabIndex={-1}>
        <h2>این آیه کجای سوره است؟</h2>
        <div className="guide-demo"><div className="gesture guide-info"><b aria-hidden="true">ⓘ</b><span>کنار نام سوره را بزن</span></div><Gesture motion="up" label="جای خالی را بالا بکش" /></div>
        <p>در فهرست، نشان ⓘ کنار سوره را بزن تا موضوع، سیر آیه‌ها و پرسش‌ها را ببینی. هر بخش را لمس کن تا از همان‌جا بخوانی.</p>
        <p>هنگام خواندن، جای خالی را بالا بکش تا ارتباط این آیه با آیات قبلی روشن شود. بیشتر بالا بکش تا بخش‌های کناری را هم ببینی.</p>
      </section>
      <section id="sound" tabIndex={-1}>
        <h2>صدا، رنگ، اندازهٔ نوشته و نصب</h2>
        <div className="guide-demo">{themes.map((t) => <span className="guide-swatch" key={t.id} style={{color:t.ink, background:t.bg}}>{t.name}</span>)}</div>
        <p>در فهرست، از نشان پالت بالا سمت چپ، رنگ دلخواهت را انتخاب کن. اندازهٔ نوشته هم همان‌جاست؛ سه «الف» کوچک تا بزرگ. صدای لمسِ صفحهٔ اول و فهرست‌ها را هم از همان‌جا می‌توانی خاموش کنی.</p>
        <p>داخل سوره، بلندگوی بالا سمت چپ را بزن تا اول تلاوت و بعد ترجمهٔ هر آیه پخش شود. صفحه خودش ورق می‌خورد و پخش ادامه پیدا می‌کند. برای قطع صدا دوباره بزن یا خودت ورق بزن. اگر معنی یا توضیحی را باز کرده باشی، صفحه تا بستن آن ورق نمی‌خورد. صدا اینترنت می‌خواهد.</p>
        <p>هنگام پخش، نام قاری پایین صفحه می‌آید. لمسش کن تا قاری دیگری انتخاب کنی یا ترجمهٔ صوتی را خاموش کنی. انتخابت برای دفعه‌های بعد می‌ماند.</p>
        <p>برای نصب، در صفحهٔ اول یا منوی بالای آن «نصب روی گوشی» را بزن. اگر با یک لمس نصب نشود، همان‌جا راهش را می‌گوید. اگر لینک را در تلگرام یا برنامهٔ دیگری بزنی، صفحه خودش به مرورگر گوشی می‌رود؛ اگر نرفت، از منوی همان صفحه آن را در کروم یا سافاری باز کن. برنامهٔ نصب‌شده بعد از اولین باز شدن، بدون اینترنت هم کار می‌کند.</p>
      </section>
      <button type="button" className="guide-top" onClick={() => jump('topics')}>برگشت به فهرست راهنما ↑</button>
    </main>
  )
}
