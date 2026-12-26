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

type Motion = 'tap' | 'up' | 'down' | 'right' | 'left'
function Gesture({ motion, label }: { motion: Motion; label: string }) {
  const turn = { tap: 0, right: 0, left: 180, up: -90, down: 90 }[motion]
  return (
    <div className="gesture">
      <svg viewBox="0 0 110 86" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <g transform={`rotate(${turn} 55 38)`}>
          {motion === 'tap' ? <circle cx="55" cy="38" r="13" opacity=".5" /> :
            <path d="M37 38h38m-9-9 9 9-9 9" strokeDasharray="3 4 3 4 3 4 30" />}
        </g>
        <g transform={motion === 'right' ? 'translate(-23 0)' : motion === 'left' ? 'translate(23 0)' : motion === 'up' ? 'translate(0 11)' : motion === 'down' ? 'translate(0 -14)' : ''}>
          <circle cx="55" cy="38" r="7" stroke="none" fill="currentColor" opacity=".2" />
          <path fill="var(--bg)" d="M52 56V39a3 3 0 0 1 6 0v12q5-4 7 1 5-2 6 2 6-1 6 5v5q0 7-5 10H55L44 61q-3-7 4-5l4 4z"/>
        </g>
      </svg>
      <span>{label}</span>
    </div>
  )
}

export function Guide({ onClose }: { onClose: () => void }) {
  useLayoutEffect(() => {
    window.scrollTo(0, 0)
    loadQuranFont().catch(() => {})
  }, [])
  const jump = (id: string) => {
    const target = document.getElementById(id)!
    target.focus({ preventScroll: true })
    target.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' })
  }
  return (
    <main className="guide">
      <header>
        <button type="button" onClick={onClose} aria-label="بازگشت به فهرست">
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
          <dt>صبر</dt><dd>آیه‌ها، معنی‌ها، موضوع‌ها و پرسش‌ها</dd>
        </dl>
        <small>شماره‌ها مطابق مصحف ۶۰۴ صفحه‌ای مدینه به خط عثمان‌طه است. چیدمان روی گوشی با اندازهٔ صفحه تنظیم می‌شود.</small>
      </section>
      <section id="move" tabIndex={-1}>
        <h2>ورق زدن و ادامهٔ خواندن</h2>
        <div className="guide-demo"><Gesture motion="right" label="به راست، بعدی" /><Gesture motion="left" label="به چپ، قبلی" /></div>
        <p>«…» یعنی آیه ادامه دارد. برای رفتن به آیه‌ای دیگر، نام سوره در بالای صفحه را بزن و شمارهٔ آیه را وارد کن.</p>
        <p>با ورق زدن، جای خواندنت ذخیره می‌شود. دفعهٔ بعد از «ادامهٔ خواندن» وارد شو.</p>
      </section>
      <section id="meaning" tabIndex={-1}>
        <h2>معنی کلمه یا کل آیه</h2>
        <div className="guide-demo"><Gesture motion="tap" label="لمس کلمه" /><Gesture motion="down" label="جای خالی را پایین بکش" /></div>
        <p>روی کلمه بزن تا معنی‌اش را ببینی. گاهی چند کلمه با هم یک معنی دارند. با لمس دوباره، معنی بسته می‌شود.</p>
        <p>برای خواندن معنی روان کل آیه، جای خالی یا نشان پایان آیه را پایین بکش. اگر متن بلند باشد، می‌توانی آن را بالا و پایین ببری.</p>
      </section>
      <section id="note" tabIndex={-1}>
        <h2>تفسیر و شأن نزول</h2>
        <div className="guide-demo">
          <div className="guide-phrase"><span lang="ar">أَنۡعَمۡتَ عَلَيۡهِمۡ</span><i className="dot-explain" /></div>
          <Gesture motion="up" label="عبارت را بالا بکش" />
        </div>
        <p><i className="dot-explain" /> نقطهٔ آبی یعنی توضیح دارد.</p>
        <p><i className="dot-nozul" /> نقطهٔ نارنجی یعنی ماجرای نزول آیه را می‌توانی بخوانی.</p>
        <p>بیشتر بالا بکش تا توضیح با نشانی کتاب تمام‌صفحه شود. برای برگشت، پایین بکش.</p>
        <p>در حمد، آیهٔ ۷، «أَنْعَمْتَ عَلَيْهِمْ» را بالا بکش. با لمس «آیهٔ مرتبط» می‌بینی چه کسانی نعمت گرفته‌اند. بعد «بازگشت به تفسیر» را بزن.</p>
      </section>
      <section id="context" tabIndex={-1}>
        <h2>این آیه کجای سوره است؟</h2>
        <div className="guide-demo"><span className="guide-info">ⓘ</span><Gesture motion="up" label="جای خالی را بالا بکش" /></div>
        <p>در فهرست، نشان ⓘ کنار سوره را بزن تا موضوع، سیر آیه‌ها و پرسش‌ها را ببینی. هر بخش را لمس کن تا از همان‌جا بخوانی.</p>
        <p>هنگام خواندن، جای خالی را بالا بکش تا ارتباط این آیه با آیات قبلی روشن شود. بیشتر بالا بکش تا بخش‌های کناری را هم ببینی.</p>
      </section>
      <section id="sound" tabIndex={-1}>
        <h2>صدا، رنگ صفحه و نصب</h2>
        <div className="guide-demo">{themes.map((t) => <span className="guide-swatch" key={t.id} style={{color:t.ink, background:t.bg}}>{t.name}</span>)}</div>
        <p>در فهرست، از نشان پالت بالا سمت چپ، رنگ دلخواهت را انتخاب کن.</p>
        <p>داخل سوره، بلندگوی بالا سمت چپ را بزن تا اول تلاوت و بعد ترجمه پخش شود. برای قطع صدا دوباره بزن. صدا اینترنت می‌خواهد.</p>
        <p>برای نصب، پیشنهاد نصب صفحهٔ اول یا گزینهٔ «افزودن به صفحهٔ اصلی» را در منوی مرورگر بزن. در آیفون از منوی اشتراک‌گذاری استفاده کن.</p>
      </section>
      <button type="button" className="guide-top" onClick={() => jump('topics')}>برگشت به فهرست راهنما ↑</button>
    </main>
  )
}
