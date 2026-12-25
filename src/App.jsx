import React, { useCallback, useEffect, useRef, useState } from 'react';
import RoseCanvas, { LETTER_LINES, TIMELINE } from './RoseCanvas';
import DaisyCanvas from './DaisyCanvas';
import PetalBreeze from './PetalBreeze';
import { CODE_LINES, CUE_LINES } from './codeLines';
import { ambientAudio } from './sound';

const INTRO_TEXT = 'coded a birthday letter in JavaScript.';
const OUTRO_TEXT = 'happy 42nd birthday, niyoti apu.';
const SCROLL_END = 14.3;
const CUE_START = 14.7;

function tokenizeLine(text) {
  if (!text) return ' ';
  if (text.trim().startsWith('//')) {
    return <span className="tok-cmt">{text}</span>;
  }
  const parts = [];
  const regex = /(\b(?:const|let|function|return|for|if|else|of|new)\b|"[^"]*"|\b\d+(?:\.\d+)?\b|\bMath\b)/g;
  let last = 0;
  let match;
  let key = 0;
  while ((match = regex.exec(text)) !== null) {
    if (match.index > last) parts.push(text.slice(last, match.index));
    const tok = match[0];
    let cls = 'tok-fn';
    if (/^(const|let|function|return|for|if|else|of|new)$/.test(tok)) cls = 'tok-kw';
    else if (tok.startsWith('"')) cls = 'tok-str';
    else if (/^\d/.test(tok)) cls = 'tok-num';
    parts.push(
      <span key={key++} className={cls}>
        {tok}
      </span>
    );
    last = regex.lastIndex;
  }
  if (last < text.length) parts.push(text.slice(last));
  return parts;
}

export default function App() {
  const [startTime, setStartTime] = useState(() => {
    const skip = Number(new URLSearchParams(window.location.search).get('t'));
    return skip > 0 ? performance.now() - skip * 1000 : null;
  });
  const [typedCount, setTypedCount] = useState(0);
  const [outro, setOutro] = useState(false);
  const [showcase, setShowcase] = useState(false);
  const [daisyVisible, setDaisyVisible] = useState(false);
  const [noteVisible, setNoteVisible] = useState(false);
  const [muted, setMuted] = useState(false);
  const stageRef = useRef(null);
  const daisyRef = useRef(null);
  const noteRef = useRef(null);
  const sheetRef = useRef(null);
  const viewportRef = useRef(null);
  const cueRefs = useRef([]);
  const outroShown = useRef(false);
  const showcaseShown = useRef(false);

  useEffect(() => {
    if (startTime !== null) return;
    setTypedCount(0);
    const id = setInterval(() => {
      setTypedCount((c) => (c >= INTRO_TEXT.length ? c : c + 1));
    }, 55);
    return () => clearInterval(id);
  }, [startTime]);

  const handleTick = useCallback((t) => {
    const sheet = sheetRef.current;
    const viewport = viewportRef.current;
    if (!sheet || !viewport) return;
    const maxScroll = Math.max(0, sheet.scrollHeight - viewport.clientHeight);
    const p = t === null ? 0 : Math.min(1, t / SCROLL_END);
    const eased = 1 - Math.pow(1 - p, 1.6);
    sheet.style.transform = `translateY(${(-maxScroll * eased).toFixed(1)}px)`;

    const total = CUE_LINES.reduce((n, l) => n + l.length, 0);
    let chars = t === null ? 0 : Math.floor(Math.max(0, t - CUE_START) * 16);
    chars = Math.min(chars, total);
    CUE_LINES.forEach((line, i) => {
      const el = cueRefs.current[i];
      if (!el) return;
      const shown = line.slice(0, Math.max(0, chars));
      chars -= line.length;
      const next = shown + (i === CUE_LINES.length - 1 && t !== null && t > CUE_START && chars >= 0 ? '_' : '');
      if (el.textContent !== next) el.textContent = next;
    });

    const shouldShow = t !== null && t > TIMELINE.formed + 0.4;
    if (shouldShow !== outroShown.current) {
      outroShown.current = shouldShow;
      setOutro(shouldShow);
    }

    const shouldShowcase = t !== null && t >= TIMELINE.shift[0];
    if (shouldShowcase !== showcaseShown.current) {
      showcaseShown.current = shouldShowcase;
      setShowcase(shouldShowcase);
    }
  }, []);

  const handleOpen = useCallback(() => {
    setStartTime((s) => {
      if (s !== null) return s;
      ambientAudio.playOpenChime();
      return performance.now();
    });
  }, []);

  useEffect(() => {
    const onKey = (e) => {
      if (e.code === 'Space' || e.code === 'Enter') {
        e.preventDefault();
        handleOpen();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [handleOpen]);

  useEffect(() => {
    if (!showcase) {
      setDaisyVisible(false);
      setNoteVisible(false);
      return;
    }
    const root = stageRef.current;
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          if (entry.target === daisyRef.current) setDaisyVisible(true);
          if (entry.target === noteRef.current) setNoteVisible(true);
        });
      },
      { root, threshold: 0.2 }
    );
    if (daisyRef.current) io.observe(daisyRef.current);
    if (noteRef.current) io.observe(noteRef.current);
    return () => io.disconnect();
  }, [showcase]);

  const opened = startTime !== null;

  return (
    <main ref={stageRef} className={`stage ${showcase ? 'showcase-mode' : ''}`}>
      <section className="visual-pane">
        <div className={`intro-caption ${opened ? 'hidden' : ''}`}>
          {INTRO_TEXT.slice(0, typedCount)}
        </div>
        <div className={`intro-caption outro ${outro ? '' : 'hidden'}`}>{OUTRO_TEXT}</div>

        <RoseCanvas startTime={startTime} onOpen={handleOpen} onTick={handleTick} />

        <div className={`photo-showcase ${showcase ? 'visible' : ''}`}>
          <div className="photo-frame">
            <img src="/niyoti1.png" alt="Niyoti Apu" />
          </div>
        </div>

        <PetalBreeze active={showcase} />

        <div className={`rose-caption ${showcase ? 'visible' : ''}`}>
          flower code borrowed from the internet. cringe, i know, but i managed it in 10 minutes.
        </div>

        <div className={`scroll-hint ${showcase ? 'visible' : ''}`}>scroll down ↓</div>

        <div className={`open-hint ${opened ? 'hidden' : ''}`}>tap to untie &amp; open</div>
        <div className="visual-fade" />
      </section>

      {!showcase && (
        <section className="code-pane">
          <div className="code-layer">
            <div className="code-header">for.niyoti</div>
            <div className="code-viewport" ref={viewportRef}>
              <div className="code-sheet" ref={sheetRef}>
                {CODE_LINES.map((line) => (
                  <div key={line.ln} className="code-line">
                    <span className="code-ln">{line.ln}</span>
                    <span>{tokenizeLine(line.text)}</span>
                  </div>
                ))}
                {CUE_LINES.map((_, i) => (
                  <div key={`cue-${i}`} className="code-line highlight">
                    <span className="code-ln">{CODE_LINES.length + 2101 + i}</span>
                    <span className="tok-cmt" ref={(el) => (cueRefs.current[i] = el)} />
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
      )}

      {showcase && (
        <>
          <section ref={daisyRef} className={`daisy-section ${daisyVisible ? 'visible' : ''}`}>
            <div className="daisy-stage">
              <DaisyCanvas active={daisyVisible} />
            </div>
            <div className="daisy-photo">
              <div className="photo-frame">
                <img src="/niyoti2.png" alt="Niyoti Apu" />
              </div>
            </div>
          </section>

          <section ref={noteRef} className={`note-section ${noteVisible ? 'visible' : ''}`}>
            <div className="final-letter-card">
              <div className="final-letter-tag">a birthday note</div>
              <div className="final-letter-body">
                {LETTER_LINES.map((line, i) => (
                  <p key={i} className={line.accent ? 'accent' : ''}>
                    {line.text}
                  </p>
                ))}
              </div>
            </div>
          </section>
        </>
      )}

      {opened && (
        <div className="controls">
          <button
            type="button"
            className="ctrl-btn"
            onClick={() => setMuted(ambientAudio.toggleMute())}
          >
            {muted ? 'Sound on' : 'Mute'}
          </button>
          <button
            type="button"
            className="ctrl-btn"
            onClick={() => {
              if (stageRef.current) stageRef.current.scrollTop = 0;
              outroShown.current = false;
              showcaseShown.current = false;
              setOutro(false);
              setShowcase(false);
              setStartTime(null);
            }}
          >
            Replay
          </button>
        </div>
      )}
    </main>
  );
}
